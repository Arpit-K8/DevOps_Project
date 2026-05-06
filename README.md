# DevOps Project

Task: Multi-Container Microservices Application using Docker Compose with Automated CI/CD Pipeline

## Project Structure

```
├── frontend/          # React application
├── backend/           # Express.js API server
├── docker-compose.yml # Docker compose configuration
└── .env              # Environment variables (not committed)
```

## Prerequisites

- Docker and Docker Compose
- Node.js 18+ (for local development)
- npm or yarn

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
   ```

3. Build and start the services:
   ```bash
   docker-compose up --build
   ```

4. Access the application:
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000
   - MongoDB: localhost:27018

### Local Development

#### Backend
```bash
cd backend
npm install
npm start
```

#### Frontend
```bash
cd frontend
npm install
npm start
```

## API Endpoints

- `GET /api/items` - Get all items (supports search query parameter `?q=`)
- `POST /api/items` - Create a new item
- `DELETE /api/items/:id` - Delete an item by ID

## Environment Variables

Copy `.env.example` to `.env` and configure:

```
MONGO_URI=mongodb://mongo:27017/mydb
```

## Technology Stack

- **Frontend**: React 18, Axios
- **Backend**: Express.js, Mongoose, CORS
- **Database**: MongoDB 6
- **Containerization**: Docker & Docker Compose

## Development

### Running Services Individually

```bash
# Terminal 1 - Backend
cd backend
npm install
npm start

# Terminal 2 - Frontend
cd frontend
npm install
npm start

# Terminal 3 - MongoDB (requires Docker)
docker run -p 27017:27017 mongo:6
```

## Docker Compose Services

- **frontend**: React app on port 3000
- **backend**: Express API on port 5000
- **mongo**: MongoDB on port 27018 (mapped from 27017)

## License

MIT
