import { query } from '$lib/server/db/client';
import type { Template } from '$lib/types';
import type { VpcTemplateSummary } from '$lib/utils/vpc-template.js';
import type { SecurityGroupTemplateSummary } from '$lib/utils/security-group-template.js';
import type { VSwitchTemplateSummary } from '$lib/utils/vswitch-template.js';
import { FIXED_REGION_ID } from '$lib/utils/cloud-region.js';

// ─── List ─────────────────────────────────────────────────────────────────────

export async function getTemplatesByUser(
	userId: string,
	opts: { search?: string; categorySlug?: string } = {}
): Promise<(Template & { category_name: string; category_slug: string })[]> {
	const conditions = [`t.user_id = $1`, `t.deleted_at IS NULL`];
	const params: unknown[] = [userId];
	let idx = 2;

	if (opts.categorySlug) {
		conditions.push(`tc.slug = $${idx++}`);
		params.push(opts.categorySlug);
	}

	if (opts.search) {
		conditions.push(
			`(t.name ILIKE $${idx} OR t.id::text ILIKE $${idx})`
		);
		params.push(`%${opts.search}%`);
		idx++;
	}

	const res = await query<Template & { category_name: string; category_slug: string }>(
		`SELECT
			t.id, t.user_id, t.category_id, t.name, t.description,
			t.template_format, t.content_json, t.preview_text,
			t.is_public, t.version_number, t.created_at, t.updated_at,
			tc.name AS category_name, tc.slug AS category_slug
		 FROM templates t
		 JOIN template_categories tc ON tc.id = t.category_id
		 WHERE ${conditions.join(' AND ')}
		 ORDER BY t.created_at DESC`,
		params
	);
	return res.rows;
}

export async function getTemplatesByCategorySlug(
	categorySlug: string
): Promise<(Template & { category_name: string })[]> {
	const res = await query<Template & { category_name: string }>(
		`SELECT
			t.id, t.user_id, t.category_id, t.name, t.description,
			t.template_format, t.preview_text, t.is_public, t.version_number, t.created_at,
			tc.name AS category_name
		 FROM templates t
		 JOIN template_categories tc ON tc.id = t.category_id
		 WHERE tc.slug = $1
		   AND t.is_public = TRUE
		   AND t.deleted_at IS NULL
		 ORDER BY t.name ASC`,
		[categorySlug]
	);
	return res.rows;
}

// ─── Single ───────────────────────────────────────────────────────────────────

export async function getTemplateById(
	id: string,
	userId?: string
): Promise<(Template & { category_name: string; category_slug: string }) | null> {
	const params: unknown[] = [id];
	let ownerClause = '';

	if (userId) {
		ownerClause = `AND (t.user_id = $2 OR t.is_public = TRUE)`;
		params.push(userId);
	}

	const res = await query<Template & { category_name: string; category_slug: string }>(
		`SELECT
			t.id, t.user_id, t.category_id, t.name, t.description,
			t.template_format, t.content_json, t.preview_text,
			t.is_public, t.version_number, t.created_at, t.updated_at,
			tc.name AS category_name, tc.slug AS category_slug
		 FROM templates t
		 JOIN template_categories tc ON tc.id = t.category_id
		 WHERE t.id = $1 ${ownerClause} AND t.deleted_at IS NULL`,
		params
	);
	return res.rows[0] ?? null;
}

// ─── Create ───────────────────────────────────────────────────────────────────

export async function createTemplate(data: {
	userId: string;
	categoryId: string;
	name: string;
	description?: string;
	templateFormat?: string;
	contentJson: object;
	previewText?: string;
	isPublic?: boolean;
}): Promise<Template> {
	const res = await query<Template>(
		`INSERT INTO templates
			(user_id, category_id, name, description, template_format,
			 content_json, preview_text, is_public)
		 VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		 RETURNING *`,
		[
			data.userId,
			data.categoryId,
			data.name.trim(),
			data.description ?? null,
			data.templateFormat ?? 'json',
			JSON.stringify(data.contentJson),
			data.previewText ?? null,
			data.isPublic ?? false
		]
	);
	return res.rows[0];
}

// ─── Update ───────────────────────────────────────────────────────────────────

export async function updateTemplate(
	id: string,
	userId: string,
	data: {
		name?: string;
		description?: string;
		contentJson?: object;
		previewText?: string;
		isPublic?: boolean;
	}
): Promise<Template | null> {
	const fields: string[] = [];
	const params: unknown[] = [];
	let idx = 1;

	if (data.name !== undefined)        { fields.push(`name = $${idx++}`);          params.push(data.name.trim()); }
	if (data.description !== undefined) { fields.push(`description = $${idx++}`);   params.push(data.description); }
	if (data.contentJson !== undefined) { fields.push(`content_json = $${idx++}`);  params.push(JSON.stringify(data.contentJson)); }
	if (data.previewText !== undefined) { fields.push(`preview_text = $${idx++}`);  params.push(data.previewText); }
	if (data.isPublic !== undefined)    { fields.push(`is_public = $${idx++}`);     params.push(data.isPublic); }

	if (fields.length === 0) return getTemplateById(id, userId);

	params.push(id, userId);
	const res = await query<Template>(
		`UPDATE templates SET ${fields.join(', ')}
		 WHERE id = $${idx} AND user_id = $${idx + 1} AND deleted_at IS NULL
		 RETURNING *`,
		params
	);
	return res.rows[0] ?? null;
}

