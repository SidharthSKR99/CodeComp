# CodeComp 🚀

A modern, full-stack LeetCode-style coding platform built with React, Node.js, Express, and PostgreSQL. Practice algorithms, solve coding problems, and improve your programming skills in a sleek, responsive interface.

![CodeComp Platform](https://via.placeholder.com/800x400/4f46e5/ffffff?text=CodeComp+Platform)

## ✨ Features

### 🎯 Core Features
- **Problem Solving**: Browse and solve coding problems of varying difficulty levels
- **Multi-language Support**: Code in JavaScript, Python, Java, C++, and more
- **Real-time Code Editor**: Syntax highlighting and auto-indentation
- **Test Case Execution**: Run code against example test cases
- **Submission System**: Submit solutions and get instant feedback
- **User Profiles**: Track your progress and statistics
- **Problem Filtering**: Search and filter by difficulty, tags, and categories

### 📊 Statistics & Analytics
- Progress tracking by difficulty level
- Submission history and statistics
- Performance metrics (runtime, memory usage)
- Acceptance rates and leaderboards
- User ranking system

### 🛡️ Technical Features
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile
- **Secure API**: Rate limiting, input validation, and security headers
- **Database Optimization**: Indexed queries and connection pooling
- **Error Handling**: Comprehensive error management and logging
- **Code Execution**: Safe, sandboxed code execution (mock implementation)

## 🏗️ Architecture

```
CodeComp/
├── client/                 # React Frontend
│   ├── public/            # Static assets
│   ├── src/               # Source code
│   │   ├── App.jsx        # Main React component
│   │   ├── index.js       # Entry point
│   │   └── index.css      # Global styles
│   └── package.json       # Frontend dependencies
│
├── server/                # Node.js Backend
│   ├── routes/            # API route handlers
│   │   ├── problems.js    # Problem-related endpoints
│   │   └── submissions.js # Submission-related endpoints
│   ├── db.js              # Database connection & queries
│   ├── index.js           # Express server setup
│   ├── .env.example       # Environment variables template
│   └── package.json       # Backend dependencies
│
├── schema.sql             # PostgreSQL database schema
└── README.md              # This file
```

## 🗄️ Database Schema

The platform uses PostgreSQL with 6 main tables:

1. **users** - User accounts and profiles
2. **problems** - Coding problems and metadata
3. **tags** - Problem categorization tags
4. **problem_tags** - Many-to-many relationship between problems and tags
5. **test_cases** - Test cases for problem validation
6. **submissions** - User code submissions and results

### Key Features of the Schema:
- **Automatic Statistics**: Triggers update user stats when submissions are accepted
- **Flexible Tagging**: Many-to-many relationship for problem categorization
- **Performance Optimization**: Strategic indexes for fast queries
- **Data Integrity**: Foreign keys and constraints ensure data consistency

## 🚀 Quick Start

### Prerequisites

Make sure you have the following installed:
- **Node.js** (v18.0.0 or higher)
- **PostgreSQL** (v13 or higher)
- **npm** (v9.0.0 or higher)

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/codecomp.git
cd codecomp
```

### 2. Database Setup

1. **Create PostgreSQL Database:**
```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE codecomp;

# Exit PostgreSQL prompt
\q
```

2. **Initialize Database Schema:**
```bash
# Run the schema file
psql -U postgres -d codecomp -f schema.sql
```

This will create all tables, indexes, triggers, and sample data.

### 3. Backend Setup

1. **Navigate to server directory:**
```bash
cd server
```

2. **Install dependencies:**
```bash
npm install
```

3. **Configure environment variables:**
```bash
# Copy example environment file
copy .env.example .env

# Edit .env file with your database credentials
# Update DB_PASSWORD, DB_USER, etc. as needed
```

4. **Start the server:**
```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

The server will start on `http://localhost:3001`

### 4. Frontend Setup

1. **Open new terminal and navigate to client directory:**
```bash
cd client
```

2. **Install dependencies:**
```bash
npm install
```

3. **Start the development server:**
```bash
npm run dev
```

The client will start on `http://localhost:3000`

## 🖥️ Usage

### Accessing the Application

1. Open your browser and go to `http://localhost:3000`
2. Browse the problems list on the homepage
3. Click on any problem to start solving
4. Use the built-in code editor to write your solution
5. Run your code against example test cases
6. Submit your solution for full evaluation

### API Endpoints

The backend provides a RESTful API:

#### Problems
- `GET /api/problems` - Get all problems (with filtering)
- `GET /api/problems/:slug` - Get specific problem details
- `POST /api/problems` - Create new problem (admin only)
- `GET /api/problems/:slug/test-cases` - Get test cases

#### Submissions
- `POST /api/submissions` - Submit a solution
- `GET /api/submissions/:id` - Get submission results
- `GET /api/submissions/user/:userId` - Get user submissions
- `POST /api/submissions/:id/run` - Test code against examples

#### Other
- `GET /health` - Health check endpoint
- `GET /api` - API information
- `POST /api/auth/login` - Mock login endpoint
- `GET /api/auth/me` - Get current user info

## 🛠️ Development

### Frontend Development

The frontend is built with:
- **React 18** - Modern React with hooks
- **Vite** - Fast build tool and dev server
- **Tailwind CSS** - Utility-first CSS framework
- **Lucide React** - Beautiful icon library

Key components:
- `Header` - Navigation and user menu
- `ProblemsList` - Browse and filter problems
- `ProblemDetail` - Problem description and code editor
- `CodeEditor` - Syntax-highlighted code editor
- `UserProfile` - User statistics and submission history

### Backend Development

The backend uses:
- **Express.js** - Web application framework
- **PostgreSQL** - Relational database
- **pg** - PostgreSQL client for Node.js
- **Helmet** - Security middleware
- **express-rate-limit** - Rate limiting
- **express-validator** - Input validation

### Database Queries

The application includes optimized database queries with:
- Connection pooling for performance
- Parameterized queries to prevent SQL injection
- Proper indexing for fast lookups
- Transaction support for data consistency

## 🔧 Configuration

### Environment Variables

Copy `server/.env.example` to `server/.env` and configure:

```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=codecomp
DB_USER=postgres
DB_PASSWORD=your_password

# Server
NODE_ENV=development
PORT=3001

# Frontend
FRONTEND_URL=http://localhost:3000
```

### Database Configuration

The application supports various PostgreSQL configurations:
- Local development setup
- Docker containerized database
- Cloud database services (AWS RDS, Google Cloud SQL, etc.)

## 📦 Deployment

### Production Build

1. **Build the frontend:**
```bash
cd client
npm run build
```

2. **Prepare the backend:**
```bash
cd server
npm install --production
```

3. **Set production environment variables:**
```bash
NODE_ENV=production
PORT=3001
DB_HOST=your_production_db_host
# ... other production configs
```

### Docker Deployment (Optional)

Create `Dockerfile` for each service:

```dockerfile
# Frontend Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

### Cloud Deployment

The application can be deployed on:
- **Vercel** (Frontend) + **Heroku** (Backend)
- **Netlify** (Frontend) + **Railway** (Backend)
- **AWS** (Full stack with RDS)
- **Google Cloud Platform**
- **DigitalOcean App Platform**

## 🧪 Testing

### Running Tests

```bash
# Backend tests
cd server
npm test

# Frontend tests
cd client
npm test
```

### API Testing

Use tools like Postman or curl to test API endpoints:

```bash
# Get all problems
curl http://localhost:3001/api/problems

# Get specific problem
curl http://localhost:3001/api/problems/two-sum

# Health check
curl http://localhost:3001/health
```

## 📊 Performance

### Frontend Optimization
- Code splitting with React.lazy
- Memoization with useMemo and useCallback
- Efficient re-rendering with proper key props
- Image optimization and lazy loading

### Backend Optimization
- Database connection pooling
- Query optimization with proper indexes
- Caching strategies (Redis for future implementation)
- Rate limiting to prevent abuse
- Gzip compression for responses

## 🛡️ Security

### Implemented Security Features
- **Helmet.js** - Sets security headers
- **CORS** - Cross-origin resource sharing configuration
- **Rate Limiting** - Prevents API abuse
- **Input Validation** - Validates and sanitizes all inputs
- **SQL Injection Prevention** - Parameterized queries
- **XSS Protection** - Content Security Policy

### Future Security Enhancements
- JWT authentication
- Password hashing with bcrypt
- OAuth integration (Google, GitHub)
- API key authentication
- Audit logging

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### Development Guidelines
- Follow the existing code style
- Write meaningful commit messages
- Add tests for new features
- Update documentation as needed
- Ensure all tests pass before submitting

## 🗺️ Roadmap

### Phase 1 (Current) ✅
- [x] Basic problem browsing and solving
- [x] User interface with React
- [x] PostgreSQL database schema
- [x] Express.js API server
- [x] Mock code execution

### Phase 2 (Near Future)
- [ ] User authentication and registration
- [ ] Real code execution with Docker sandboxing
- [ ] Contest system
- [ ] Discussion forums
- [ ] Solution explanations

### Phase 3 (Future)
- [ ] Video explanations
- [ ] Premium features
- [ ] Company-specific problem sets
- [ ] Interview simulation
- [ ] Mobile app (React Native)

## 🐛 Known Issues

- Code execution is currently mocked (returns random results)
- No user authentication system yet
- No real-time code collaboration
- Limited language support in syntax highlighting

## ❓ FAQ

**Q: Is this production-ready?**
A: This is a demonstration/learning project. For production use, implement proper authentication, real code execution, and enhanced security.

**Q: Can I add more programming languages?**
A: Yes! Update the language options in both frontend and backend validation.

**Q: How do I add more problems?**
A: Use the database schema to insert new problems, or implement the admin interface.

**Q: Can I customize the UI theme?**
A: Yes! Modify the Tailwind CSS classes in the React components.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 📞 Support

If you have any questions or run into issues:

1. Check the [FAQ section](#-faq)
2. Search existing [GitHub Issues](https://github.com/yourusername/codecomp/issues)
3. Create a new issue if needed
4. Contact the development team

## 🙏 Acknowledgments

- Inspired by LeetCode, HackerRank, and CodeSignal
- Built with amazing open-source technologies
- Icons provided by Lucide React
- UI inspiration from modern coding platforms

---

**Happy Coding! 🎉**

*Built with ❤️ for the coding community*