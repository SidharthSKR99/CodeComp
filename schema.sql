-- CodeComp Platform Database Schema
-- PostgreSQL Database Schema for LeetCode-style Coding Platform

-- Drop existing tables (in reverse order due to foreign key constraints)
DROP TABLE IF EXISTS submissions CASCADE;
DROP TABLE IF EXISTS test_cases CASCADE;
DROP TABLE IF EXISTS problem_tags CASCADE;
DROP TABLE IF EXISTS tags CASCADE;
DROP TABLE IF EXISTS problems CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Create ENUM types
CREATE TYPE difficulty_level AS ENUM ('Easy', 'Medium', 'Hard');
CREATE TYPE submission_status AS ENUM ('Pending', 'Running', 'Accepted', 'Wrong Answer', 'Time Limit Exceeded', 'Memory Limit Exceeded', 'Runtime Error', 'Compilation Error');
CREATE TYPE user_role AS ENUM ('user', 'admin', 'moderator');

-- 1. Users Table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    role user_role DEFAULT 'user',
    avatar_url TEXT,
    bio TEXT,
    location VARCHAR(255),
    website_url TEXT,
    github_url TEXT,
    linkedin_url TEXT,
    total_solved INTEGER DEFAULT 0,
    easy_solved INTEGER DEFAULT 0,
    medium_solved INTEGER DEFAULT 0,
    hard_solved INTEGER DEFAULT 0,
    ranking INTEGER,
    reputation_points INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    email_verified BOOLEAN DEFAULT false,
    last_login_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Problems Table
