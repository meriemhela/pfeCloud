import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
	const search = url.searchParams.toString();
	const suffix = search ? `&${search}` : '';
	redirect(302, `/templates/security/create?template=Security+Group${suffix}`);
};
