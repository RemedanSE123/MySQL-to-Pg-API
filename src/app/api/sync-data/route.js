import { NextResponse } from 'next/server';

// Database configuration
const postgresConfig = {
  user: "postgres",
  host: "localhost",
  database: "moa_map_db",
  password: "admin",
  port: 5432,
};

// MySQL database configuration
const mysqlConfig = {
  host: "localhost",
  user: "root",
  password: "",
  database: "kobo_db",
  port: 3306,
};

let lastSyncTime = null;

export async function GET() {
  try {
    const result = await syncData();
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: 'Sync failed', details: error.message },
      { status: 500 }
    );
  }
}

export async function POST() {
  try {
    const result = await syncData();
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: 'Sync failed', details: error.message },
      { status: 500 }
    );
  }
}

async function syncData() {
  let mysqlConn = null;
  let postgresClient = null;

  try {
    // Dynamically import the MySQL module
    const mysql = await import('mysql2/promise');
    const { Pool } = await import('pg');

    const postgresPool = new Pool(postgresConfig);

    // Connect to databases
    mysqlConn = await mysql.createConnection(mysqlConfig);
    postgresClient = await postgresPool.connect();

    // Create sync_logs table if it doesn't exist
    await postgresClient.query(`
      CREATE TABLE IF NOT EXISTS sync_logs (
        id SERIAL PRIMARY KEY,
        message TEXT,
        regions_updated INTEGER,
        woreda_code VARCHAR(100),
        status VARCHAR(50),
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Build WHERE clause for new data - FIXED TIMESTAMP FORMAT
    let whereClause = '';
    let params = [];
    
    if (lastSyncTime) {
      // Convert to proper MySQL timestamp format
      const mysqlTimestamp = lastSyncTime.toISOString().slice(0, 19).replace('T', ' ');
      whereClause = `WHERE created_at > ?`;
      params = [mysqlTimestamp];
    }

    console.log('Querying MySQL for new data...');
    console.log('Last sync time:', lastSyncTime);
    console.log('Where clause:', whereClause);
    
    // Query new data from MySQL
    const [mysqlRows] = await mysqlConn.execute(`
      SELECT 
        woreda,
        total_land_area,
        land_covered_by_forest,
        land_used_for_grazing,
        average_farm_size,
        created_at
      FROM kobo_data 
      ${whereClause}
      ORDER BY created_at ASC
    `, params);

    console.log(`Found ${mysqlRows.length} new records in MySQL`);

    if (mysqlRows.length === 0) {
      // Log no data activity
      await postgresClient.query(`
        INSERT INTO sync_logs (message, regions_updated, status)
        VALUES ($1, $2, $3)
      `, ['No new data to sync', 0, 'info']);
      
      return { message: 'No new data to sync', synced: 0 };
    }

    let syncedCount = 0;
    let lastWoredaCode = '';

    // Sync each row
    for (const row of mysqlRows) {
      const {
        woreda,
        total_land_area,
        land_covered_by_forest,
        land_used_for_grazing,
        average_farm_size,
        created_at
      } = row;

      console.log(`Processing woreda: ${woreda}`);

      // Update PostgreSQL where adm3_pcode matches woreda
      const updateResult = await postgresClient.query(`
        UPDATE w_kobo 
        SET 
          total_land_area = $1,
          land_covered_by_forest = $2,
          land_used_for_grazing = $3,
          average_farm_size = $4
        WHERE adm3_pcode = $5
        RETURNING adm3_pcode
      `, [
        total_land_area,
        land_covered_by_forest,
        land_used_for_grazing,
        average_farm_size,
        woreda
      ]);

      if (updateResult.rowCount > 0) {
        syncedCount++;
        lastWoredaCode = woreda;
        console.log(`✅ Updated woreda: ${woreda}`);
      } else {
        console.log(`❌ No matching adm3_pcode found for woreda: ${woreda}`);
      }
    }

    // Update last sync time - FIXED: Store as Date object, convert when querying
    lastSyncTime = new Date(mysqlRows[mysqlRows.length - 1].created_at);

    // Log successful sync
    await postgresClient.query(`
      INSERT INTO sync_logs (message, regions_updated, woreda_code, status)
      VALUES ($1, $2, $3, $4)
    `, ['Sync completed successfully', syncedCount, lastWoredaCode, 'success']);

    const result = {
      message: 'Sync completed successfully',
      synced: syncedCount,
      totalProcessed: mysqlRows.length,
      lastSyncTime: lastSyncTime.toISOString()
    };

    console.log('Sync result:', result);
    return result;

  } catch (error) {
    console.error('Sync error:', error);
    
    // Log error if postgresClient is available
    if (postgresClient) {
      try {
        await postgresClient.query(`
          INSERT INTO sync_logs (message, regions_updated, status)
          VALUES ($1, $2, $3)
        `, [`Sync failed: ${error.message}`, 0, 'error']);
      } catch (logError) {
        console.error('Failed to log error:', logError);
      }
    }
    
    throw error;
  } finally {
    // Close connections
    try {
      if (mysqlConn) await mysqlConn.end();
      if (postgresClient) postgresClient.release();
    } catch (closeError) {
      console.error('Error closing connections:', closeError);
    }
  }
}