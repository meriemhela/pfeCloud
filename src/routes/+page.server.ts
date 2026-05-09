import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

// Root "/" — redirect based on auth state
export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) {
		redirect(302, '/home');
	}
	redirect(302, '/login');
};
