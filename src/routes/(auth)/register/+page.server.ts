import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { findUserByEmail, createUser } from '$lib/server/db/queries/users';
import { hashPassword } from '$lib/server/auth/password';
import { createSession, setSessionCookie } from '$lib/server/auth/session';
import { validateRegister } from '$lib/validators/auth';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(302, '/home');
	return {};
};

export const actions: Actions = {
	default: async ({ request, cookies, getClientAddress }) => {
		const fd = await request.formData();
		const full_name = String(fd.get('full_name') ?? '').trim();
		const email = String(fd.get('email') ?? '').trim().toLowerCase();
		const password = String(fd.get('password') ?? '');
		const confirm_password = String(fd.get('confirm_password') ?? '');

		// ── Validate ───────────────────────────────────────────────────────────
		const { valid, errors } = validateRegister({ full_name, email, password, confirm_password });
		if (!valid) return fail(422, { errors, full_name, email });

		// ── Check email uniqueness ─────────────────────────────────────────────
		const existing = await findUserByEmail(email);
		if (existing) {
			return fail(409, {
				errors: { email: 'An account with this email already exists.' },
				full_name,
				email
			});
		}

		// ── Create user ────────────────────────────────────────────────────────
		const password_hash = await hashPassword(password);
		const user = await createUser({ full_name, email, password_hash });

		// ── Create session ─────────────────────────────────────────────────────
		const ip = getClientAddress();
		const ua = request.headers.get('user-agent') ?? '';
		const token = await createSession(user.id, { ip, userAgent: ua });
		setSessionCookie(cookies, token);

		redirect(302, '/home');
	}
};
