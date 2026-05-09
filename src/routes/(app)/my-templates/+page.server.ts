import { error } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getTemplatesByUser, deleteTemplate } from '$lib/server/db/queries/templates';
import { getAllCategories } from '$lib/server/db/queries/categories';

export const load: PageServerLoad = async ({ locals, url }) => {
	const search = url.searchParams.get('search') ?? '';
	const categorySlug = url.searchParams.get('category') ?? '';

	const [templates, categories] = await Promise.all([
		getTemplatesByUser(locals.user!.id, { search, categorySlug }),
		getAllCategories()
	]);

	return { templates, categories, search, categorySlug };
};

export const actions: Actions = {
	delete: async ({ request, locals }) => {
		const fd = await request.formData();
		const id = String(fd.get('id') ?? '');

		if (!id) error(400, 'Missing template ID');

		const deleted = await deleteTemplate(id, locals.user!.id);
		if (!deleted) error(404, 'Template not found or already deleted');

		return { success: true };
	},

	deleteMany: async ({ request, locals }) => {
		const fd = await request.formData();
		const ids = fd.getAll('id').map(String).filter(Boolean);

		if (ids.length === 0) error(400, 'No template IDs provided');

		await Promise.all(ids.map((id) => deleteTemplate(id, locals.user!.id)));

		return { success: true, deleted: ids.length };
	}
};
