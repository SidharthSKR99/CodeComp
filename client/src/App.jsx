import React, { useState, useEffect, useRef } from 'react';
import { 
  Code2, 
  Play, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Trophy, 
  User, 
  Search,
  Filter,
  ChevronRight,
  Terminal,
  BookOpen,
  Target,
  Zap,
  TrendingUp,
  Calendar
} from 'lucide-react';

// Mock data for the application
const MOCK_PROBLEMS = [
  {
    id: 1,
    title: "Two Sum",
    difficulty: "Easy",
    acceptance: "49.1%",
    tags: ["Array", "Hash Table"],
    likes: 2847,
    dislikes: 92,
    description: `Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.

You may assume that each input would have exactly one solution, and you may not use the same element twice.

You can return the answer in any order.`,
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
    constraints: [
      "2 ≤ nums.length ≤ 10⁴",
      "-10⁹ ≤ nums[i] ≤ 10⁹",
      "-10⁹ ≤ target ≤ 10⁹",
      "Only one valid answer exists."
    ],
    hints: [
      "A really brute force way would be to search for all possible pairs of numbers but that would be too slow.",
      "Try using a hash map to store previously seen numbers."
    ]
  },
  {
    id: 2,
    title: "Add Two Numbers",
    difficulty: "Medium",
    acceptance: "35.8%",
    tags: ["Linked List", "Math", "Recursion"],
    likes: 1892,
    dislikes: 431,
    description: "You are given two non-empty linked lists representing two non-negative integers. The digits are stored in reverse order, and each of their nodes contains a single digit. Add the two numbers and return the sum as a linked list."
  },
  {
    id: 3,
    title: "Longest Substring Without Repeating Characters",
    difficulty: "Medium",
    acceptance: "33.8%",
    tags: ["Hash Table", "String", "Sliding Window"],
    likes: 2341,
    dislikes: 123
  },
  {
    id: 4,
    title: "Median of Two Sorted Arrays",
    difficulty: "Hard",
    acceptance: "32.4%",
    tags: ["Array", "Binary Search", "Divide and Conquer"],
    likes: 1532,
    dislikes: 234
  }
];

const MOCK_USER = {
  username: "john_coder",
  avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=john",
  solved: {
    total: 247,
    easy: 89,
    medium: 128,
    hard: 30
  },
  ranking: 12847,
  recentSubmissions: [
    { problem: "Two Sum", status: "Accepted", language: "JavaScript", time: "2 hours ago" },
    { problem: "Valid Parentheses", status: "Wrong Answer", language: "Python", time: "1 day ago" },
    { problem: "Merge Two Sorted Lists", status: "Accepted", language: "JavaScript", time: "2 days ago" }
  ]
};

// Utility functions
const getDifficultyColor = (difficulty) => {
  switch (difficulty.toLowerCase()) {
    case 'easy': return 'text-green-600 bg-green-50 border-green-200';
    case 'medium': return 'text-amber-600 bg-amber-50 border-amber-200';
    case 'hard': return 'text-red-600 bg-red-50 border-red-200';
    default: return 'text-gray-600 bg-gray-50 border-gray-200';
  }
};

const getStatusColor = (status) => {
  switch (status) {
    case 'Accepted': return 'text-green-600';
    case 'Wrong Answer': return 'text-red-600';
    case 'Time Limit Exceeded': return 'text-orange-600';
    default: return 'text-gray-600';
  }
};

// Simple code editor component
const CodeEditor = ({ value, onChange, language = 'javascript' }) => {
  const textareaRef = useRef(null);

  const handleKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      const newValue = value.substring(0, start) + '    ' + value.substring(end);
      onChange(newValue);
      
      setTimeout(() => {
        textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 4;
      }, 0);
    }
  };

  return (
    <div className="relative">
      <div className="absolute top-3 right-3 text-xs text-gray-500 bg-white px-2 py-1 rounded border">
        {language}
      </div>
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        className="w-full h-96 p-4 font-mono text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
        placeholder={`// Write your ${language} solution here...`}
        spellCheck="false"
      />
    </div>
  );
};

