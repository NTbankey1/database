# 🔗 Neo4j Graph Database Learning Project

Dự án học tập Neo4j Graph Database với TypeScript, Express và Docker.

## 🎯 Mục Đích

Học các tính năng của Neo4j Graph Database:
- Graph modeling (nodes và relationships)
- Cypher query language
- Graph traversal algorithms
- Friend recommendations
- Content recommendations
- Shortest path queries
- Social network analysis

## 🚀 Cài Đặt

### Prerequisites
- Node.js 18+
- Docker và Docker Compose

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Copy environment file
cp .env.example .env

# 3. Start Neo4j
docker-compose up -d

# 4. Wait for Neo4j to be ready (khoảng 30s)
# Neo4j Browser: http://localhost:7474
# Default credentials: neo4j/password

# 5. Start development server
npm run dev
```

Server sẽ chạy tại `http://localhost:3001`

## 📊 Graph Model

```
(User)-[:FOLLOWS]->(User)
(User)-[:AUTHORED]->(Post)
(User)-[:LIKES]->(Post)
```

### Nodes
- **User**: id, name, email, bio, createdAt
- **Post**: id, title, content, createdAt

### Relationships
- **FOLLOWS**: User follows another User
- **AUTHORED**: User authored a Post
- **LIKES**: User likes a Post

## 🔗 API Endpoints

### Users

**Create User**
```bash
POST /api/users
Content-Type: application/json

{
  "id": "user1",
  "name": "Alice Smith",
  "email": "alice@example.com",
  "bio": "Software engineer"
}
```

**Get User**
```bash
GET /api/users/:id
```

**Get User Network**
```bash
GET /api/users/:userId/network
```

**Delete User**
```bash
DELETE /api/users/:id
```

### Posts

**Create Post**
```bash
POST /api/posts
Content-Type: application/json

{
  "id": "post1",
  "title": "Introduction to Neo4j",
  "content": "Neo4j is a graph database...",
  "authorId": "user1"
}
```

**Get Posts**
```bash
GET /api/posts?limit=10
```

### Relationships

**Follow User**
```bash
POST /api/follow
Content-Type: application/json

{
  "followerId": "user1",
  "followingId": "user2"
}
```

**Like Post**
```bash
POST /api/like
Content-Type: application/json

{
  "userId": "user1",
  "postId": "post1"
}
```

### Recommendations

**Friend Recommendations**
```bash
# Get friend recommendations based on mutual friends
GET /api/recommendations/friends/:userId?limit=5
```

**Content Recommendations**
```bash
# Get content recommendations based on what friends like
GET /api/recommendations/content/:userId?limit=5
```

### Graph Operations

**Find Shortest Path**
```bash
GET /api/path?userId1=user1&userId2=user5
```

## 🧪 Example Workflow

```bash
# 1. Create users
curl -X POST http://localhost:3001/api/users \
  -H "Content-Type: application/json" \
  -d '{"id":"alice","name":"Alice Smith","email":"alice@example.com"}'

curl -X POST http://localhost:3001/api/users \
  -H "Content-Type: application/json" \
  -d '{"id":"bob","name":"Bob Johnson","email":"bob@example.com"}'

curl -X POST http://localhost:3001/api/users \
  -H "Content-Type: application/json" \
  -d '{"id":"charlie","name":"Charlie Brown","email":"charlie@example.com"}'

# 2. Create follow relationships
curl -X POST http://localhost:3001/api/follow \
  -H "Content-Type: application/json" \
  -d '{"followerId":"alice","followingId":"bob"}'

curl -X POST http://localhost:3001/api/follow \
  -H "Content-Type: application/json" \
  -d '{"followerId":"bob","followingId":"charlie"}'

# 3. Create posts
curl -X POST http://localhost:3001/api/posts \
  -H "Content-Type: application/json" \
  -d '{"id":"post1","title":"Hello Neo4j","content":"Graph databases are amazing!","authorId":"bob"}'

# 4. Like posts
curl -X POST http://localhost:3001/api/like \
  -H "Content-Type: application/json" \
  -d '{"userId":"alice","postId":"post1"}'

# 5. Get friend recommendations
curl "http://localhost:3001/api/recommendations/friends/alice?limit=5"

# 6. Get content recommendations
curl "http://localhost:3001/api/recommendations/content/alice?limit=5"

# 7. Find shortest path
curl "http://localhost:3001/api/path?userId1=alice&userId2=charlie"

# 8. Get user network
curl "http://localhost:3001/api/users/alice/network"
```

## 🗄️ Neo4j Browser

Access Neo4j Browser at `http://localhost:7474`

Login with:
- Username: `neo4j`
- Password: `password`

### Useful Cypher Queries

```cypher
// View all nodes and relationships
MATCH (n) RETURN n LIMIT 25

// View all users
MATCH (u:User) RETURN u

// View follow graph
MATCH (u1:User)-[:FOLLOWS]->(u2:User)
RETURN u1, u2

// View posts with authors
MATCH (author:User)-[:AUTHORED]->(post:Post)
RETURN author, post

// Find mutual friends
MATCH (u1:User {id: 'alice'})-[:FOLLOWS]->(mutual:User)<-[:FOLLOWS]-(u2:User)
WHERE u1 <> u2
RETURN u1, mutual, u2

// Delete all data (careful!)
MATCH (n) DETACH DELETE n
```

## 📖 Concepts Học Được

✅ **Graph Data Modeling** - Nodes và Relationships  
✅ **Cypher Query Language** - Neo4j's query language  
✅ **Graph Traversal** - Navigate relationships  
✅ **Pattern Matching** - MATCH patterns  
✅ **Aggregations** - COUNT, COLLECT  
✅ **Recommendations** - Collaborative filtering  
✅ **Shortest Path** - Graph algorithms  
✅ **Social Network Analysis** - Network metrics  
✅ **Constraints** - Unique constraints  
✅ **Indexes** - Performance optimization  

## 🛠️ Tech Stack

- **Language**: TypeScript
- **Framework**: Express.js
- **Database**: Neo4j 5.15 Community  
- **Driver**: neo4j-driver
- **Container**: Docker Compose

## 📚 Tài Liệu

- [Neo4j Documentation](https://neo4j.com/docs/)
- [Cypher Query Language](https://neo4j.com/docs/cypher-manual/current/)
- [Neo4j JavaScript Driver](https://neo4j.com/docs/javascript-manual/current/)

## 🧹 Cleanup

```bash
# Stop and remove containers
docker-compose down

# Remove volumes (delete data)
docker-compose down -v
```

---

*Tags: #neo4j #graph-database #cypher #typescript #express #social-network*
