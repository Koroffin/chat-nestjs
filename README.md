# Chat Application

A full-stack chat application built with NestJS backend, SvelteKit frontend, and MongoDB database, all containerized with Docker.

## Tech Stack

- **Backend**: NestJS (TypeScript) - Port 3445
- **Frontend**: SvelteKit (TypeScript) - Port 3444
- **Database**: MongoDB 7
- **Containerization**: Docker & Docker Compose

## Prerequisites

- Docker
- Docker Compose

## Getting Started

### 1. Start all services

```bash
docker-compose up
```

This will start three services:
- MongoDB database (internal only)
- Backend API at http://localhost:3445
- Frontend at http://localhost:3444

After that on your first setup you'll need to run all DB migrations:

```
    docker-compose exec backend npm run migrate:users
```
```
    docker-compose exec backend npm run migrate:conversations
```

### 2. Verify services are running

**Backend health check**:
```bash
curl http://localhost:3445/health
```
Should return: `{"status":"ok"}`

**Frontend**:
Open http://localhost:3444 in your browser

### 3. Stop services

```bash
docker-compose down
```

To remove volumes as well:
```bash
docker-compose down -v
```

## Development

### Hot Reload

Both backend and frontend support hot reload:

- **Backend**: File changes trigger automatic restart via NestJS's watch mode
- **Frontend**: File changes trigger instant browser updates via Vite HMR

### Project Structure

```
.
├── backend/          # NestJS backend application
│   ├── src/          # Source code
│   ├── Dockerfile    # Backend container config
│   └── package.json  # Backend dependencies
├── frontend/         # SvelteKit frontend application
│   ├── src/          # Source code
│   ├── Dockerfile    # Frontend container config
│   └── package.json  # Frontend dependencies
└── docker-compose.yml # Multi-container orchestration
```

### Environment Variables

Backend environment variables (configured in docker-compose.yml):
- `NODE_ENV`: development
- `PORT`: 3445
- `MONGODB_URI`: mongodb://mongodb:27017/chatdb

Frontend environment variables:
- `VITE_API_URL`: http://localhost:3445

### Database

MongoDB runs on internal Docker network. Connect from backend using:
```
mongodb://mongodb:27017/chatdb
```

Data persists in Docker volumes:
- `mongo-data`: Database files
- `mongo-config`: Configuration files

## Testing

All tests run inside the backend Docker container using Jest.

### Run all tests

```bash
docker-compose exec backend npm run test
```

### Run tests in watch mode

```bash
docker-compose exec backend npm run test:watch
```

### Run tests with coverage

```bash
docker-compose exec backend npm run test:cov
```

## Troubleshooting

### Services won't start

Check if ports are already in use:
```bash
lsof -i :3444  # Frontend port
lsof -i :3445  # Backend port
```

### Hot reload not working

**Frontend**: Ensure `usePolling: true` is set in `frontend/vite.config.ts`

**Backend**: Check that source code is mounted correctly in docker-compose.yml

### Database connection issues

Wait for MongoDB health check to pass before backend starts. Check logs:
```bash
docker-compose logs mongodb
docker-compose logs backend
```

## License

MIT
