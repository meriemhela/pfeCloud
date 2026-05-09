import { query, withTransaction } from '$lib/server/db/client';
import type { Stack, StackVersion } from '$lib/types';

export async function findStackVersionsByStackId(stackId: string): Promise<StackVersion[]> {
	const res = await query<StackVersion>(
		`SELECT * FROM stack_versions
		 WHERE stack_id = $1
		 ORDER BY version_number DESC`,
		[stackId]
	);
	return res.rows;
}

export async function restoreStackVersion(
	stackId: string,
	userId: string,
	versionNumber: number
): Promise<Stack | null> {
	return withTransaction(async (client) => {
		const versionRes = await client.query<StackVersion>(
			`SELECT * FROM stack_versions
			 WHERE stack_id = $1 AND version_number = $2`,
			[stackId, versionNumber]
		);
		const version = versionRes.rows[0];
		if (!version) return null;

		const updateRes = await client.query<Stack>(
			`UPDATE stacks
			 SET configuration_json = $1
			 WHERE id = $2 AND user_id = $3
			 RETURNING *`,
			[JSON.stringify(version.configuration_json), stackId, userId]
		);
		return updateRes.rows[0] ?? null;
	});
}