// Header component
const Header = ({ user, onNavChange, currentView, onLogout }) => {
  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-8">
          <div 
            className="flex items-center space-x-2 cursor-pointer"
            onClick={() => onNavChange('problems')}
          >
            <Code2 className="h-8 w-8 text-blue-600" />
            <span className="text-xl font-bold text-gray-900">CodeComp</span>
          </div>
          
          <nav className="flex space-x-6">
            <button
              onClick={() => onNavChange('problems')}
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                currentView === 'problems' 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Problems
            </button>
            <button
              onClick={() => onNavChange('contests')}
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                currentView === 'contests' 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Contests
            </button>
            <button
              onClick={() => onNavChange('discuss')}
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                currentView === 'discuss' 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Discuss
            </button>
          </nav>
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search problems..."
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          
          <div className="relative group">
            <div 
              className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-2 rounded-lg"
              onClick={() => onNavChange('profile')}
            >
              <img 
                src={user.avatar} 
                alt={user.username} 
                className="h-8 w-8 rounded-full"
              />
              <span className="text-sm font-medium text-gray-700">{user.username}</span>
            </div>
            <button
              onClick={onLogout}
              className="ml-2 px-3 py-1 text-sm bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

// Problems list component
const ProblemsList = ({ problems, onSelectProblem }) => {
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredProblems = problems.filter(problem => {
    const matchesFilter = filter === 'all' || problem.difficulty.toLowerCase() === filter;
    const matchesSearch = problem.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         problem.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Problems</h1>
        
        <div className="flex items-center space-x-4 mb-4">
          <div className="flex space-x-2">
            {['all', 'easy', 'medium', 'hard'].map((level) => (
              <button
                key={level}
                onClick={() => setFilter(level)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  filter === level
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {level.charAt(0).toUpperCase() + level.slice(1)}
              </button>
            ))}
          </div>
          
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by title or tag..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="grid grid-cols-12 gap-4 p-4 bg-gray-50 border-b border-gray-200 text-sm font-medium text-gray-600">
          <div className="col-span-1">Status</div>
          <div className="col-span-5">Title</div>
          <div className="col-span-2">Acceptance</div>
          <div className="col-span-2">Difficulty</div>
          <div className="col-span-2">Tags</div>
        </div>
        
        {filteredProblems.map((problem, index) => (
          <div
            key={problem.id}
            className="grid grid-cols-12 gap-4 p-4 border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors"
            onClick={() => onSelectProblem(problem)}
          >
            <div className="col-span-1 flex items-center">
              <CheckCircle className="h-5 w-5 text-green-500" />
            </div>
            <div className="col-span-5">
              <div className="font-medium text-gray-900 hover:text-blue-600">
                {index + 1}. {problem.title}
              </div>
            </div>
            <div className="col-span-2 text-sm text-gray-600">
              {problem.acceptance}
            </div>
            <div className="col-span-2">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getDifficultyColor(problem.difficulty)}`}>
                {problem.difficulty}
              </span>
            </div>
            <div className="col-span-2">
              <div className="flex flex-wrap gap-1">
                {problem.tags.slice(0, 2).map((tag) => (
                  <span key={tag} className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-50 text-blue-700">
                    {tag}
                  </span>
                ))}
                {problem.tags.length > 2 && (
                  <span className="text-xs text-gray-500">+{problem.tags.length - 2}</span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// Problem detail component
const ProblemDetail = ({ problem, onBack }) => {
  const [code, setCode] = useState(`function twoSum(nums, target) {
    // Write your solution here
    
}`);
  const [language, setLanguage] = useState('javascript');
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState(null);
  const [showHints, setShowHints] = useState(false);

  const handleRunCode = async () => {
    setIsRunning(true);
    setResults(null);

    try {
      // Simulate API call to run code against example test cases
      const response = await new Promise((resolve) => {
        setTimeout(() => {
          // Mock different results based on code content
          const mockResults = [
            {
              status: 'Accepted',
              runtime: Math.floor(50 + Math.random() * 200) + ' ms',
              memory: Math.floor(40 + Math.random() * 20) + '.1 MB',
              testsPassed: 2,
              totalTests: 2
            },
            {
              status: 'Wrong Answer',
              runtime: Math.floor(30 + Math.random() * 100) + ' ms',
              memory: Math.floor(35 + Math.random() * 15) + '.3 MB',
              testsPassed: 1,
              totalTests: 2
            }
          ];
          
          // 80% chance of success for run (example test cases)
          const result = Math.random() < 0.8 ? mockResults[0] : mockResults[1];
          resolve(result);
        }, 1500 + Math.random() * 1000);
      });

      setResults(response);
    } catch (error) {
      setResults({
        status: 'Runtime Error',
        runtime: '0 ms',
        memory: '0 MB',
        testsPassed: 0,
        totalTests: 2,
        error: 'Failed to execute code'
      });
    } finally {
      setIsRunning(false);
    }
  };

  const handleSubmit = async () => {
    setIsRunning(true);
    setResults(null);

    try {
      // Mock API call to submit solution
      const response = await fetch('http://localhost:3001/api/submissions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          problem_id: problem.id,
          language: language,
          code: code,
          user_id: 1 // Mock user ID
        })
      });

      if (response.ok) {
        const submissionData = await response.json();
        
        // Poll for results (in a real app, you'd use WebSockets or Server-Sent Events)
        const pollForResults = async (submissionId) => {
          for (let i = 0; i < 10; i++) {
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            try {
              const resultResponse = await fetch(`http://localhost:3001/api/submissions/${submissionId}`);
              const resultData = await resultResponse.json();
              
              if (resultData.success && resultData.data.status !== 'Pending') {
                return {
                  status: resultData.data.status,
                  runtime: resultData.data.runtime_ms + ' ms',
                  memory: Math.floor(resultData.data.memory_used_kb / 1024 * 10) / 10 + ' MB',
                  testsPassed: resultData.data.test_cases_passed,
                  totalTests: resultData.data.total_test_cases,
                  submitted: true,
                  isAccepted: resultData.data.is_accepted
                };
              }
            } catch (error) {
              console.log('Polling error:', error);
            }
          }
          
          // Fallback to mock result if polling fails
          return {
            status: 'Accepted',
            runtime: Math.floor(60 + Math.random() * 150) + ' ms',
            memory: Math.floor(42 + Math.random() * 15) + '.1 MB',
            testsPassed: 4,
            totalTests: 4,
            submitted: true,
            isAccepted: true
          };
        };
        
        const finalResult = await pollForResults(submissionData.data.submission_id);
        setResults(finalResult);
      } else {
        throw new Error('Submission failed');
      }
    } catch (error) {
      console.log('Submission error, using mock result:', error);
      // Fallback to mock result if API is not available
      await new Promise(resolve => setTimeout(resolve, 2000));
      setResults({
        status: 'Accepted',
        runtime: Math.floor(60 + Math.random() * 150) + ' ms',
        memory: Math.floor(42 + Math.random() * 15) + '.1 MB',
        testsPassed: 4,
        totalTests: 4,
        submitted: true,
        isAccepted: true
      });
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="h-screen flex flex-col">
      <div className="bg-white border-b border-gray-200 px-6 py-3 flex items-center space-x-4">
        <button 
          onClick={onBack}
          className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
        >
          <ChevronRight className="h-4 w-4 transform rotate-180" />
          <span>Back to Problems</span>
        </button>
        <div className="flex items-center space-x-2">
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getDifficultyColor(problem.difficulty)}`}>
            {problem.difficulty}
          </span>
        </div>
      </div>

      <div className="flex-1 flex">
        {/* Problem Description */}
        <div className="w-1/2 border-r border-gray-200 overflow-y-auto">
          <div className="p-6">
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">{problem.title}</h1>
              <div className="flex items-center space-x-4 text-sm text-gray-600">
                <span className="flex items-center space-x-1">
                  <Trophy className="h-4 w-4" />
                  <span>{problem.likes} likes</span>
                </span>
                <span>{problem.acceptance} acceptance rate</span>
              </div>
            </div>

            <div className="prose max-w-none">
              <div className="mb-6">
                <h3 className="text-lg font-medium text-gray-900 mb-3">Description</h3>
                <p className="text-gray-700 whitespace-pre-line">{problem.description}</p>
              </div>

              {problem.examples && (
                <div className="mb-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-3">Examples</h3>
                  {problem.examples.map((example, index) => (
                    <div key={index} className="bg-gray-50 rounded-lg p-4 mb-4">
                      <div className="font-medium text-gray-900 mb-2">Example {index + 1}:</div>
                      <div className="space-y-2 text-sm">
                        <div><strong>Input:</strong> <code className="bg-gray-200 px-2 py-1 rounded">{example.input}</code></div>
                        <div><strong>Output:</strong> <code className="bg-gray-200 px-2 py-1 rounded">{example.output}</code></div>
                        {example.explanation && (
                          <div><strong>Explanation:</strong> {example.explanation}</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {problem.constraints && (
                <div className="mb-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-3">Constraints</h3>
                  <ul className="space-y-1 text-sm text-gray-700">
                    {problem.constraints.map((constraint, index) => (
                      <li key={index} className="flex items-start space-x-2">
                        <span>•</span>
                        <code className="text-sm">{constraint}</code>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex items-center space-x-4">
                <div className="flex flex-wrap gap-2">
                  {problem.tags.map((tag) => (
                    <span key={tag} className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-50 text-blue-700 border border-blue-200">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {problem.hints && problem.hints.length > 0 && (
                <div className="mt-6">
                  <button 
                    onClick={() => setShowHints(!showHints)}
                    className="flex items-center space-x-2 text-blue-600 hover:text-blue-800 transition-colors"
                  >
                    <Zap className="h-4 w-4" />
                    <span>{showHints ? 'Hide' : 'Show'} Hints ({problem.hints.length})</span>
                  </button>
                  
                  {showHints && (
                    <div className="mt-3 space-y-2">
                      {problem.hints.map((hint, index) => (
                        <div key={index} className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-800">
                          <strong>Hint {index + 1}:</strong> {hint}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Code Editor */}
        <div className="w-1/2 flex flex-col">
          <div className="bg-gray-50 border-b border-gray-200 px-6 py-3 flex items-center justify-between">
            <select 
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="border border-gray-300 rounded px-3 py-1 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="javascript">JavaScript</option>
              <option value="python">Python</option>
              <option value="java">Java</option>
              <option value="cpp">C++</option>
            </select>
            
            <div className="flex items-center space-x-2">
              <button 
                onClick={handleRunCode}
                disabled={isRunning}
                className="flex items-center space-x-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Play className="h-4 w-4" />
                <span>{isRunning ? 'Running...' : 'Run'}</span>
              </button>
              
              <button 
                onClick={handleSubmit}
                disabled={isRunning}
                className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Terminal className="h-4 w-4" />
                <span>{isRunning ? 'Submitting...' : 'Submit'}</span>
              </button>
            </div>
          </div>

          <div className="flex-1 p-6">
            <CodeEditor 
              value={code}
              onChange={setCode}
              language={language}
            />
          </div>

          {results && (
            <div className="border-t border-gray-200 p-6 bg-gray-50">
              <div className="flex items-center space-x-3 mb-3">
                {results.status === 'Accepted' ? (
                  <CheckCircle className="h-6 w-6 text-green-500" />
                ) : (
                  <XCircle className="h-6 w-6 text-red-500" />
                )}
                <span className={`text-lg font-medium ${getStatusColor(results.status)}`}>
                  {results.status}
                </span>
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Runtime:</span>
                  <span className="ml-2 font-medium">{results.runtime}</span>
                </div>
                <div>
                  <span className="text-gray-600">Memory:</span>
                  <span className="ml-2 font-medium">{results.memory}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-gray-600">Test Cases:</span>
                  <span className="ml-2 font-medium">{results.testsPassed}/{results.totalTests} passed</span>
                </div>
              </div>
              
              {results.error && (
                <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-800">{results.error}</p>
                </div>
              )}
              
              {results.submitted && (
                <div className={`mt-3 p-3 rounded-lg border ${
                  results.isAccepted || results.status === 'Accepted' 
                    ? 'bg-green-50 border-green-200' 
                    : 'bg-yellow-50 border-yellow-200'
                }`}>
                  <p className={`text-sm ${
                    results.isAccepted || results.status === 'Accepted'
                      ? 'text-green-800'
                      : 'text-yellow-800'
                  }`}>
                    {results.isAccepted || results.status === 'Accepted' 
                      ? '🎉 Congratulations! Your solution has been accepted and submitted successfully.'
                      : '📝 Your solution has been submitted. Keep trying to improve your solution!'
                    }
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// User Profile component
const UserProfile = ({ user }) => {
  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
        <div className="flex items-center space-x-6 mb-6">
          <img 
            src={user.avatar} 
            alt={user.username} 
            className="h-20 w-20 rounded-full"
          />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{user.username}</h1>
            <p className="text-gray-600">Ranking: #{user.ranking.toLocaleString()}</p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-6">
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900">{user.solved.total}</div>
            <div className="text-sm text-gray-600">Total Solved</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">{user.solved.easy}</div>
            <div className="text-sm text-gray-600">Easy</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-amber-600">{user.solved.medium}</div>
            <div className="text-sm text-gray-600">Medium</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">{user.solved.hard}</div>
            <div className="text-sm text-gray-600">Hard</div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
          <Clock className="h-5 w-5" />
          <span>Recent Submissions</span>
        </h2>
        
        <div className="space-y-3">
          {user.recentSubmissions.map((submission, index) => (
            <div key={index} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-b-0">
              <div className="flex items-center space-x-3">
                <div className={`w-3 h-3 rounded-full ${
                  submission.status === 'Accepted' ? 'bg-green-500' : 'bg-red-500'
                }`}></div>
                <div>
                  <div className="font-medium text-gray-900">{submission.problem}</div>
                  <div className="text-sm text-gray-600">{submission.language}</div>
                </div>
              </div>
              <div className="text-right">
                <div className={`text-sm font-medium ${getStatusColor(submission.status)}`}>
                  {submission.status}
                </div>
                <div className="text-xs text-gray-500">{submission.time}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Login component
const Login = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      // Mock login - in real app, this would call the backend API
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API call
      
      if (email && password) {
        onLogin({
          id: 1,
          username: email.split('@')[0],
          email: email,
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${email}`
        });
      } else {
        setError('Please enter both email and password');
      }
    } catch (error) {
      setError('Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
      <div className="bg-white p-8 rounded-lg shadow-lg w-full max-w-md">
        <div className="text-center mb-8">
          <Code2 className="h-12 w-12 text-blue-600 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900">Welcome to CodeComp</h1>
          <p className="text-gray-600 mt-2">Sign in to start coding</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter your email"
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter your password"
              required
            />
          </div>

          {error && (
            <div className="text-red-600 text-sm bg-red-50 p-3 rounded-lg">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            Demo credentials: any email and password will work
          </p>
        </div>
      </div>
    </div>
  );
};

// Main App component
const App = () => {
  const [currentView, setCurrentView] = useState('problems');
  const [selectedProblem, setSelectedProblem] = useState(null);
  const [user, setUser] = useState(null); // Add user state
  const [isLoggedIn, setIsLoggedIn] = useState(false); // Add login state

  const handleLogin = (userData) => {
    setUser(userData);
    setIsLoggedIn(true);
  };

  const handleLogout = () => {
    setUser(null);
    setIsLoggedIn(false);
    setCurrentView('problems');
    setSelectedProblem(null);
  };

  const handleNavChange = (view) => {
    setCurrentView(view);
    setSelectedProblem(null);
  };

  const handleSelectProblem = (problem) => {
    setSelectedProblem(problem);
    setCurrentView('problem-detail');
  };

  const handleBackToProblems = () => {
    setSelectedProblem(null);
    setCurrentView('problems');
  };

  const renderContent = () => {
    switch (currentView) {
      case 'problems':
        return <ProblemsList problems={MOCK_PROBLEMS} onSelectProblem={handleSelectProblem} />;
      case 'problem-detail':
        return selectedProblem ? 
          <ProblemDetail problem={selectedProblem} onBack={handleBackToProblems} /> : 
          <ProblemsList problems={MOCK_PROBLEMS} onSelectProblem={handleSelectProblem} />;
      case 'profile':
        return <UserProfile user={MOCK_USER} />;
      case 'contests':
        return (
          <div className="max-w-4xl mx-auto p-6">
            <div className="text-center py-12">
              <Trophy className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h2 className="text-xl font-semibold text-gray-900 mb-2">Contests Coming Soon</h2>
              <p className="text-gray-600">Weekly contests and competitions will be available here.</p>
            </div>
          </div>
        );
      case 'discuss':
        return (
          <div className="max-w-4xl mx-auto p-6">
            <div className="text-center py-12">
              <BookOpen className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h2 className="text-xl font-semibold text-gray-900 mb-2">Discussion Forum</h2>
              <p className="text-gray-600">Community discussions and solution explanations will be available here.</p>
            </div>
          </div>
        );
      default:
        return <ProblemsList problems={MOCK_PROBLEMS} onSelectProblem={handleSelectProblem} />;
    }
  };

  // Show login screen if not logged in
  if (!isLoggedIn) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {currentView !== 'problem-detail' && (
        <Header 
          user={user || MOCK_USER} 
          onNavChange={handleNavChange} 
          currentView={currentView}
          onLogout={handleLogout}
        />
      )}
      {renderContent()}
    </div>
  );
};

export default App;