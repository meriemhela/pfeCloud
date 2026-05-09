import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

// Guard: all (app) routes require authentication
export const load: LayoutServerLoad = ({ locals, url }) => {
	if (!locals.user) {
		redirect(302, `/login?redirect=${encodeURIComponent(url.pathname)}`);
	}

	return {
		user: locals.user
	};
};