// ─── VPC templates for ECS network selector ───────────────────────────────────

export async function getVpcTemplatesByUser(userId: string): Promise<VpcTemplateSummary[]> {
	const res = await query<{ id: string; name: string; content_json: Record<string, unknown> }>(
		`SELECT id, name, content_json
		 FROM templates
		 WHERE user_id = $1
		   AND content_json->>'template_type' = 'vpc'
		   AND deleted_at IS NULL
		 ORDER BY name ASC`,
		[userId]
	);
	return res.rows.map((row) => {
		const p = (row.content_json as any)?.vpc_parameters ?? {};
		const createVSwitch =
			p.create_vswitch === true ||
			p.create_vswitch === 'true' ||
			p.create_vswitch === 'yes' ||
			(!!p.vswitch_name && !!p.vswitch_cidr_block);

		const vpcCidr = (p.vpc_cidr_block ?? '') as string;
		const vswCidrFromVpc = (() => {
			const m = vpcCidr.match(/^(\d{1,3})\.(\d{1,3})\.\d{1,3}\.\d{1,3}\/\d{1,2}$/);
			if (!m) return '';
			return `${m[1]}.${m[2]}.1.0/24`;
		})();

		const vswitchCidr = (p.vswitch_cidr_block ?? '') || vswCidrFromVpc;
		return {
			id:                    row.id,
			name:                  row.name,
			vpc_name:              p.vpc_name              ?? '',
			vpc_cidr_block:        p.vpc_cidr_block        ?? '',
			resource_logical_name: p.resource_logical_name ?? 'Vpc',
			organization:          p.organization          ?? '',
			resource_set:          p.resource_set          ?? '',
			region:                p.region                ?? FIXED_REGION_ID,
			create_vswitch:        createVSwitch || true,
			vswitch_name:          p.vswitch_name          ?? '',
			vswitch_cidr_block:    vswitchCidr,
			vswitch_logical_name:  p.vswitch_logical_name  ?? 'VSwitch'
		};
	});
}

export async function getSecurityGroupTemplatesByUser(userId: string): Promise<SecurityGroupTemplateSummary[]> {
	const res = await query<{ id: string; name: string; content_json: Record<string, unknown> }>(
		`SELECT id, name, content_json
		 FROM templates
		 WHERE user_id = $1
		   AND content_json->>'template_type' = 'security-group'
		   AND deleted_at IS NULL
		 ORDER BY name ASC`,
		[userId]
	);

	return res.rows.map((row) => {
		const p = (row.content_json as any)?.sg_parameters ?? {};
		return {
			id: row.id,
			name: row.name,
			sg_logical_name: p.sg_logical_name ?? 'SecurityGroup',
			sg_name: p.sg_name ?? '',
			vpc_ref: p.vpc_ref ?? null,
			organization: p.organization ?? '',
			resource_set: p.resource_set ?? '',
			region: p.region ?? FIXED_REGION_ID
		};
	});
}

export async function getVSwitchTemplatesByUser(userId: string): Promise<VSwitchTemplateSummary[]> {
	const res = await query<{ id: string; name: string; content_json: Record<string, unknown> }>(
		`SELECT id, name, content_json
		 FROM templates
		 WHERE user_id = $1
		   AND content_json->>'template_type' = 'vswitch'
		   AND deleted_at IS NULL
		 ORDER BY name ASC`,
		[userId]
	);

	return res.rows.map((row) => {
		const p = (row.content_json as any)?.vswitch_parameters ?? {};
		return {
			id: row.id,
			name: row.name,
			vswitch_logical_name: p.vswitch_logical_name ?? 'VSwitch',
			vswitch_name: p.vswitch_name ?? '',
			zone_id: p.zone_id ?? '',
			vswitch_cidr_block: p.vswitch_cidr_block ?? '',
			vpc_ref: p.vpc_ref ?? null,
			region: p.region ?? FIXED_REGION_ID,
			vpc_template_id: p.vpc_template_id ?? ''
		};
	});
}

// ─── User service type inventory (for dependency checks) ─────────────────────

/**
 * Returns a de-duplicated list of template_type values the user has saved templates for.
 * Used by the dependency checker to know which service dependencies are satisfied.
 */
export async function getUserServiceTypes(userId: string): Promise<string[]> {
	const res = await query<{ content_json: Record<string, unknown> }>(
		`SELECT content_json
		 FROM templates
		 WHERE user_id = $1
		   AND deleted_at IS NULL`,
		[userId]
	);

	const types = new Set<string>();

	for (const row of res.rows) {
		const content = (row.content_json ?? {}) as Record<string, unknown>;
		const templateType = typeof content.template_type === 'string' ? content.template_type : '';
		if (templateType) types.add(templateType);

		// Compatibility: VPC templates with embedded VSwitch satisfy VSwitch dependency.
		if (templateType === 'vpc') {
			const vpcParams = (content.vpc_parameters ?? {}) as Record<string, unknown>;
			if (vpcParams.create_vswitch === true) {
				types.add('vswitch');
			}
		}
	}

	return [...types];
}

// ─── Soft Delete ──────────────────────────────────────────────────────────────

export async function deleteTemplate(id: string, userId: string): Promise<boolean> {
	const res = await query(
		`UPDATE templates SET deleted_at = NOW()
		 WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL`,
		[id, userId]
	);
	return (res.rowCount ?? 0) > 0;
}
