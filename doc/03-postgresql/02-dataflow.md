# 02. Dataflow - PostgreSQL

## Request Flow

```mermaid
sequenceDiagram
    participant Client
    participant Service
    participant Prisma
    participant PostgreSQL
    
    Client->>Service: Request với JSONB/Array data
    Service->>Prisma: Query với PostgreSQL features
    Prisma->>PostgreSQL: SQL với JSONB/Array operations
    PostgreSQL-->>Prisma: Result
    Prisma-->>Service: Typed result
    Service-->>Client: Response
```

## JSONB Query Flow

```mermaid
graph LR
    Service -->|Query JSONB| Prisma
    Prisma -->|PostgreSQL JSONB| PostgreSQL
    PostgreSQL -->|JSON Result| Prisma
    Prisma -->|Typed| Service
```

---

**Next:** [03. Concepts](03-concepts.md)
