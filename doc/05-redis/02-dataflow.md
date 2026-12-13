# 02. Dataflow - Redis

## Cache Hit Flow

```mermaid
sequenceDiagram
    participant App
    participant Redis
    participant DB as Database
    
    App->>Redis: GET cache_key
    Redis-->>App: Cache Hit (data)
    Note over App: Use cached data
```

## Cache Miss Flow

```mermaid
sequenceDiagram
    participant App
    participant Redis
    participant DB as Database
    
    App->>Redis: GET cache_key
    Redis-->>App: Cache Miss (null)
    App->>DB: Query database
    DB-->>App: Data
    App->>Redis: SET cache_key data TTL
    App->>App: Return data
```

## Pub/Sub Flow

```mermaid
sequenceDiagram
    participant Publisher
    participant Redis
    participant Subscriber1
    participant Subscriber2
    
    Publisher->>Redis: PUBLISH channel message
    Redis->>Subscriber1: Message
    Redis->>Subscriber2: Message
```

---

**Next:** [03. Concepts](03-concepts.md)
