import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { findUserByEmail, getUserCredential } from '$lib/server/db/queries/users';
import { recordLoginAttempt, isAccountLocked } from '$lib/server/db/queries/sessions';
import { verifyPassword } from '$lib/server/auth/password';
import { createSession, setSessionCookie } from '$lib/server/auth/session';
import { validateLogin } from '$lib/validators/auth';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(302, '/home');
	return {};
};

export const actions: Actions = {
	default: async ({ request, cookies, getClientAddress }) => {
		const fd = await request.formData();
		const email = String(fd.get('email') ?? '').trim().toLowerCase();
		const password = String(fd.get('password') ?? '');
		const ip = getClientAddress();
		const ua = request.headers.get('user-agent') ?? '';

		// ── Validate input ─────────────────────────────────────────────────────
		const { valid, errors } = validateLogin({ email, password });
		if (!valid) return fail(422, { errors, email });

		// ── Brute-force check ──────────────────────────────────────────────────
		const locked = await isAccountLocked(email, ip);
		if (locked) {
			return fail(429, {
				errors: { _form: 'Too many failed attempts. Please wait 15 minutes.' },
				email
			});
		}

		// ── Look up user ───────────────────────────────────────────────────────
		const user = await findUserByEmail(email);

		if (!user) {
			await recordLoginAttempt({ email, ip, userAgent: ua, success: false, failureReason: 'user_not_found' });
			return fail(401, { errors: { _form: 'Invalid email or password.' }, email });
		}

		if (user.status !== 'active') {
			await recordLoginAttempt({ email, ip, userAgent: ua, success: false, failureReason: 'account_inactive' });
			return fail(403, { errors: { _form: 'Your account has been suspended.' }, email });
		}

		const credential = await getUserCredential(user.id);
		if (!credential) {
			return fail(500, { errors: { _form: 'Authentication error. Please contact support.' }, email });
		}

		// ── Verify password ────────────────────────────────────────────────────
		const valid_pw = await verifyPassword(password, credential.password_hash);
		if (!valid_pw) {
			await recordLoginAttempt({ email, ip, userAgent: ua, success: false, failureReason: 'wrong_password' });
			return fail(401, { errors: { _form: 'Invalid email or password.' }, email });
		}

		// ── Create session ─────────────────────────────────────────────────────
		const token = await createSession(user.id, { ip, userAgent: ua });
		setSessionCookie(cookies, token);
		await recordLoginAttempt({ email, ip, userAgent: ua, success: true });

		redirect(302, '/home');
	}
};
