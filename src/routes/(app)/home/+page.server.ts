import type { PageServerLoad } from './$types';
import { getAllCategories } from '$lib/server/db/queries/categories';
import { getTemplatesByUser } from '$lib/server/db/queries/templates';
import { POPULAR_STACKS } from '$lib/utils/constants';

export const load: PageServerLoad = async ({ locals }) => {
	const [categories, recentTemplates] = await Promise.all([
		getAllCategories(),
		getTemplatesByUser(locals.user!.id)
	]);

	return {
		categories,
		recentTemplates: recentTemplates.slice(0, 5),
		popularStacks: POPULAR_STACKS
	};
};
