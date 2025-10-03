import express from 'express';
import { body, query, param, validationResult } from 'express-validator';
import { submissionQueries, problemQueries, testCaseQueries, userQueries } from '../db.js';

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

// Mock code execution function (in a real application, this would use a sandboxed environment)
const executeCode = async (code, language, testCases) => {
  // Simulate code execution delay
  await new Promise(resolve => setTimeout(resolve, 1500 + Math.random() * 2000));

  // Mock execution results
  const mockResults = [
    {
      status: 'Accepted',
      runtime_ms: Math.floor(50 + Math.random() * 200),
      memory_used_kb: Math.floor(10000 + Math.random() * 5000),
      test_cases_passed: testCases.length,
      total_test_cases: testCases.length,
      error_message: null,
      compiler_output: null,
      is_accepted: true
    },
    {
      status: 'Wrong Answer',
      runtime_ms: Math.floor(30 + Math.random() * 100),
      memory_used_kb: Math.floor(8000 + Math.random() * 3000),
      test_cases_passed: Math.floor(testCases.length * 0.6),
      total_test_cases: testCases.length,
      error_message: 'Expected output does not match actual output',
      compiler_output: null,
      is_accepted: false
    },
    {
      status: 'Time Limit Exceeded',
      runtime_ms: 5000,
      memory_used_kb: Math.floor(12000 + Math.random() * 4000),
      test_cases_passed: Math.floor(testCases.length * 0.8),
      total_test_cases: testCases.length,
      error_message: 'Code execution exceeded time limit',
      compiler_output: null,
      is_accepted: false
    },
    {
      status: 'Runtime Error',
      runtime_ms: Math.floor(20 + Math.random() * 80),
      memory_used_kb: Math.floor(5000 + Math.random() * 2000),
      test_cases_passed: 0,
      total_test_cases: testCases.length,
      error_message: 'ReferenceError: undefined variable',
      compiler_output: 'Line 5: ReferenceError: nums is not defined',
      is_accepted: false
    }
  ];

  // Return a random result (70% chance of acceptance for demo purposes)
  const successRate = 0.7;
  if (Math.random() < successRate) {
    return mockResults[0]; // Accepted
  } else {
    // Return one of the error results
    return mockResults[Math.floor(Math.random() * 3) + 1];
  }
};

/**
 * POST /api/submissions
 * Submit code for a problem
 */
