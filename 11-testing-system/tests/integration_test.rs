use sqlx::PgPool;
use testing_system::UserRepository;

// sqlx::test automatically creates a test database, runs migrations, 
// and rolls back changes (or drops DB) after the test.
#[sqlx::test(migrations = "./migrations")]
async fn test_create_user(pool: PgPool) -> sqlx::Result<()> {
    let repo = UserRepository::new(pool);

    let user = repo.create("testuser", "test@example.com").await?;

    assert_eq!(user.username, "testuser");
    assert_eq!(user.email, "test@example.com");

    Ok(())
}

#[sqlx::test(migrations = "./migrations")]
async fn test_find_user(pool: PgPool) -> sqlx::Result<()> {
    let repo = UserRepository::new(pool);

    repo.create("findme", "find@example.com").await?;
    
    let found = repo.find_by_email("find@example.com").await?;
    assert!(found.is_some());
    assert_eq!(found.unwrap().username, "findme");

    let not_found = repo.find_by_email("ghost@example.com").await?;
    assert!(not_found.is_none());

    Ok(())
}

#[sqlx::test(migrations = "./migrations")]
async fn test_duplicate_email(pool: PgPool) -> sqlx::Result<()> {
    let repo = UserRepository::new(pool);

    repo.create("user1", "duplicate@example.com").await?;
    
    // Should fail due to unique constraint
    let result = repo.create("user2", "duplicate@example.com").await;
    assert!(result.is_err());

    Ok(())
}
