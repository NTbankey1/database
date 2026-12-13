use clap::{Parser, Subcommand};
use dotenvy::dotenv;
use sqlx::postgres::PgPoolOptions;
use std::env;

#[derive(Parser)]
#[command(author, version, about, long_about = None)]
struct Cli {
    #[command(subcommand)]
    command: Commands,
}

#[derive(Subcommand)]
enum Commands {
    /// Run all pending migrations
    Run,
    /// Revert the last migration
    Revert,
    /// Check migration status
    Status,
}

#[tokio::main]
async fn main() {
    dotenv().ok();
    tracing_subscriber::fmt::init();

    let database_url = env::var("DATABASE_URL").expect("DATABASE_URL must be set");
    let pool = PgPoolOptions::new()
        .connect(&database_url)
        .await
        .expect("Failed to connect to database");

    let cli = Cli::parse();

    match cli.command {
        Commands::Run => {
            tracing::info!("Running migrations...");
            match sqlx::migrate!("./migrations").run(&pool).await {
                Ok(_) => tracing::info!("Migrations applied successfully!"),
                Err(e) => tracing::error!("Migration failed: {}", e),
            }
        }
        Commands::Revert => {
            tracing::warn!("Revert not fully implemented in this demo (requires down files)");
            // sqlx::migrate! doesn't support revert easily without specific setup
        }
        Commands::Status => {
            tracing::info!("Checking migration status...");
            // In a real app, query _sqlx_migrations table
            let rows = sqlx::query!("SELECT version, description, installed_on, success FROM _sqlx_migrations ORDER BY version DESC")
                .fetch_all(&pool)
                .await
                .unwrap_or_default();
            
            for row in rows {
                tracing::info!("Version: {}, Description: {}, Installed: {}", row.version, row.description, row.installed_on);
            }
        }
    }
}
