# multi-db-user-insight-mini

A minimal microservices demo using three databases:
- user_service (MySQL): CRUD users
- activity_service (MongoDB): track user activities
- analytics_service (PostgreSQL): aggregate activity counts per user and globally

## Services
- user_service: FastAPI + SQLAlchemy (sync) + MySQL
  - Endpoints: GET/POST/PUT/DELETE /users, GET /users/{id}
- activity_service: FastAPI + Motor (async) + MongoDB
  - Endpoints: POST /activities, GET /activities, GET /activities/user/{id}
- analytics_service: FastAPI + SQLAlchemy (async) + Postgres
  - Endpoints: GET /analytics/user/{id}, GET /analytics/global

## Local run (Podman)
Prereqs: running MySQL, MongoDB, Postgres on localhost with creds in `config/default.env` (or pass env vars).

```
# user service
export MYSQL_URL="mysql+pymysql://root:password@localhost:3306/users_db"
bash podman/run_user_service.sh

# activity service
export MONGO_URL="mongodb://localhost:27017"
export MONGO_DB=activity_db
bash podman/run_activity_service.sh

# analytics service
export POSTGRES_URL="postgresql+asyncpg://postgres:password@localhost:5432/analytics_db"
bash podman/run_analytics_service.sh
```

Seed data and aggregate:
```
# in another shell
python3 scripts/seed_users.py
python3 scripts/seed_activities.py
python3 scripts/aggregate_insights.py
```

## Kubernetes
Apply databases, services, and apps:
```
kubectl apply -f k8s/mysql-deployment.yaml
kubectl apply -f k8s/mongo-deployment.yaml
kubectl apply -f k8s/postgres-deployment.yaml
kubectl apply -f k8s/user-deployment.yaml
kubectl apply -f k8s/activity-deployment.yaml
kubectl apply -f k8s/analytics-deployment.yaml
kubectl apply -f k8s/services.yaml
```

NodePorts (by default):
- user: 30080
- activity: 30081
- analytics: 30082

## Config
See `config/default.env` for all variables.

## Notes
- Aggregation script reads from user and activity services, then upserts counts into Postgres tables that analytics_service serves.
- For production, add proper secrets, migrations, and health/readiness probes.
