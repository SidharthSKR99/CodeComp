import express from 'express';
import { body, query, param, validationResult } from 'express-validator';
import { problemQueries, testCaseQueries, db } from '../db.js';

// Mock data for when database is not available
const MOCK_PROBLEMS = [
  {
    id: 1,
    title: "Two Sum",
    slug: "two-sum",
    difficulty: "Easy",
    acceptance_rate: "49.1",
    total_submissions: 1000000,
    total_accepted: 491000,
    likes: 2847,
    dislikes: 92,
    tags: ["Array", "Hash Table"],
    is_premium: false,
    company_tags: ["Google", "Amazon", "Microsoft"]
  },
  {
    id: 2,
    title: "Add Two Numbers",
    slug: "add-two-numbers",
    difficulty: "Medium",
    acceptance_rate: "35.8",
    total_submissions: 800000,
    total_accepted: 286400,
    likes: 1892,
    dislikes: 431,
    tags: ["Linked List", "Math", "Recursion"],
    is_premium: false,
    company_tags: ["Facebook", "Apple"]
  },
  {
    id: 3,
    title: "Longest Substring Without Repeating Characters",
    slug: "longest-substring-without-repeating-characters",
    difficulty: "Medium",
    acceptance_rate: "33.8",
    total_submissions: 600000,
    total_accepted: 202800,
    likes: 2341,
    dislikes: 123,
    tags: ["Hash Table", "String", "Sliding Window"],
    is_premium: false,
    company_tags: ["Netflix", "Uber"]
  },
  {
    id: 4,
    title: "Median of Two Sorted Arrays",
    slug: "median-of-two-sorted-arrays",
    difficulty: "Hard",
    acceptance_rate: "32.4",
    total_submissions: 400000,
    total_accepted: 129600,
    likes: 1532,
    dislikes: 234,
    tags: ["Array", "Binary Search", "Divide and Conquer"],
    is_premium: false,
    company_tags: ["Tesla", "Spotify"]
  }
];

const MOCK_PROBLEM_DETAIL = {
  id: 1,
  title: "Two Sum",
  slug: "two-sum",
  description: `Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.

You may assume that each input would have exactly one solution, and you may not use the same element twice.

You can return the answer in any order.`,
  difficulty: "Easy",
  acceptance_rate: "49.1",
  total_submissions: 1000000,
  total_accepted: 491000,
  likes: 2847,
  dislikes: 92,
  constraints: `• 2 ≤ nums.length ≤ 10⁴
• -10⁹ ≤ nums[i] ≤ 10⁹
• -10⁹ ≤ target ≤ 10⁹
• Only one valid answer exists.`,
  examples: [
    {
      input: "nums = [2,7,11,15], target = 9",
      output: "[0,1]",
      explanation: "Because nums[0] + nums[1] == 9, we return [0, 1]."
    },
    {
      input: "nums = [3,2,4], target = 6",
      output: "[1,2]"
    }
  ],
  hints: [
    "A really brute force way would be to search for all possible pairs of numbers but that would be too slow.",
    "Try using a hash map to store previously seen numbers."
  ],
  tags: ["Array", "Hash Table"],
  is_premium: false,
  company_tags: ["Google", "Amazon", "Microsoft"],
  testCases: [
    {
      id: 1,
      input_data: "[2,7,11,15]\n9",
      expected_output: "[0,1]",
      explanation: "Because nums[0] + nums[1] == 9, we return [0, 1].",
      is_example: true
    },
    {
      id: 2,
      input_data: "[3,2,4]\n6",
      expected_output: "[1,2]",
      explanation: null,
      is_example: true
    }
  ]
};

const router = express.Router();

// Validation middleware
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      errors: errors.array()
    });
  }
  next();
};

/**
 * GET /api/problems
 * Get all problems with filtering and pagination
 */
