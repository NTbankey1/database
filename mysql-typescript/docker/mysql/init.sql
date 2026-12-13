-- MySQL initialization script
-- This script runs when MySQL container starts for the first time

-- Set timezone
SET time_zone = '+00:00';

-- Create database if not exists (already created by MYSQL_DATABASE env var)
-- CREATE DATABASE IF NOT EXISTS mysql_learning_db;

-- Use the database
USE mysql_learning_db;

-- Set SQL mode (optional, for strict mode)
SET sql_mode = 'STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

