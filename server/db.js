import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';

dotenv.config();

// Database connection configuration
const dbConfig = {
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'codecomp',
  password: process.env.DB_PASSWORD || 'password',
  port: process.env.DB_PORT || 5432,
  max: 20, // Maximum number of clients in the pool
  idleTimeoutMillis: 30000, // How long a client can remain idle
  connectionTimeoutMillis: 2000, // How long to wait when connecting a client
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
};

// Create connection pool
const pool = new Pool(dbConfig);

// Handle pool errors
pool.on('error', (err, client) => {
  console.error('Unexpected error on idle client', err);
  process.exit(-1);
});

// Database connection helper functions
export const db = {
  // Execute a query
  async query(text, params) {
    const start = Date.now();
    try {
      const res = await pool.query(text, params);
      const duration = Date.now() - start;
      
      if (process.env.NODE_ENV === 'development') {
        console.log('Executed query', { 
          text: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
          duration: `${duration}ms`,
          rows: res.rowCount 
        });
      }
      
      return res;
    } catch (error) {
      console.error('Database query error:', error);
      throw error;
    }
  },

  // Get a client from the pool for transactions
  async getClient() {
    const client = await pool.connect();
    const query = client.query;
    const release = client.release;

    // Set a timeout of 5 seconds, after which we will log this client's last query
    const timeout = setTimeout(() => {
      console.error('A client has been checked out for more than 5 seconds!');
      console.error(`The last executed query on this client was: ${client.lastQuery}`);
    }, 5000);

    // Monkey patch the query method to keep track of the last query executed
    client.query = (...args) => {
      client.lastQuery = args;
      return query.apply(client, args);
    };

    client.release = () => {
      // Clear the timeout
      clearTimeout(timeout);
      // Set the methods back to their original values
      client.query = query;
      client.release = release;
      return release.apply(client);
    };

    return client;
  },

  // Close all connections
  async close() {
    await pool.end();
  },

  // Health check
  async ping() {
    try {
      await this.query('SELECT 1');
      return true;
    } catch (error) {
      console.error('Database ping failed:', error);
      return false;
    }
  }
};

// Database helper functions for common operations

// Users
export const userQueries = {
  // Create a new user
  async create(userData) {
    const { username, email, password_hash, first_name, last_name } = userData;
    const query = `
      INSERT INTO users (username, email, password_hash, first_name, last_name)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, username, email, first_name, last_name, created_at
    `;
    const result = await db.query(query, [username, email, password_hash, first_name, last_name]);
    return result.rows[0];
  },

  // Find user by email or username
  async findByEmailOrUsername(emailOrUsername) {
    const query = `
      SELECT id, username, email, password_hash, first_name, last_name, role, 
             total_solved, easy_solved, medium_solved, hard_solved, ranking,
             is_active, email_verified, created_at, updated_at
      FROM users 
      WHERE email = $1 OR username = $1
    `;
    const result = await db.query(query, [emailOrUsername]);
    return result.rows[0];
  },

  // Find user by ID
  async findById(id) {
    const query = `
      SELECT id, username, email, first_name, last_name, role, avatar_url, bio,
             location, website_url, github_url, linkedin_url,
             total_solved, easy_solved, medium_solved, hard_solved, ranking,
             reputation_points, is_active, email_verified, last_login_at,
             created_at, updated_at
      FROM users 
      WHERE id = $1 AND is_active = true
    `;
    const result = await db.query(query, [id]);
    return result.rows[0];
  },

  // Update user profile
  async updateProfile(id, updates) {
    const setClause = Object.keys(updates)
      .map((key, index) => `${key} = $${index + 2}`)
      .join(', ');
    
    const query = `
      UPDATE users 
      SET ${setClause}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id, username, email, first_name, last_name, avatar_url, bio,
               location, website_url, github_url, linkedin_url, updated_at
    `;
    
    const values = [id, ...Object.values(updates)];
    const result = await db.query(query, values);
    return result.rows[0];
  },

  // Update last login
  async updateLastLogin(id) {
    const query = 'UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = $1';
    await db.query(query, [id]);
  }
};

