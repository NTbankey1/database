use axum::{extract::{State, Query}, Json, http::StatusCode};
use std::sync::Arc;
use crate::AppState;
use crate::models::{SearchRequest, SearchResponse, Document};
use std::time::Instant;

pub async fn search_documents(
    State(state): State<Arc<AppState>>,
    Query(params): Query<SearchRequest>,
) -> Result<Json<SearchResponse>, StatusCode> {
    let start = Instant::now();

    // Use plainto_tsquery for simple search
    // Using the GIN index on search_vector
    let results = sqlx::query_as!(
        Document,
        r#"SELECT id, title, content
           FROM documents
           WHERE search_vector @@ plainto_tsquery('english', $1)
           ORDER BY ts_rank(search_vector, plainto_tsquery('english', $1)) DESC
           LIMIT 20"#,
        params.query
    )
    .fetch_all(&state.pool)
    .await
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    let duration = start.elapsed();

    Ok(Json(SearchResponse {
        results,
        execution_time_ms: duration.as_secs_f64() * 1000.0,
    }))
}

pub async fn seed_data(State(state): State<Arc<AppState>>) -> Result<String, StatusCode> {
    // Insert 1000 dummy documents
    for i in 0..1000 {
        sqlx::query!(
            "INSERT INTO documents (title, content) VALUES ($1, $2)",
            format!("Document Title {}", i),
            format!("This is the content for document number {}. It contains some keywords like rust, database, and optimization.", i)
        )
        .execute(&state.pool)
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    }
    Ok("Seeded 1000 documents".to_string())
}
