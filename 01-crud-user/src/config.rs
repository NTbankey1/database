//! Configuration management module
//! 
//! Trách nhiệm:
//! - Load environment variables từ .env file
//! - Parse và validate configuration
//! - Provide typed access to config values
//! 
//! Best practices:
//! - Fail fast: Return error nếu required config missing
//! - Type safety: Parse values thành proper types (u16, String, etc.)
//! - Defaults: Provide sensible defaults cho optional configs

use dotenvy::dotenv;
use std::env;

/// Application configuration
/// 
/// Struct này hold tất cả config values cần cho application.
/// Immutable sau khi load - config không thay đổi runtime.
#[derive(Debug, Clone)]
pub struct Config {
    /// PostgreSQL database connection URL
    /// Format: postgres://user:password@host:port/database
    pub database_url: String,
    
    /// Server listening host (e.g., "0.0.0.0" for all interfaces)
    pub server_host: String,
    
    /// Server listening port
    pub server_port: u16,
    
    /// Logging level (trace, debug, info, warn, error)
    pub log_level: String,
}

impl Config {
    /// Load configuration from environment variables
    /// 
    /// Flow:
    /// 1. Load .env file (nếu có) - development convenience
    /// 2. Read environment variables
    /// 3. Parse values (String -> proper types)
    /// 4. Validate (return error nếu required missing)
    /// 
    /// # Errors
    /// Returns error nếu:
    /// - Required environment variable missing
    /// - Value parsing fails (e.g., port not a number)
    pub fn from_env() -> Result<Self, String> {
        // Load .env file (ignore error nếu không tồn tại - production dùng real env vars)
        dotenv().ok();
        
        Ok(Self {
            // Required: DATABASE_URL
            database_url: env::var("DATABASE_URL")
                .map_err(|_| "DATABASE_URL environment variable must be set".to_string())?,
            
            // Optional: SERVER_HOST (default: localhost)
            server_host: env::var("SERVER_HOST")
                .unwrap_or_else(|_| "127.0.0.1".to_string()),
            
            // Optional: SERVER_PORT (default: 3000)
            // Parse String -> u16, return error nếu invalid
            server_port: env::var("SERVER_PORT")
                .unwrap_or_else(|_| "3000".to_string())
                .parse::<u16>()
                .map_err(|_| "SERVER_PORT must be a valid port number (0-65535)".to_string())?,
            
            // Optional: RUST_LOG (default: info)
            log_level: env::var("RUST_LOG")
                .unwrap_or_else(|_| "info".to_string()),
        })
    }
    
    /// Get server bind address
    /// Combines host + port thành address string for binding
    pub fn server_address(&self) -> String {
        format!("{}:{}", self.server_host, self.server_port)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::env;
    
    #[test]
    fn test_server_address() {
        let config = Config {
            database_url: "postgres://localhost/test".to_string(),
            server_host: "0.0.0.0".to_string(),
            server_port: 8080,
            log_level: "debug".to_string(),
        };
        
        assert_eq!(config.server_address(), "0.0.0.0:8080");
    }
    
    #[test]
    fn test_config_from_env_with_defaults() {
        // Set required env var
        env::set_var("DATABASE_URL", "postgres://test");
        
        let config = Config::from_env().unwrap();
        
        // Check defaults applied
        assert_eq!(config.server_host, "127.0.0.1");
        assert_eq!(config.server_port, 3000);
        
        // Cleanup
        env::remove_var("DATABASE_URL");
    }
}
