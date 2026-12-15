# To-Do List Backend (Node.js + Express + Mongoose)

## Requirements
- Node.js 18+
- MongoDB running locally or a MongoDB Atlas URI

## Environment Variables
Create a `.env` file in `backend/` (or copy `.env.example`):

```bash
cp .env.example .env
```

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/todo_fullstack
# Set allowed origin for CORS (use * for any during development)
CORS_ORIGIN=http://localhost:5173
```

## Install & Run
```
# From the backend folder
npm install
npm run dev    # nodemon
# or
npm start      # node
```

Server will start at `http://localhost:${PORT}`.

## API Endpoints
- GET `/api/health` — health check
- GET `/api/todos` — list todos (sorted by newest)
- POST `/api/todos` — create todo `{ title: string }`
- PUT `/api/todos/:id` — update todo `{ title?: string, completed?: boolean }`
- DELETE `/api/todos/:id` — delete todo

## Project Structure
```
src/
  config/config.js
  config/db.js
  index.js
  middleware/errorHandler.js
  models/Todo.js
  routes/todos.js
```
