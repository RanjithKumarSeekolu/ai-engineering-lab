import pg from "pg";
import "dotenv/config";

export const pool = new pg.Pool({ connectionString: process.env.DIRECT_URL });

export default pool;
