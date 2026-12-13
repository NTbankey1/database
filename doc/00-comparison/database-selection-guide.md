# Database Selection Guide

## 📋 Overview

Tài liệu này giúp bạn chọn database phù hợp cho từng use case.

## 🎯 Decision Tree

### When to Use Each Database

#### MySQL/PostgreSQL (SQL)
- ✅ Relational data với ACID transactions
- ✅ Complex queries với JOINs
- ✅ Data integrity quan trọng
- ✅ Structured data với fixed schema

#### MongoDB (NoSQL)
- ✅ Flexible schema
- ✅ Document-based data
- ✅ Horizontal scaling
- ✅ Rapid development

#### Redis
- ✅ Caching
- ✅ Session store
- ✅ Real-time features
- ✅ Pub/Sub messaging

#### Elasticsearch
- ✅ Full-text search
- ✅ Log analysis
- ✅ Analytics
- ✅ Complex aggregations

#### Neo4j
- ✅ Graph relationships
- ✅ Recommendations
- ✅ Social networks
- ✅ Network analysis

#### InfluxDB
- ✅ Time-series data
- ✅ IoT data
- ✅ Monitoring metrics
- ✅ Real-time analytics

#### Vector DB
- ✅ Semantic search
- ✅ AI/ML applications
- ✅ RAG (Retrieval-Augmented Generation)
- ✅ Similarity search

## 📊 Comparison Matrix

| Database      | Type        | Use Case        | Strengths                           |
| ------------- | ----------- | --------------- | ----------------------------------- |
| MySQL         | SQL         | General purpose | ACID, Mature, Widely used           |
| PostgreSQL    | SQL         | Advanced SQL    | JSONB, Full-text search, Extensions |
| MongoDB       | NoSQL       | Document store  | Flexible schema, Horizontal scaling |
| Redis         | In-memory   | Caching         | Fast, Data structures               |
| Elasticsearch | Search      | Search engine   | Full-text search, Analytics         |
| Neo4j         | Graph       | Graph data      | Relationships, Traversals           |
| InfluxDB      | Time-series | Time-series     | Optimized for time data             |
| Vector DB     | Vector      | AI/ML           | Similarity search, Embeddings       |

## 🔗 Related Documents

- [ORM/ODM Comparison](orm-odm-comparison.md)
- [Architecture Patterns](architecture-patterns.md)










