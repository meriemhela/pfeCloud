import type { Handle } from '@sveltejs/kit';
import { validateSession, getSessionToken } from '$lib/server/auth/session';

export const handle: Handle = async ({ event, resolve }) => {
	// Default locals to null
	event.locals.user = null;
	event.locals.session = null;

	const token = getSessionToken(event.cookies);

	if (token) {
		try {
			const result = await validateSession(token, {
				ip: event.getClientAddress(),
				userAgent: event.request.headers.get('user-agent') ?? ''
			});

			if (result) {
				event.locals.user = result.user;
				event.locals.session = result.session;
			}
		} catch (err) {
			// Invalid or expired session — locals remain null
			console.warn('[hooks] Session validation failed:', err);
		}
	}

	return resolve(event);
};
