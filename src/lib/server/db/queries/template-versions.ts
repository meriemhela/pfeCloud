import { query, withTransaction } from '$lib/server/db/client';
import type { Template, TemplateVersion } from '$lib/types';

export async function findTemplateVersionsByTemplateId(
	templateId: string
): Promise<TemplateVersion[]> {
	const res = await query<TemplateVersion>(
		`SELECT * FROM template_versions
		 WHERE template_id = $1
		 ORDER BY version_number DESC`,
		[templateId]
	);
	return res.rows;
}

export async function restoreTemplateVersion(
	templateId: string,
	userId: string,
	versionNumber: number
): Promise<Template | null> {
	return withTransaction(async (client) => {
		const versionRes = await client.query<TemplateVersion>(
			`SELECT * FROM template_versions
			 WHERE template_id = $1 AND version_number = $2`,
			[templateId, versionNumber]
		);
		const version = versionRes.rows[0];
		if (!version) return null;

		const updateRes = await client.query<Template>(
			`UPDATE templates
			 SET content_json = $1
			 WHERE id = $2 AND user_id = $3 AND deleted_at IS NULL
			 RETURNING *`,
			[JSON.stringify(version.content_json), templateId, userId]
		);
		return updateRes.rows[0] ?? null;
	});
}