// Problems
export const problemQueries = {
  // Get all problems with pagination and filtering
  async getAll(options = {}) {
    const { 
      offset = 0, 
      limit = 50, 
      difficulty = null, 
      tags = [], 
      search = null,
      solved_by_user = null 
    } = options;

    let query = `
      SELECT p.id, p.title, p.slug, p.difficulty, p.acceptance_rate,
             p.total_submissions, p.total_accepted, p.likes, p.dislikes,
             p.is_premium, p.company_tags,
             array_agg(DISTINCT t.name) as tags
      FROM problems p
      LEFT JOIN problem_tags pt ON p.id = pt.problem_id
      LEFT JOIN tags t ON pt.tag_id = t.id
      WHERE p.is_active = true
    `;
    
    const params = [];
    let paramCount = 0;

    if (difficulty) {
      paramCount++;
      query += ` AND p.difficulty = $${paramCount}`;
      params.push(difficulty);
    }

    if (search) {
      paramCount++;
      query += ` AND (p.title ILIKE $${paramCount} OR p.description ILIKE $${paramCount})`;
      params.push(`%${search}%`);
    }

    if (tags.length > 0) {
      paramCount++;
      query += ` AND t.name = ANY($${paramCount})`;
      params.push(tags);
    }

    query += `
      GROUP BY p.id, p.title, p.slug, p.difficulty, p.acceptance_rate,
               p.total_submissions, p.total_accepted, p.likes, p.dislikes,
               p.is_premium, p.company_tags, p.created_at
      ORDER BY p.id
    `;

    paramCount++;
    query += ` LIMIT $${paramCount}`;
    params.push(limit);

    paramCount++;
    query += ` OFFSET $${paramCount}`;
    params.push(offset);

    const result = await db.query(query, params);
    return result.rows;
  },

  // Get problem by slug
  async getBySlug(slug) {
    const query = `
      SELECT p.id, p.title, p.slug, p.description, p.difficulty,
             p.acceptance_rate, p.total_submissions, p.total_accepted,
             p.likes, p.dislikes, p.constraints, p.examples, p.hints,
             p.solution_approach, p.time_complexity, p.space_complexity,
             p.is_premium, p.company_tags, p.created_at,
             array_agg(DISTINCT t.name) as tags
      FROM problems p
      LEFT JOIN problem_tags pt ON p.id = pt.problem_id
      LEFT JOIN tags t ON pt.tag_id = t.id
      WHERE p.slug = $1 AND p.is_active = true
      GROUP BY p.id
    `;
    const result = await db.query(query, [slug]);
    return result.rows[0];
  },

  // Create new problem
  async create(problemData) {
    const {
      title, slug, description, difficulty, constraints,
      examples, hints, solution_approach, time_complexity,
      space_complexity, is_premium, company_tags, created_by
    } = problemData;

    const query = `
      INSERT INTO problems (
        title, slug, description, difficulty, constraints,
        examples, hints, solution_approach, time_complexity,
        space_complexity, is_premium, company_tags, created_by
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING id, title, slug, difficulty, created_at
    `;

    const values = [
      title, slug, description, difficulty, constraints,
      JSON.stringify(examples), hints, solution_approach,
      time_complexity, space_complexity, is_premium,
      company_tags, created_by
    ];

    const result = await db.query(query, values);
    return result.rows[0];
  }
};

