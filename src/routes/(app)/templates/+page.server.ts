import type { PageServerLoad } from './$types';
import { getAllCategories } from '$lib/server/db/queries/categories';

export const load: PageServerLoad = async () => {
	const categories = await getAllCategories();
	return { categories };
};
