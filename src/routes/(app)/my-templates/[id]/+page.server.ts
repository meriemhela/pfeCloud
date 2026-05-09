import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getTemplateById } from '$lib/server/db/queries/templates';

export const load: PageServerLoad = async ({ params, locals }) => {
	const template = await getTemplateById(params.id, locals.user!.id);
	if (!template) error(404, 'Template not found');
	return { template };
};
