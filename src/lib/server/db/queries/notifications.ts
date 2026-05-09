import { query } from '$lib/server/db/client';
import type { Notification, NotificationType } from '$lib/types';

export async function insertNotification(data: {
	userId: string;
	title: string;
	message: string;
	type?: NotificationType;
	entityType?: string;
	entityId?: string;
}): Promise<Notification> {
	const res = await query<Notification>(
		`INSERT INTO notifications (user_id, title, message, type, entity_type, entity_id)
		 VALUES ($1, $2, $3, $4, $5, $6)
		 RETURNING *`,
		[
			data.userId,
			data.title,
			data.message,
			data.type ?? 'info',
			data.entityType ?? null,
			data.entityId ?? null
		]
	);
	return res.rows[0];
}

export async function markNotificationAsRead(id: string, userId: string): Promise<boolean> {
	const res = await query(
		`UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2`,
		[id, userId]
	);
	return (res.rowCount ?? 0) > 0;
}

export async function markAllNotificationsAsRead(userId: string): Promise<void> {
	await query(`UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE`, [
		userId
	]);
}

export async function findUnreadNotificationsByUserId(userId: string): Promise<Notification[]> {
	const res = await query<Notification>(
		`SELECT * FROM notifications
		 WHERE user_id = $1 AND is_read = FALSE
		 ORDER BY created_at DESC`,
		[userId]
	);
	return res.rows;
}