// Submissions
export const submissionQueries = {
  // Create new submission
  async create(submissionData) {
    const { user_id, problem_id, language, code } = submissionData;
    const query = `
      INSERT INTO submissions (user_id, problem_id, language, code)
      VALUES ($1, $2, $3, $4)
      RETURNING id, status, submitted_at
    `;
    const result = await db.query(query, [user_id, problem_id, language, code]);
    return result.rows[0];
  },

  // Update submission with results
  async updateResults(id, results) {
    const {
      status, runtime_ms, memory_used_kb, test_cases_passed,
      total_test_cases, error_message, compiler_output, is_accepted
    } = results;

    const query = `
      UPDATE submissions 
      SET status = $2, runtime_ms = $3, memory_used_kb = $4,
          test_cases_passed = $5, total_test_cases = $6,
          error_message = $7, compiler_output = $8, is_accepted = $9,
          executed_at = CURRENT_TIMESTAMP, completed_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id, status, runtime_ms, memory_used_kb, is_accepted
    `;

    const values = [
      id, status, runtime_ms, memory_used_kb, test_cases_passed,
      total_test_cases, error_message, compiler_output, is_accepted
    ];

    const result = await db.query(query, values);
    return result.rows[0];
  },

  // Get user submissions for a problem
  async getUserSubmissions(userId, problemId, limit = 10) {
    const query = `
      SELECT id, language, code, status, runtime_ms, memory_used_kb,
             test_cases_passed, total_test_cases, is_accepted,
             submitted_at, completed_at
      FROM submissions
      WHERE user_id = $1 AND problem_id = $2
      ORDER BY submitted_at DESC
      LIMIT $3
    `;
    const result = await db.query(query, [userId, problemId, limit]);
    return result.rows;
  },

  // Get user's recent submissions
  async getRecentSubmissions(userId, limit = 20) {
    const query = `
      SELECT s.id, s.language, s.status, s.runtime_ms, s.memory_used_kb,
             s.is_accepted, s.submitted_at, p.title as problem_title,
             p.slug as problem_slug, p.difficulty
      FROM submissions s
      JOIN problems p ON s.problem_id = p.id
      WHERE s.user_id = $1
      ORDER BY s.submitted_at DESC
      LIMIT $2
    `;
    const result = await db.query(query, [userId, limit]);
    return result.rows;
  }
};

// Test cases
export const testCaseQueries = {
  // Get test cases for a problem
  async getByProblemId(problemId, includeHidden = false) {
    let query = `
      SELECT id, input_data, expected_output, is_example, is_hidden,
             execution_order, memory_limit_mb, time_limit_ms, explanation
      FROM test_cases
      WHERE problem_id = $1
    `;
    
    if (!includeHidden) {
      query += ` AND is_hidden = false`;
    }
    
    query += ` ORDER BY execution_order, id`;
    
    const result = await db.query(query, [problemId]);
    return result.rows;
  },

  // Create test case
  async create(testCaseData) {
    const {
      problem_id, input_data, expected_output, is_example,
      is_hidden, execution_order, memory_limit_mb, time_limit_ms, explanation
    } = testCaseData;

    const query = `
      INSERT INTO test_cases (
        problem_id, input_data, expected_output, is_example,
        is_hidden, execution_order, memory_limit_mb, time_limit_ms, explanation
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id, problem_id, is_example, is_hidden, execution_order
    `;

    const values = [
      problem_id, input_data, expected_output, is_example,
      is_hidden, execution_order, memory_limit_mb, time_limit_ms, explanation
    ];

    const result = await db.query(query, values);
    return result.rows[0];
  }
};

// Initialize database connection on startup
export const initializeDatabase = async () => {
  try {
    const isHealthy = await db.ping();
    if (isHealthy) {
      console.log('✅ Database connection established successfully');
      return true;
    } else {
      console.log('⚠️ Database connection failed - running in mock mode');
      return true; // Allow startup without DB for demo
    }
  } catch (error) {
    console.log('⚠️ Database not available - running in mock mode:', error.message);
    return true; // Allow startup without DB for demo
  }
};

// Graceful shutdown
export const closeDatabase = async () => {
  try {
    await db.close();
    console.log('Database connections closed');
  } catch (error) {
    console.error('Error closing database connections:', error);
  }
};

export default db;