import { query } from '$lib/server/db/client';
import type { Stack } from '$lib/types';

export async function getStacksByUser(
	userId: string,
	opts: { search?: string; status?: string } = {}
): Promise<Stack[]> {
	const conditions = [`user_id = $1`];
	const params: unknown[] = [userId];
	let idx = 2;

	if (opts.status) {
		conditions.push(`status = $${idx++}`);
		params.push(opts.status);
	}

	if (opts.search) {
		conditions.push(`name ILIKE $${idx}`);
		params.push(`%${opts.search}%`);
		idx++;
	}

	const res = await query<Stack>(
		`SELECT * FROM stacks WHERE ${conditions.join(' AND ')} ORDER BY created_at DESC`,
		params
	);
	return res.rows;
}

export async function getStackById(id: string, userId?: string): Promise<Stack | null> {
	const params: unknown[] = [id];
	const ownerClause = userId ? `AND user_id = $2` : '';
	if (userId) params.push(userId);

	const res = await query<Stack>(
		`SELECT * FROM stacks WHERE id = $1 ${ownerClause}`,
		params
	);
	return res.rows[0] ?? null;
}

export async function createStack(data: {
	userId: string;
	name: string;
	description?: string;
	configurationJson?: object;
}): Promise<Stack> {
	const res = await query<Stack>(
		`INSERT INTO stacks (user_id, name, description, configuration_json)
		 VALUES ($1, $2, $3, $4)
		 RETURNING *`,
		[
			data.userId,
			data.name.trim(),
			data.description ?? null,
			JSON.stringify(data.configurationJson ?? {})
		]
	);
	return res.rows[0];
}

export async function updateStack(
	id: string,
	userId: string,
	data: {
		name?: string;
		description?: string;
		status?: Stack['status'];
		configurationJson?: object;
	}
): Promise<Stack | null> {
	const fields: string[] = [];
	const params: unknown[] = [];
	let idx = 1;

	if (data.name !== undefined)              { fields.push(`name = $${idx++}`);               params.push(data.name.trim()); }
	if (data.description !== undefined)       { fields.push(`description = $${idx++}`);        params.push(data.description); }
	if (data.status !== undefined)            { fields.push(`status = $${idx++}`);             params.push(data.status); }
	if (data.configurationJson !== undefined) { fields.push(`configuration_json = $${idx++}`); params.push(JSON.stringify(data.configurationJson)); }

	if (fields.length === 0) return getStackById(id, userId);

	params.push(id, userId);
	const res = await query<Stack>(
		`UPDATE stacks SET ${fields.join(', ')}
		 WHERE id = $${idx} AND user_id = $${idx + 1}
		 RETURNING *`,
		params
	);
	return res.rows[0] ?? null;
}

export async function deleteStack(id: string, userId: string): Promise<boolean> {
	const res = await query(
		`DELETE FROM stacks WHERE id = $1 AND user_id = $2`,
		[id, userId]
	);
	return (res.rowCount ?? 0) > 0;
}
