import type { Cookies } from '@sveltejs/kit';
import { query } from '$lib/server/db/client';
import type { User, UserSession } from '$lib/types';

const COOKIE_NAME = 'infracode_session';
const SESSION_MAX_AGE = parseInt(process.env.SESSION_MAX_AGE ?? '604800', 10); // 7 days

// ─── Create ──────────────────────────────────────────────────────────────────

export async function createSession(
	userId: string,
	meta: { ip: string; userAgent: string }
): Promise<string> {
	const token = crypto.randomUUID() + '-' + crypto.randomUUID();
	const expiresAt = new Date(Date.now() + SESSION_MAX_AGE * 1000);

	await query(
		`INSERT INTO user_sessions (user_id, session_token, ip_address, user_agent, expires_at)
		 VALUES ($1, $2, $3::inet, $4, $5)`,
		[userId, token, meta.ip || null, meta.userAgent || null, expiresAt]
	);

	return token;
}

// ─── Validate ─────────────────────────────────────────────────────────────────

export async function validateSession(
	token: string,
	meta: { ip: string; userAgent: string }
): Promise<{ user: App.Locals['user']; session: App.Locals['session'] } | null> {
	const result = await query<
		User & { session_id: string; expires_at: Date; last_seen_at: Date }
	>(
		`SELECT
			u.id, u.full_name, u.email, u.role, u.status,
			s.id AS session_id, s.expires_at, s.last_seen_at
		 FROM user_sessions s
		 JOIN users u ON u.id = s.user_id
		 WHERE s.session_token = $1
		   AND s.expires_at > NOW()
		   AND u.status = 'active'`,
		[token]
	);

	if (result.rowCount === 0) return null;

	const row = result.rows[0];

	// Refresh last_seen_at (non-blocking)
	query(`UPDATE user_sessions SET last_seen_at = NOW() WHERE id = $1`, [row.session_id]).catch(
		() => {}
	);

	return {
		user: {
			id: row.id,
			full_name: row.full_name,
			email: row.email,
			role: row.role as 'admin' | 'user',
			status: row.status as 'active' | 'inactive' | 'suspended'
		},
		session: {
			id: row.session_id,
			expires_at: row.expires_at
		}
	};
}

// ─── Destroy ─────────────────────────────────────────────────────────────────

export async function destroySession(token: string): Promise<void> {
	await query(`DELETE FROM user_sessions WHERE session_token = $1`, [token]);
}

// ─── Cookie helpers ───────────────────────────────────────────────────────────

export function setSessionCookie(cookies: Cookies, token: string): void {
	cookies.set(COOKIE_NAME, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: process.env.NODE_ENV === 'production',
		maxAge: SESSION_MAX_AGE
	});
}

export function clearSessionCookie(cookies: Cookies): void {
	cookies.delete(COOKIE_NAME, { path: '/' });
}

export function getSessionToken(cookies: Cookies): string | undefined {
	return cookies.get(COOKIE_NAME);
}
