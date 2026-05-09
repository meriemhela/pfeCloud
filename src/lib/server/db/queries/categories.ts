import { query } from '$lib/server/db/client';
import type { TemplateCategory } from '$lib/types';

export async function getAllCategories(): Promise<TemplateCategory[]> {
	const res = await query<TemplateCategory>(
		`SELECT id, name, slug, icon_name, description, sort_order, created_at
		 FROM template_categories
		 ORDER BY sort_order ASC, name ASC`
	);
	return res.rows;
}

export async function getCategoryBySlug(slug: string): Promise<TemplateCategory | null> {
	const res = await query<TemplateCategory>(
		`SELECT id, name, slug, icon_name, description, sort_order, created_at
		 FROM template_categories WHERE slug = $1`,
		[slug]
	);
	return res.rows[0] ?? null;
}

export async function getCategoryById(id: string): Promise<TemplateCategory | null> {
	const res = await query<TemplateCategory>(
		`SELECT id, name, slug, icon_name, description, sort_order, created_at
		 FROM template_categories WHERE id = $1`,
		[id]
	);
	return res.rows[0] ?? null;
}
