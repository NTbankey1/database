import * as dotenv from 'dotenv';
import neo4j, { Driver, Session } from 'neo4j-driver';

dotenv.config();

let driver: Driver;

export const initNeo4j = (): Driver => {
  const uri = process.env.NEO4J_URI || 'bolt://localhost:7687';
  const user = process.env.NEO4J_USER || 'neo4j';
  const password = process.env.NEO4J_PASSWORD || 'password';

  driver = neo4j.driver(uri, neo4j.auth.basic(user, password));

  return driver;
};

export const getDriver = (): Driver => {
  if (!driver) {
    throw new Error('Neo4j driver not initialized. Call initNeo4j() first.');
  }
  return driver;
};

export const getSession = (): Session => {
  return getDriver().session();
};

export const closeDriver = async (): Promise<void> => {
  if (driver) {
    await driver.close();
  }
};

export const checkConnection = async (): Promise<boolean> => {
  const session = getSession();
  try {
    await session.run('RETURN 1');
    console.log('✅ Neo4j connection successful');
    return true;
  } catch (error) {
    console.error('❌ Neo4j connection failed:', error);
    return false;
  } finally {
    await session.close();
  }
};

export const createConstraints = async (): Promise<void> => {
  const session = getSession();
  try {
    // Create unique constraints
    await session.run(`
      CREATE CONSTRAINT user_id_unique IF NOT EXISTS
      FOR (u:User) REQUIRE u.id IS UNIQUE
    `);

    await session.run(`
      CREATE CONSTRAINT post_id_unique IF NOT EXISTS
      FOR (p:Post) REQUIRE p.id IS UNIQUE
    `);

    console.log('✅ Constraints created successfully');
  } catch (error) {
    console.error('Error creating constraints:', error);
  } finally {
    await session.close();
  }
};