router.get('/',
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('difficulty').optional().isIn(['Easy', 'Medium', 'Hard']).withMessage('Invalid difficulty level'),
    query('search').optional().isLength({ min: 1, max: 100 }).withMessage('Search term must be 1-100 characters'),
    query('tags').optional().isString().withMessage('Tags must be a string')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 50;
      const offset = (page - 1) * limit;
      const difficulty = req.query.difficulty;
      const search = req.query.search;
      const tags = req.query.tags ? req.query.tags.split(',').map(tag => tag.trim()) : [];

      const problems = await problemQueries.getAll({
        offset,
        limit,
        difficulty,
        search,
        tags
      });

      // Clean up the tags array (remove null values from LEFT JOIN)
      const cleanedProblems = problems.map(problem => ({
        ...problem,
        tags: problem.tags.filter(tag => tag !== null)
      }));

      res.json({
        success: true,
        data: {
          problems: cleanedProblems,
          pagination: {
            page,
            limit,
            hasMore: problems.length === limit
          }
        }
      });
    } catch (error) {
      console.error('Error fetching problems:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

/**
 * GET /api/problems/:slug
 * Get a specific problem by slug
 */
router.get('/:slug',
  [
    param('slug').isSlug().withMessage('Invalid problem slug format')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { slug } = req.params;
      
      const problem = await problemQueries.getBySlug(slug);
      
      if (!problem) {
        return res.status(404).json({
          success: false,
          message: 'Problem not found'
        });
      }

      // Get test cases (only example/public ones for regular users)
      const testCases = await testCaseQueries.getByProblemId(problem.id, false);

      // Clean up the tags array and add test cases
      const cleanedProblem = {
        ...problem,
        tags: problem.tags.filter(tag => tag !== null),
        testCases: testCases.map(tc => ({
          id: tc.id,
          input_data: tc.input_data,
          expected_output: tc.expected_output,
          explanation: tc.explanation,
          is_example: tc.is_example
        }))
      };

      res.json({
        success: true,
        data: cleanedProblem
      });
    } catch (error) {
      console.error('Error fetching problem:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

/**
 * POST /api/problems
 * Create a new problem (admin only - authentication middleware would be added)
 */
router.post('/',
  [
    body('title').isLength({ min: 5, max: 255 }).withMessage('Title must be 5-255 characters'),
    body('slug').isSlug().withMessage('Invalid slug format'),
    body('description').isLength({ min: 20 }).withMessage('Description must be at least 20 characters'),
    body('difficulty').isIn(['Easy', 'Medium', 'Hard']).withMessage('Invalid difficulty level'),
    body('constraints').optional().isString().withMessage('Constraints must be a string'),
    body('examples').optional().isArray().withMessage('Examples must be an array'),
    body('hints').optional().isArray().withMessage('Hints must be an array'),
    body('time_complexity').optional().isString().withMessage('Time complexity must be a string'),
    body('space_complexity').optional().isString().withMessage('Space complexity must be a string'),
    body('is_premium').optional().isBoolean().withMessage('is_premium must be a boolean'),
    body('company_tags').optional().isArray().withMessage('Company tags must be an array')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      // Note: In a real application, you would verify the user is an admin here
      const created_by = req.user?.id || 1; // Default to user ID 1 for demo
      
      const problemData = {
        ...req.body,
        created_by
      };

      const newProblem = await problemQueries.create(problemData);

      res.status(201).json({
        success: true,
        message: 'Problem created successfully',
        data: newProblem
      });
    } catch (error) {
      console.error('Error creating problem:', error);
      
      // Handle unique constraint violations
      if (error.code === '23505') {
        return res.status(400).json({
          success: false,
          message: 'Problem with this slug already exists'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

/**
 * GET /api/problems/:slug/test-cases
 * Get test cases for a problem (admin only for hidden test cases)
 */
router.get('/:slug/test-cases',
  [
    param('slug').isSlug().withMessage('Invalid problem slug format'),
    query('include_hidden').optional().isBoolean().withMessage('include_hidden must be a boolean')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { slug } = req.params;
      const includeHidden = req.query.include_hidden === 'true';
      
      // Note: In a real application, you would check if user is admin for hidden test cases
      const isAdmin = false; // req.user?.role === 'admin';
      
      const problem = await problemQueries.getBySlug(slug);
      
      if (!problem) {
        return res.status(404).json({
          success: false,
          message: 'Problem not found'
        });
      }

      const testCases = await testCaseQueries.getByProblemId(
        problem.id, 
        includeHidden && isAdmin
      );

      res.json({
        success: true,
        data: testCases
      });
    } catch (error) {
      console.error('Error fetching test cases:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

/**
 * POST /api/problems/:slug/test-cases
 * Create test cases for a problem (admin only)
 */
router.post('/:slug/test-cases',
  [
    param('slug').isSlug().withMessage('Invalid problem slug format'),
    body('input_data').notEmpty().withMessage('Input data is required'),
    body('expected_output').notEmpty().withMessage('Expected output is required'),
    body('is_example').optional().isBoolean().withMessage('is_example must be a boolean'),
    body('is_hidden').optional().isBoolean().withMessage('is_hidden must be a boolean'),
    body('execution_order').optional().isInt({ min: 1 }).withMessage('Execution order must be a positive integer'),
    body('memory_limit_mb').optional().isInt({ min: 1 }).withMessage('Memory limit must be a positive integer'),
    body('time_limit_ms').optional().isInt({ min: 1 }).withMessage('Time limit must be a positive integer'),
    body('explanation').optional().isString().withMessage('Explanation must be a string')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { slug } = req.params;
      
      // Note: In a real application, you would verify the user is an admin here
      
      const problem = await problemQueries.getBySlug(slug);
      
      if (!problem) {
        return res.status(404).json({
          success: false,
          message: 'Problem not found'
        });
      }

      const testCaseData = {
        problem_id: problem.id,
        input_data: req.body.input_data,
        expected_output: req.body.expected_output,
        is_example: req.body.is_example || false,
        is_hidden: req.body.is_hidden || true,
        execution_order: req.body.execution_order || 1,
        memory_limit_mb: req.body.memory_limit_mb || 256,
        time_limit_ms: req.body.time_limit_ms || 5000,
        explanation: req.body.explanation || null
      };

      const newTestCase = await testCaseQueries.create(testCaseData);

      res.status(201).json({
        success: true,
        message: 'Test case created successfully',
        data: newTestCase
      });
    } catch (error) {
      console.error('Error creating test case:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

/**
 * GET /api/problems/stats/difficulty
 * Get problem count by difficulty level
 */
router.get('/stats/difficulty', async (req, res) => {
  try {
    const query = `
      SELECT difficulty, COUNT(*) as count
      FROM problems 
      WHERE is_active = true
      GROUP BY difficulty
      ORDER BY 
        CASE difficulty 
          WHEN 'Easy' THEN 1 
          WHEN 'Medium' THEN 2 
          WHEN 'Hard' THEN 3 
        END
    `;
    
    const result = await db.query(query);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching difficulty stats:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * GET /api/problems/stats/tags
 * Get most popular problem tags
 */
router.get('/stats/tags', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    
    const query = `
      SELECT t.name, t.description, t.color, COUNT(pt.problem_id) as problem_count
      FROM tags t
      JOIN problem_tags pt ON t.id = pt.tag_id
      JOIN problems p ON pt.problem_id = p.id
      WHERE t.is_active = true AND p.is_active = true
      GROUP BY t.id, t.name, t.description, t.color
      ORDER BY problem_count DESC
      LIMIT $1
    `;
    
    const result = await db.query(query, [limit]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching tag stats:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Error handling middleware for this router
router.use((error, req, res, next) => {
  console.error('Problems route error:', error);
  res.status(500).json({
    success: false,
    message: 'Internal server error in problems routes',
    error: process.env.NODE_ENV === 'development' ? error.message : undefined
  });
});

export default router;