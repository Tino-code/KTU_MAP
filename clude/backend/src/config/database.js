const { Pool } = require('pg');

// Debug: Log environment variables
console.log('Database connection config:');
console.log('DB_HOST:', process.env.DB_HOST);
console.log('DB_PORT:', process.env.DB_PORT);
console.log('DB_NAME:', process.env.DB_NAME);
console.log('DB_USER:', process.env.DB_USER);
console.log('DB_PASSWORD:', process.env.DB_PASSWORD ? '***' : 'undefined');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'ktu_campus',
  user: process.env.DB_USER || 'ktu_user',
  password: process.env.DB_PASSWORD || 'ktu_password',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Test database connection
async function testConnection() {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    console.log('Database connection test successful:', result.rows[0]);
    client.release();
    return true;
  } catch (error) {
    console.error('Database connection test failed:', error);
    return false;
  }
}

// Initialize PostGIS extension
async function initializePostGIS() {
  try {
    const client = await pool.connect();
    await client.query('CREATE EXTENSION IF NOT EXISTS postgis;');
    
    // Try to initialize pgRouting, but don't fail if it's not available
    try {
      await client.query('CREATE EXTENSION IF NOT EXISTS pgrouting;');
      console.log('PostGIS and pgRouting extensions initialized');
    } catch (pgroutingError) {
      console.log('PostGIS initialized, pgRouting not available (optional)');
    }
    
    client.release();
  } catch (error) {
    console.error('Failed to initialize PostGIS:', error);
    throw error;
  }
}

// Database connection management
const db = {
  async connect() {
    await testConnection();
    await initializePostGIS();
  },

  async disconnect() {
    await pool.end();
    console.log('Database connection pool closed');
  },

  async query(text, params) {
    const start = Date.now();
    try {
      const result = await pool.query(text, params);
      const duration = Date.now() - start;
      console.log('Executed query', { text, duration, rows: result.rowCount });
      return result;
    } catch (error) {
      console.error('Database query error:', error);
      throw error;
    }
  },

  async getClient() {
    return await pool.connect();
  },

  // Transaction helper
  async transaction(callback) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await callback(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
};

module.exports = db;


