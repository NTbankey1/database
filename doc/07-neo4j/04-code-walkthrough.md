# 04. Code Walkthrough - Neo4j Project

## 📋 Overview

Phân tích code của Neo4j project với TypeScript.

## 📁 Key Files

### graphService.ts

```typescript
export class GraphService {
    async createUser(user: User): Promise<User> {
        const session = getSession();
        try {
            const result = await session.run(
                `CREATE (u:User {
                    id: $id,
                    name: $name,
                    email: $email
                })
                RETURN u`,
                { id: user.id, name: user.name, email: user.email }
            );
            return result.records[0].get('u').properties as User;
        } finally {
            await session.close();
        }
    }
    
    async followUser(followerId: string, followingId: string): Promise<void> {
        await session.run(
            `MATCH (follower:User {id: $followerId})
             MATCH (following:User {id: $followingId})
             CREATE (follower)-[:FOLLOWS]->(following)`,
            { followerId, followingId }
        );
    }
}
```

**Neo4j Features**:
- Cypher queries
- Graph relationships
- Traversals

## 🔗 Related Documents

- [01. Architecture](01-architecture.md) - Architecture
- [03. Concepts](03-concepts.md) - Neo4j concepts










