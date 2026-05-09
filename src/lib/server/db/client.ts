import pg from 'pg';

const { Pool } = pg;

// Singleton pool — reused across requests in the same process
const pool = new Pool({
	connectionString: process.env.DATABASE_URL,
	max: 20,
	idleTimeoutMillis: 30_000,
	connectionTimeoutMillis: 3_000
});

pool.on('error', (err) => {
	console.error('[DB] Unexpected pool error:', err.message);
});

/**
 * Execute a parameterised SQL query.
 * Always use $1, $2… placeholders — never string-interpolate user input.
 */
export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(
	text: string,
	params?: unknown[]
): Promise<pg.QueryResult<T>> {
	const start = Date.now();
	try {
		const res = await pool.query<T>(text, params);
		if (process.env.NODE_ENV !== 'production') {
			console.debug(`[DB] ${text.slice(0, 60).replace(/\s+/g, ' ')} — ${Date.now() - start}ms`);
		}
		return res;
	} catch (err) {
		console.error('[DB] Query error:', text.slice(0, 100), err);
		throw err;
	}
}

/**
 * Run multiple queries inside a single transaction.
 */
export async function withTransaction<T>(
	callback: (client: pg.PoolClient) => Promise<T>
): Promise<T> {
	const client = await pool.connect();
	try {
		await client.query('BEGIN');
		const result = await callback(client);
		await client.query('COMMIT');
		return result;
	} catch (err) {
		await client.query('ROLLBACK');
		throw err;
	} finally {
		client.release();
	}
}

export default { query, withTransaction };
