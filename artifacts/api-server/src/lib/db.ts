import mysql from "mysql2/promise";

let pool: mysql.Pool | null = null;

export function getPool(): mysql.Pool {
  if (!pool) {
    const url = process.env["MYSQL_URL"];
    if (!url) throw new Error("MYSQL_URL environment variable is not set");
    pool = mysql.createPool(url);
  }
  return pool;
}

export async function initDb(): Promise<void> {
  const db = getPool();

  await db.execute(`
    CREATE TABLE IF NOT EXISTS medicines (
      id            VARCHAR(36)  PRIMARY KEY,
      schema_version INT         NOT NULL DEFAULT 1,
      name          VARCHAR(255) NOT NULL,
      schedule      VARCHAR(255),
      timing        JSON         NOT NULL,
      days          INT          DEFAULT 30,
      days_left     INT          DEFAULT 30,
      instruction   TEXT,
      category      VARCHAR(50)  DEFAULT 'tablet',
      bought        TINYINT(1)   DEFAULT 0,
      created_at    VARCHAR(30)  NOT NULL,
      notification_ids JSON
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS dose_logs (
      id           INT AUTO_INCREMENT PRIMARY KEY,
      medicine_id  VARCHAR(36)  NOT NULL,
      date         DATE         NOT NULL,
      timing       VARCHAR(50)  NOT NULL,
      taken        TINYINT(1)   DEFAULT 0,
      UNIQUE KEY unique_dose (medicine_id, date, timing)
    )
  `);
}
