import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { updateUser, getUserCredential, updatePassword } from '$lib/server/db/queries/users';
import { verifyPassword, hashPassword } from '$lib/server/auth/password';

export const load: PageServerLoad = ({ locals }) => {
	return { user: locals.user };
};

export const actions: Actions = {
	updateProfile: async ({ request, locals }) => {
		const fd = await request.formData();
		const full_name = String(fd.get('full_name') ?? '').trim();

		if (!full_name || full_name.length < 2) {
			return fail(422, { profileErrors: { full_name: 'Name must be at least 2 characters.' } });
		}

		await updateUser(locals.user!.id, { full_name });
		return { profileSuccess: true };
	},

	changePassword: async ({ request, locals }) => {
		const fd = await request.formData();
		const current = String(fd.get('current_password') ?? '');
		const newPw = String(fd.get('new_password') ?? '');
		const confirm = String(fd.get('confirm_password') ?? '');

		if (newPw.length < 8) {
			return fail(422, { pwErrors: { new_password: 'Password must be at least 8 characters.' } });
		}
		if (newPw !== confirm) {
			return fail(422, { pwErrors: { confirm_password: 'Passwords do not match.' } });
		}

		const credential = await getUserCredential(locals.user!.id);
		if (!credential) return fail(500, { pwErrors: { _form: 'Error loading credentials.' } });

		const valid = await verifyPassword(current, credential.password_hash);
		if (!valid) return fail(401, { pwErrors: { current_password: 'Current password is incorrect.' } });

		await updatePassword(locals.user!.id, await hashPassword(newPw));
		return { pwSuccess: true };
	}
};
