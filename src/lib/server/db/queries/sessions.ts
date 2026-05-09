import { query } from '$lib/server/db/client';

const MAX_ATTEMPTS = parseInt(process.env.LOGIN_MAX_ATTEMPTS ?? '5', 10);
const LOCKOUT_MINUTES = parseInt(process.env.LOGIN_LOCKOUT_MINUTES ?? '15', 10);

// ─── Login attempts ───────────────────────────────────────────────────────────

export async function recordLoginAttempt(data: {
	email: string;
	ip: string;
	userAgent: string;
	success: boolean;
	failureReason?: string;
}): Promise<void> {
	await query(
		`INSERT INTO user_login_attempts
			(email_attempted, ip_address, user_agent, success, failure_reason)
		 VALUES ($1, $2::inet, $3, $4, $5)`,
		[
			data.email.toLowerCase().trim(),
			data.ip || null,
			data.userAgent || null,
			data.success,
			data.failureReason ?? null
		]
	);
}

export async function isAccountLocked(email: string, ip: string): Promise<boolean> {
	const res = await query<{ attempts: string }>(
		`SELECT COUNT(*) AS attempts
		 FROM user_login_attempts
		 WHERE (email_attempted = $1 OR ip_address = $2::inet)
		   AND success = FALSE
		   AND attempted_at > NOW() - INTERVAL '${LOCKOUT_MINUTES} minutes'`,
		[email.toLowerCase().trim(), ip || '0.0.0.0']
	);
	return parseInt(res.rows[0].attempts, 10) >= MAX_ATTEMPTS;
}

// ─── Active sessions ──────────────────────────────────────────────────────────

export async function deleteExpiredSessions(): Promise<void> {
	await query(`DELETE FROM user_sessions WHERE expires_at < NOW()`);
}

export async function deleteUserSessions(userId: string): Promise<void> {
	await query(`DELETE FROM user_sessions WHERE user_id = $1`, [userId]);
}