router.post('/',
  [
    body('problem_id').isInt({ min: 1 }).withMessage('Valid problem ID is required'),
    body('language').isIn(['javascript', 'python', 'java', 'cpp', 'c']).withMessage('Unsupported programming language'),
    body('code').isLength({ min: 10, max: 50000 }).withMessage('Code must be between 10 and 50000 characters'),
    body('user_id').optional().isInt({ min: 1 }).withMessage('Valid user ID is required') // In real app, this comes from auth
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { problem_id, language, code } = req.body;
      // In a real application, user_id would come from the authenticated session
      const user_id = req.body.user_id || 1; // Default for demo

      // Verify problem exists
      const problem = await problemQueries.getAll({ offset: 0, limit: 1 });
      const problemExists = problem.some(p => p.id === problem_id);
      
      if (!problemExists) {
        return res.status(404).json({
          success: false,
          message: 'Problem not found'
        });
      }

      // Create the submission record
      const submission = await submissionQueries.create({
        user_id,
        problem_id,
        language,
        code
      });

      // Get all test cases for execution (including hidden ones)
      const testCases = await testCaseQueries.getByProblemId(problem_id, true);

      // Execute the code asynchronously
      executeCode(code, language, testCases)
        .then(async (results) => {
          // Update submission with results
          await submissionQueries.updateResults(submission.id, results);
          
          // Note: In a real application, you might want to use WebSockets 
          // or Server-Sent Events to notify the client of completion
        })
        .catch(async (error) => {
          console.error('Code execution error:', error);
          // Update submission with error
          await submissionQueries.updateResults(submission.id, {
            status: 'Runtime Error',
            runtime_ms: null,
            memory_used_kb: null,
            test_cases_passed: 0,
            total_test_cases: testCases.length,
            error_message: 'Internal execution error',
            compiler_output: error.message,
            is_accepted: false
          });
        });

      res.status(201).json({
        success: true,
        message: 'Submission created successfully',
        data: {
          submission_id: submission.id,
          status: submission.status,
          submitted_at: submission.submitted_at
        }
      });
    } catch (error) {
      console.error('Error creating submission:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

/**
 * GET /api/submissions/:id
 * Get submission details and results
 */
router.get('/:id',
  [
    param('id').isInt({ min: 1 }).withMessage('Valid submission ID is required')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const submissionId = parseInt(req.params.id);
      
      // Get submission details
      const query = `
        SELECT s.*, p.title as problem_title, p.slug as problem_slug, p.difficulty,
               u.username
        FROM submissions s
        JOIN problems p ON s.problem_id = p.id
        JOIN users u ON s.user_id = u.id
        WHERE s.id = $1
      `;
      
      const result = await db.query(query, [submissionId]);
      
      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Submission not found'
        });
      }

      const submission = result.rows[0];
      
      // Remove sensitive information for non-owners
      // In a real application, you would check if the requesting user owns this submission
      const sanitizedSubmission = {
        id: submission.id,
        problem_title: submission.problem_title,
        problem_slug: submission.problem_slug,
        difficulty: submission.difficulty,
        language: submission.language,
        status: submission.status,
        runtime_ms: submission.runtime_ms,
        memory_used_kb: submission.memory_used_kb,
        test_cases_passed: submission.test_cases_passed,
        total_test_cases: submission.total_test_cases,
        is_accepted: submission.is_accepted,
        submitted_at: submission.submitted_at,
        completed_at: submission.completed_at,
        error_message: submission.error_message,
        // Only include code and compiler output for the owner
        code: submission.code, // In real app: req.user.id === submission.user_id ? submission.code : null,
        compiler_output: submission.compiler_output
      };

      res.json({
        success: true,
        data: sanitizedSubmission
      });
    } catch (error) {
      console.error('Error fetching submission:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

/**
 * GET /api/submissions/user/:userId
 * Get user's recent submissions
 */
router.get('/user/:userId',
  [
    param('userId').isInt({ min: 1 }).withMessage('Valid user ID is required'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('problem_id').optional().isInt({ min: 1 }).withMessage('Valid problem ID is required')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const limit = parseInt(req.query.limit) || 20;
      const problemId = req.query.problem_id ? parseInt(req.query.problem_id) : null;

      let submissions;
      if (problemId) {
        // Get submissions for a specific problem
        submissions = await submissionQueries.getUserSubmissions(userId, problemId, limit);
      } else {
        // Get all recent submissions for the user
        submissions = await submissionQueries.getRecentSubmissions(userId, limit);
      }

      res.json({
        success: true,
        data: submissions
      });
    } catch (error) {
      console.error('Error fetching user submissions:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

/**
 * POST /api/submissions/:id/run
 * Run code against example test cases only (for testing without submitting)
 */
router.post('/:id/run',
  [
    param('id').isInt({ min: 1 }).withMessage('Valid submission ID is required')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const submissionId = parseInt(req.params.id);
      
      // Get submission details
      const query = `
        SELECT s.*, p.id as problem_id
        FROM submissions s
        JOIN problems p ON s.problem_id = p.id
        WHERE s.id = $1
      `;
      
      const result = await db.query(query, [submissionId]);
      
      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Submission not found'
        });
      }

      const submission = result.rows[0];
      
      // Get only example test cases (not hidden ones)
      const testCases = await testCaseQueries.getByProblemId(submission.problem_id, false);

      // Execute against example test cases only
      const results = await executeCode(submission.code, submission.language, testCases);
      
      // Return results without storing them (this is just a test run)
      res.json({
        success: true,
        message: 'Code executed against example test cases',
        data: {
          status: results.status,
          runtime_ms: results.runtime_ms,
          memory_used_kb: results.memory_used_kb,
          test_cases_passed: results.test_cases_passed,
          total_test_cases: results.total_test_cases,
          error_message: results.error_message,
          compiler_output: results.compiler_output,
          is_accepted: results.is_accepted
        }
      });
    } catch (error) {
      console.error('Error running code:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

/**
 * GET /api/submissions/stats/user/:userId
 * Get user submission statistics
 */
router.get('/stats/user/:userId',
  [
    param('userId').isInt({ min: 1 }).withMessage('Valid user ID is required')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      
      const query = `
        SELECT 
          COUNT(*) as total_submissions,
          COUNT(CASE WHEN is_accepted = true THEN 1 END) as accepted_submissions,
          COUNT(DISTINCT problem_id) as unique_problems_attempted,
          COUNT(DISTINCT CASE WHEN is_accepted = true THEN problem_id END) as unique_problems_solved,
          language,
          COUNT(*) as submissions_by_language
        FROM submissions
        WHERE user_id = $1
        GROUP BY language
        
        UNION ALL
        
        SELECT 
          COUNT(*) as total_submissions,
          COUNT(CASE WHEN is_accepted = true THEN 1 END) as accepted_submissions,
          COUNT(DISTINCT problem_id) as unique_problems_attempted,
          COUNT(DISTINCT CASE WHEN is_accepted = true THEN problem_id END) as unique_problems_solved,
          'total' as language,
          COUNT(*) as submissions_by_language
        FROM submissions
        WHERE user_id = $1
      `;
      
      const result = await db.query(query, [userId]);
      
      // Separate total stats from language-specific stats
      const totalStats = result.rows.find(row => row.language === 'total');
      const languageStats = result.rows.filter(row => row.language !== 'total');
      
      res.json({
        success: true,
        data: {
          overall: totalStats ? {
            total_submissions: parseInt(totalStats.total_submissions),
            accepted_submissions: parseInt(totalStats.accepted_submissions),
            acceptance_rate: totalStats.total_submissions > 0 
              ? (totalStats.accepted_submissions / totalStats.total_submissions * 100).toFixed(2)
              : '0.00',
            unique_problems_attempted: parseInt(totalStats.unique_problems_attempted),
            unique_problems_solved: parseInt(totalStats.unique_problems_solved)
          } : null,
          by_language: languageStats.map(stat => ({
            language: stat.language,
            submissions: parseInt(stat.submissions_by_language),
            accepted: parseInt(stat.accepted_submissions),
            acceptance_rate: stat.submissions_by_language > 0
              ? (stat.accepted_submissions / stat.submissions_by_language * 100).toFixed(2)
              : '0.00'
          }))
        }
      });
    } catch (error) {
      console.error('Error fetching submission stats:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

/**
 * GET /api/submissions/leaderboard/:problemId
 * Get leaderboard for a specific problem (fastest submissions)
 */
router.get('/leaderboard/:problemId',
  [
    param('problemId').isInt({ min: 1 }).withMessage('Valid problem ID is required'),
    query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const problemId = parseInt(req.params.problemId);
      const limit = parseInt(req.query.limit) || 10;
      
      const query = `
        SELECT DISTINCT ON (s.user_id)
          s.runtime_ms,
          s.memory_used_kb,
          s.language,
          s.submitted_at,
          u.username,
          u.avatar_url
        FROM submissions s
        JOIN users u ON s.user_id = u.id
        WHERE s.problem_id = $1 AND s.is_accepted = true
        ORDER BY s.user_id, s.runtime_ms ASC, s.submitted_at ASC
        LIMIT $2
      `;
      
      const result = await db.query(query, [problemId, limit]);
      
      // Rank the results by runtime
      const rankedSubmissions = result.rows
        .sort((a, b) => a.runtime_ms - b.runtime_ms)
        .map((submission, index) => ({
          rank: index + 1,
          username: submission.username,
          avatar_url: submission.avatar_url,
          runtime_ms: submission.runtime_ms,
          memory_used_kb: submission.memory_used_kb,
          language: submission.language,
          submitted_at: submission.submitted_at
        }));
      
      res.json({
        success: true,
        data: rankedSubmissions
      });
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Error handling middleware for this router
router.use((error, req, res, next) => {
  console.error('Submissions route error:', error);
  res.status(500).json({
    success: false,
    message: 'Internal server error in submissions routes',
    error: process.env.NODE_ENV === 'development' ? error.message : undefined
  });
});

export default router;