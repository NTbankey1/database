# 01. Architecture - Redis

## Overview

Redis là in-memory data structure store được sử dụng cho caching, session storage, pub/sub, và real-time features.

## Architecture

```mermaid
graph TB
    App[Application] --> Redis[Redis Server]
    Redis --> Memory[(In-Memory Store)]
    
    style Redis fill:#DC382D
```

## Use Cases

1. **Caching**: Cache database queries và API responses
2. **Session Storage**: Store user sessions
3. **Pub/Sub**: Real-time messaging
4. **Rate Limiting**: Limit API requests
5. **Leaderboards**: Real-time rankings

## Data Structures

- **Strings**: Simple key-value
- **Hashes**: Object-like structures
- **Lists**: Ordered collections
- **Sets**: Unordered unique collections
- **Sorted Sets**: Ordered unique collections với scores

---

**Next:** [02. Dataflow](02-dataflow.md)