CREATE TABLE problems (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    description TEXT NOT NULL,
    difficulty difficulty_level NOT NULL,
    acceptance_rate DECIMAL(5,2) DEFAULT 0.00,
    total_submissions INTEGER DEFAULT 0,
    total_accepted INTEGER DEFAULT 0,
    likes INTEGER DEFAULT 0,
    dislikes INTEGER DEFAULT 0,
    constraints TEXT,
    examples JSONB, -- Store examples as JSON array
    hints TEXT[], -- Array of hints
    solution_approach TEXT,
    time_complexity VARCHAR(100),
    space_complexity VARCHAR(100),
    is_premium BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    company_tags TEXT[], -- Array of company names
    created_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Tags Table
CREATE TABLE tags (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    color VARCHAR(7) DEFAULT '#007acc', -- Hex color code
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Problem Tags Junction Table (Many-to-Many relationship)
CREATE TABLE problem_tags (
    id SERIAL PRIMARY KEY,
    problem_id INTEGER NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
    tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(problem_id, tag_id)
);

-- 5. Test Cases Table
CREATE TABLE test_cases (
    id SERIAL PRIMARY KEY,
    problem_id INTEGER NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
    input_data TEXT NOT NULL,
    expected_output TEXT NOT NULL,
    is_example BOOLEAN DEFAULT false, -- True if this test case is shown to users
    is_hidden BOOLEAN DEFAULT true,   -- True if this test case is hidden during submission
    execution_order INTEGER DEFAULT 1,
    memory_limit_mb INTEGER DEFAULT 256,
    time_limit_ms INTEGER DEFAULT 5000,
    explanation TEXT, -- Optional explanation for example test cases
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Submissions Table
CREATE TABLE submissions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    problem_id INTEGER NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
    language VARCHAR(50) NOT NULL, -- e.g., 'javascript', 'python', 'java', 'cpp'
    code TEXT NOT NULL,
    status submission_status DEFAULT 'Pending',
    runtime_ms INTEGER,
    memory_used_kb INTEGER,
    test_cases_passed INTEGER DEFAULT 0,
    total_test_cases INTEGER DEFAULT 0,
    error_message TEXT,
    compiler_output TEXT,
    score DECIMAL(5,2), -- For partial scoring if applicable
    is_accepted BOOLEAN DEFAULT false,
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    executed_at TIMESTAMP,
    completed_at TIMESTAMP
);

-- Create Indexes for Performance
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_ranking ON users(ranking);
CREATE INDEX idx_problems_difficulty ON problems(difficulty);
CREATE INDEX idx_problems_slug ON problems(slug);
CREATE INDEX idx_problems_acceptance_rate ON problems(acceptance_rate);
CREATE INDEX idx_problem_tags_problem_id ON problem_tags(problem_id);
CREATE INDEX idx_problem_tags_tag_id ON problem_tags(tag_id);
CREATE INDEX idx_test_cases_problem_id ON test_cases(problem_id);
CREATE INDEX idx_submissions_user_id ON submissions(user_id);
CREATE INDEX idx_submissions_problem_id ON submissions(problem_id);
CREATE INDEX idx_submissions_status ON submissions(status);
CREATE INDEX idx_submissions_submitted_at ON submissions(submitted_at);

-- Create Functions for Triggers
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create Triggers for auto-updating timestamp columns
CREATE TRIGGER update_users_modtime 
    BEFORE UPDATE ON users 
    FOR EACH ROW EXECUTE FUNCTION update_modified_column();

CREATE TRIGGER update_problems_modtime 
    BEFORE UPDATE ON problems 
    FOR EACH ROW EXECUTE FUNCTION update_modified_column();

CREATE TRIGGER update_test_cases_modtime 
    BEFORE UPDATE ON test_cases 
    FOR EACH ROW EXECUTE FUNCTION update_modified_column();

-- Function to update user statistics when a submission is accepted
CREATE OR REPLACE FUNCTION update_user_stats()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'Accepted' AND (OLD.status IS NULL OR OLD.status != 'Accepted') THEN
        UPDATE users 
        SET total_solved = total_solved + 1,
            easy_solved = CASE 
                WHEN (SELECT difficulty FROM problems WHERE id = NEW.problem_id) = 'Easy' 
                THEN easy_solved + 1 
                ELSE easy_solved 
            END,
            medium_solved = CASE 
                WHEN (SELECT difficulty FROM problems WHERE id = NEW.problem_id) = 'Medium' 
                THEN medium_solved + 1 
                ELSE medium_solved 
            END,
            hard_solved = CASE 
                WHEN (SELECT difficulty FROM problems WHERE id = NEW.problem_id) = 'Hard' 
                THEN hard_solved + 1 
                ELSE hard_solved 
            END,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = NEW.user_id;
        
        -- Update problem statistics
        UPDATE problems 
        SET total_accepted = total_accepted + 1,
            acceptance_rate = ROUND((total_accepted + 1.0) / GREATEST(total_submissions, 1) * 100, 2),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = NEW.problem_id;
    END IF;
    
    -- Update total submissions for the problem
    IF TG_OP = 'INSERT' THEN
        UPDATE problems 
        SET total_submissions = total_submissions + 1,
            acceptance_rate = ROUND(total_accepted / GREATEST(total_submissions + 1.0, 1) * 100, 2),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = NEW.problem_id;
    END IF;
    
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for updating user stats
CREATE TRIGGER update_user_submission_stats
    AFTER INSERT OR UPDATE ON submissions
    FOR EACH ROW EXECUTE FUNCTION update_user_stats();

-- Insert sample data
INSERT INTO tags (name, description, color) VALUES
('Array', 'Problems involving arrays and array manipulation', '#FF6B6B'),
('String', 'Problems involving string manipulation and processing', '#4ECDC4'),
('Dynamic Programming', 'Problems that can be solved using dynamic programming', '#45B7D1'),
('Tree', 'Problems involving tree data structures', '#96CEB4'),
('Graph', 'Problems involving graph algorithms and traversal', '#FCEA2B'),
('Hash Table', 'Problems involving hash tables and hash maps', '#FF8A80'),
('Two Pointers', 'Problems that can be solved using two-pointer technique', '#A8E6CF'),
('Binary Search', 'Problems involving binary search algorithm', '#FFD3A5'),
('Linked List', 'Problems involving linked list data structure', '#FD79A8'),
('Math', 'Mathematical problems and number theory', '#FDCB6E');

-- Insert sample problem
INSERT INTO problems (title, slug, description, difficulty, examples, constraints, hints, created_by) VALUES
('Two Sum', 'two-sum', 
'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.

You may assume that each input would have exactly one solution, and you may not use the same element twice.

You can return the answer in any order.',
'Easy',
'[
  {
    "input": "nums = [2,7,11,15], target = 9",
    "output": "[0,1]",
    "explanation": "Because nums[0] + nums[1] == 9, we return [0, 1]."
  },
  {
    "input": "nums = [3,2,4], target = 6", 
    "output": "[1,2]",
    "explanation": ""
  }
]'::jsonb,
'• 2 ≤ nums.length ≤ 10⁴
• -10⁹ ≤ nums[i] ≤ 10⁹  
• -10⁹ ≤ target ≤ 10⁹
• Only one valid answer exists.',
ARRAY['Try using a hash map to store previously seen numbers', 'Think about what you need to find for each number'],
1
);

-- Link the sample problem with tags
INSERT INTO problem_tags (problem_id, tag_id) VALUES
(1, 1), -- Array
(1, 6); -- Hash Table

-- Insert sample test cases
INSERT INTO test_cases (problem_id, input_data, expected_output, is_example, is_hidden) VALUES
(1, '[2,7,11,15]\n9', '[0,1]', true, false),
(1, '[3,2,4]\n6', '[1,2]', true, false),
(1, '[3,3]\n6', '[0,1]', false, true),
(1, '[-1,-2,-3,-4,-5]\n-8', '[2,4]', false, true);

COMMENT ON DATABASE codecomp IS 'LeetCode-style coding platform database';
COMMENT ON TABLE users IS 'Platform users with profiles and statistics';
COMMENT ON TABLE problems IS 'Coding problems with metadata and difficulty levels';
COMMENT ON TABLE tags IS 'Tags for categorizing problems by topic/algorithm';
COMMENT ON TABLE problem_tags IS 'Many-to-many relationship between problems and tags';
COMMENT ON TABLE test_cases IS 'Test cases for validating problem submissions';
COMMENT ON TABLE submissions IS 'User code submissions with execution results';