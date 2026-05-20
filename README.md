# DevOps Project

**Advanced Multi-Container Microservices Application using Docker Compose with JWT Authentication, Task Management, and Analytics**

An enterprise-grade task management platform demonstrating containerization, microservices architecture, user authentication, and DevOps best practices.

## Project Structure

```
├── frontend/                    # React dashboard with authentication
│   └── src/
│       ├── App.js              # Task management UI
│       ├── App.css             # Dark theme styling
│       └── FlowImage.png        # CI/CD flow diagram
├── backend/                     # Node.js + Express API
│   ├── models/                  # User and Task schemas
│   ├── controllers/             # Auth and Task logic
│   ├── routes/                  # API route definitions
│   ├── middleware/              # JWT auth middleware
│   ├── utils/                   # Token generation
│   └── server.js                # Express server entry
├── docker-compose.yml           # Multi-service orchestration
├── implementation.md            # Feature upgrade documentation
└── .env.example                 # Environment template
```

## Prerequisites

- Docker and Docker Compose (for containerized deployment)
- Node.js 18+ (for local development only)
- npm or yarn
- Git

## Features

- **User Authentication**: JWT-based login and registration with bcrypt password hashing
- **Task Management**: Create, read, update, and delete tasks with rich metadata
- **Task Metadata**: Title, description, status (todo/in-progress/done), priority (low/medium/high), due date, and category
- **Filtering & Sorting**: Search by title/description/category, filter by status/priority, sort by multiple fields
- **Dashboard Analytics**: Real-time task summary (total, completed, overdue), completion rate, and status breakdown
- **User Ownership**: Each user sees only their own tasks (query-based isolation)
- **Security**: Rate limiting, CORS, helmet headers, input validation
- **Observability**: Health check endpoint, structured logging, Mongo Express for database inspection
- **Developer Experience**: Organized backend structure with controllers, models, routes, middleware

## Getting Started

### Using Docker Compose (Recommended)

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd DevOps_Project
   ```

2. Create an `.env` file from the example:
   ```bash
   cp .env.example .env
   # Edit .env and set a strong JWT_SECRET (e.g., openssl rand -hex 32)
   ```

3. Build and start all services:
   ```bash
   docker-compose up --build
   ```

4. Access the application:
   - **Frontend Dashboard**: http://localhost:3000
   - **Backend Health**: http://localhost:5000/api/health
   - **Database Inspector**: http://localhost:8081 (Mongo Express)
   - **MongoDB Direct**: mongodb://localhost:27018/mydb

5. Sign up or log in, then start creating and managing tasks.

### Local Development (No Docker)

#### Terminal 1 - MongoDB (Docker required)
```bash
docker run -p 27017:27017 mongo:6
```

#### Terminal 2 - Backend
```bash
cd backend
npm install
npm start
```
The API will run on http://localhost:5000

#### Terminal 3 - Frontend
```bash
cd frontend
npm install
npm start
```
The UI will open at http://localhost:3000

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user: `{ name, email, password }`
- `POST /api/auth/login` - Login: `{ email, password }` → returns JWT token
- `GET /api/auth/me` - Get current user (requires Bearer token)

### Tasks (All require JWT authentication in header: `Authorization: Bearer <token>`)
- `GET /api/tasks` - List user's tasks (supports filters: `search`, `status`, `priority`, `category`, `sortBy`, `sortOrder`)
- `POST /api/tasks` - Create task: `{ title, description?, status?, priority?, dueDate?, category? }`
- `PUT /api/tasks/:id` - Update task: `{ title?, description?, status?, priority?, dueDate?, category? }`
- `PATCH /api/tasks/:id/status` - Quick status update: `{ status }`
- `DELETE /api/tasks/:id` - Delete task

### Analytics
- `GET /api/tasks/summary` - Get dashboard summary: `{ total, completed, overdue, byStatus, byPriority }`

### Health & Status
- `GET /api/health` - Service health check (no auth required)

## Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
# Database
MONGO_URI=mongodb://mongo:27017/mydb

# JWT Secret (generate with: openssl rand -hex 32)
JWT_SECRET=your_strong_secret_here

# Server
PORT=5000

# CORS
CORS_ORIGIN=http://localhost:3000
```

