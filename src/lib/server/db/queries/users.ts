import { query, withTransaction } from '$lib/server/db/client';
import type { User } from '$lib/types';

// ─── Lookups ──────────────────────────────────────────────────────────────────

export async function findUserByEmail(email: string) {
	const res = await query<User>(
		`SELECT id, full_name, email, role, status, created_at, updated_at
		 FROM users WHERE email = $1`,
		[email.toLowerCase().trim()]
	);
	return res.rows[0] ?? null;
}

export async function findUserById(id: string) {
	const res = await query<User>(
		`SELECT id, full_name, email, role, status, created_at, updated_at
		 FROM users WHERE id = $1`,
		[id]
	);
	return res.rows[0] ?? null;
}

export async function getUserCredential(userId: string) {
	const res = await query<{ password_hash: string }>(
		`SELECT password_hash FROM user_credentials WHERE user_id = $1`,
		[userId]
	);
	return res.rows[0] ?? null;
}

// ─── Create ───────────────────────────────────────────────────────────────────

export async function createUser(data: {
	full_name: string;
	email: string;
	password_hash: string;
	role?: 'admin' | 'user';
}): Promise<User> {
	return withTransaction(async (client) => {
		const userRes = await client.query<User>(
			`INSERT INTO users (full_name, email, role)
			 VALUES ($1, $2, $3)
			 RETURNING id, full_name, email, role, status, created_at, updated_at`,
			[data.full_name.trim(), data.email.toLowerCase().trim(), data.role ?? 'user']
		);
		const user = userRes.rows[0];

		await client.query(
			`INSERT INTO user_credentials (user_id, password_hash) VALUES ($1, $2)`,
			[user.id, data.password_hash]
		);

		return user;
	});
}

// ─── Update ───────────────────────────────────────────────────────────────────

export async function updateUser(
	id: string,
	data: Partial<Pick<User, 'full_name' | 'status'>>
): Promise<User | null> {
	const fields: string[] = [];
	const values: unknown[] = [];
	let idx = 1;

	if (data.full_name !== undefined) {
		fields.push(`full_name = $${idx++}`);
		values.push(data.full_name.trim());
	}
	if (data.status !== undefined) {
		fields.push(`status = $${idx++}`);
		values.push(data.status);
	}

	if (fields.length === 0) return findUserById(id);

	values.push(id);
	const res = await query<User>(
		`UPDATE users SET ${fields.join(', ')} WHERE id = $${idx}
		 RETURNING id, full_name, email, role, status, created_at, updated_at`,
		values
	);
	return res.rows[0] ?? null;
}

export async function updatePassword(userId: string, passwordHash: string): Promise<void> {
	await query(
		`UPDATE user_credentials
		 SET password_hash = $1, password_updated_at = NOW()
		 WHERE user_id = $2`,
		[passwordHash, userId]
	);
}
