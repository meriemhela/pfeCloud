import { query } from '$lib/server/db/client';
import type { Deployment, DeploymentStatus } from '$lib/types';

export async function insertDeployment(data: {
	stackId: string;
	userId: string;
}): Promise<Deployment> {
	const res = await query<Deployment>(
		`INSERT INTO deployments (stack_id, user_id) VALUES ($1, $2) RETURNING *`,
		[data.stackId, data.userId]
	);
	return res.rows[0];
}

export async function updateDeploymentStatus(
	id: string,
	status: DeploymentStatus,
	errorMessage?: string
): Promise<Deployment | null> {
	const res = await query<Deployment>(
		`UPDATE deployments
		 SET status = $2, error_message = COALESCE($3, error_message)
		 WHERE id = $1
		 RETURNING *`,
		[id, status, errorMessage ?? null]
	);
	return res.rows[0] ?? null;
}

export async function updateDeploymentDurations(
	id: string,
	data: { preDeployDurationMs?: number; postDeployDurationMs?: number }
): Promise<Deployment | null> {
	const fields: string[] = [];
	const params: unknown[] = [id];
	let idx = 2;

	if (data.preDeployDurationMs !== undefined) {
		fields.push(`pre_deploy_duration_ms = $${idx++}`);
		params.push(data.preDeployDurationMs);
	}
	if (data.postDeployDurationMs !== undefined) {
		fields.push(`post_deploy_duration_ms = $${idx++}`);
		params.push(data.postDeployDurationMs);
	}

	if (fields.length === 0) return null;

	const res = await query<Deployment>(
		`UPDATE deployments SET ${fields.join(', ')} WHERE id = $1 RETURNING *`,
		params
	);
	return res.rows[0] ?? null;
}

export async function findDeploymentsByStackId(stackId: string): Promise<Deployment[]> {
	const res = await query<Deployment>(
		`SELECT * FROM deployments WHERE stack_id = $1 ORDER BY created_at DESC`,
		[stackId]
	);
	return res.rows;
}

export async function findDeploymentsByUserId(userId: string): Promise<Deployment[]> {
	const res = await query<Deployment>(
		`SELECT * FROM deployments WHERE user_id = $1 ORDER BY created_at DESC`,
		[userId]
	);
	return res.rows;
}

export async function findDeploymentById(id: string): Promise<Deployment | null> {
	const res = await query<Deployment>(`SELECT * FROM deployments WHERE id = $1`, [id]);
	return res.rows[0] ?? null;
}
