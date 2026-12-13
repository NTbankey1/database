# Podman Setup for To-Do Full-Stack

This directory contains Containerfiles and a `podman-compose.yml` to run MongoDB, Backend, and Frontend together using Podman.

## Requirements
- Podman 4+
- podman-compose

## Services
- `mongo`: MongoDB 7 with volume `mongo_data`
- `backend`: Node/Express API on port 5000
- `frontend`: Vite preview on port 4173 (build output)

## Quick Start
```
cd podman
./build.sh
./up.sh
```
- Frontend: http://localhost:4173
- Backend: http://localhost:5000
- Health: http://localhost:5000/api/health

## Environment
Defaults are set in `podman-compose.yml`:
- Backend:
  - `PORT=5000`
  - `MONGODB_URI=mongodb://mongo:27017/todo_fullstack`
  - `CORS_ORIGIN=http://localhost:4173`
- Frontend:
  - `VITE_API_BASE_URL=http://backend:5000` (inside the podman network)

To override, create a `.env` next to `podman-compose.yml` and reference variables in the compose file as needed.

## Stop & Cleanup
```
cd podman
./down.sh
```
This stops and removes the containers but keeps the `mongo_data` volume.