**Important**: Generate a strong JWT_SECRET for production. Example:
```bash
openssl rand -hex 32
# Output: a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6a7b8c9d0
```

## Technology Stack

### Frontend
- **React 18**: Component-based UI
- **Axios**: HTTP client for API calls
- **CSS3**: Dark theme with responsive design

### Backend
- **Node.js 18**: JavaScript runtime
- **Express.js**: HTTP server framework
- **Mongoose 7**: MongoDB ODM with schema validation
- **JWT**: Token-based authentication
- **bcryptjs**: Password hashing and verification
- **Helmet**: Security headers
- **express-rate-limit**: API rate limiting
- **Morgan**: Request logging
- **CORS**: Cross-origin request handling

### Database & Monitoring
- **MongoDB 6**: NoSQL database
- **Mongo Express 1.0**: Web-based MongoDB admin
- **Docker & Docker Compose**: Containerization and orchestration

## Docker Compose Services

- **frontend** (port 3000): React dashboard with task UI
- **backend** (port 5000): Express.js API server with health check
- **mongo** (port 27018): MongoDB database with health checks
- **mongo-express** (port 8081): Web UI for MongoDB inspection

## Development Workflow

### Code Organization

**Backend** (`backend/`)
```
models/        → Mongoose schemas (User, Task)
controllers/   → Business logic (auth, tasks)
routes/        → API route definitions
middleware/    → JWT auth, error handling
utils/         → Helper functions (token generation)
server.js      → Express app entry point
```

**Frontend** (`frontend/src/`)
```
App.js         → Main component with state management
App.css        → Dark theme styling
FlowImage.png  → CI/CD architecture diagram
```

### Common Tasks

**Reset database:**
```bash
docker-compose down -v
docker-compose up --build
```

**View logs:**
```bash
docker-compose logs -f backend    # Backend logs
docker-compose logs -f frontend   # Frontend logs
docker-compose logs -f mongo      # MongoDB logs
```

**Access MongoDB:**
- Mongo Express: http://localhost:8081
- MongoDB CLI: `mongosh mongodb://localhost:27018/mydb`

## Project Enhancements Over Baseline

✅ **Authentication**: JWT-based user login/registration  
✅ **Task Ownership**: User-isolated task storage  
✅ **Rich Task Data**: Status, priority, due date, category  
✅ **Filtering & Sorting**: Search, filter, sort capabilities  
✅ **Dashboard Analytics**: Real-time task statistics  
✅ **API Security**: Rate limiting, CORS, input validation  
✅ **Code Organization**: Separated controllers, models, routes  
✅ **Database Tools**: Mongo Express for inspection  
✅ **Observability**: Health checks, structured logging  
✅ **DevOps Ready**: Docker Compose with proper orchestration

## Quick Start Example

### 1. Register a User
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name": "John Doe", "email": "john@example.com", "password": "securepass123"}'
```

Response:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

### 2. Create a Task
```bash
curl -X POST http://localhost:5000/api/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your_token_here>" \
  -d '{
    "title": "Complete DevOps project",
    "description": "Finish the microservices implementation",
    "priority": "high",
    "dueDate": "2026-06-15",
    "category": "work"
  }'
```

### 3. Get Dashboard Summary
```bash
curl http://localhost:5000/api/tasks/summary \
  -H "Authorization: Bearer <your_token_here>"
```

Response:
```json
{
  "total": 5,
  "completed": 2,
  "overdue": 0,
  "byStatus": { "todo": 2, "in-progress": 1, "done": 2 },
  "byPriority": { "high": 2, "medium": 2, "low": 1 }
}
```

## Troubleshooting

**Ports already in use?**
```bash
# Change ports in docker-compose.yml
# Port mapping format: "host_port:container_port"
```

**Cannot connect to MongoDB?**
```bash
# Ensure MongoDB service is running
docker-compose up mongo
# Or check status: docker-compose ps
```

**JWT token expired or invalid?**
- Log out and log back in via the frontend
- Token expires after 7 days; generate a new one

**Frontend not connecting to backend?**
- Verify `REACT_APP_API_BASE` environment variable
- Check CORS settings in `.env`
- Ensure backend is running: `curl http://localhost:5000/api/health`

## License

MIT
