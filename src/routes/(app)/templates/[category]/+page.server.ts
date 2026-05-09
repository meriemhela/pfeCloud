import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getCategoryBySlug } from '$lib/server/db/queries/categories';
import { CATEGORY_TEMPLATES } from '$lib/utils/constants';

export const load: PageServerLoad = async ({ params }) => {
	const category = await getCategoryBySlug(params.category);
	if (!category) error(404, 'Category not found');

	const templates = CATEGORY_TEMPLATES[params.category] ?? [];

	return { category, templates };
};
