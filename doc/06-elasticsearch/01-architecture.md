# 01. Architecture - Elasticsearch

## Overview

Elasticsearch là distributed search engine với inverted index architecture, hỗ trợ full-text search, aggregations, và real-time analytics.

## Architecture

```mermaid
graph TB
    App[Application] --> ES[Elasticsearch]
    ES --> Index[Inverted Index]
    Index --> Documents[(Documents)]
    
    style ES fill:#005571
```

## Key Concepts

- **Index**: Collection of documents
- **Document**: JSON object stored in index
- **Inverted Index**: Data structure for fast text search
- **Analyzer**: Text processing pipeline
- **Query DSL**: Query language for Elasticsearch

---

**Next:** [02. Dataflow](02-dataflow.md)
