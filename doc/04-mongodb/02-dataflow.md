# 02. Dataflow - MongoDB

## Document Creation Flow

```mermaid
sequenceDiagram
    participant Service
    participant Mongoose
    participant MongoDB
    
    Service->>Mongoose: User.create(data)
    Mongoose->>Mongoose: Validate schema
    Mongoose->>MongoDB: insertOne(document)
    MongoDB-->>Mongoose: Success + _id
    Mongoose-->>Service: User document
```

## Aggregation Pipeline Flow

```mermaid
graph LR
    Service -->|Aggregate| Mongoose
    Mongoose -->|Pipeline| MongoDB
    MongoDB -->|Results| Mongoose
    Mongoose -->|Processed| Service
```

## Populate Flow (JOIN equivalent)

```mermaid
sequenceDiagram
    participant Service
    participant Mongoose
    participant MongoDB
    
    Service->>Mongoose: Post.find().populate('author')
    Mongoose->>MongoDB: Query 1: Find posts
    MongoDB-->>Mongoose: Posts with authorIds
    Mongoose->>MongoDB: Query 2: Find authors by IDs
    MongoDB-->>Mongoose: Authors
    Mongoose->>Mongoose: Combine posts + authors
    Mongoose-->>Service: Posts with populated authors
```

---

**Next:** [03. Concepts](03-concepts.md)
