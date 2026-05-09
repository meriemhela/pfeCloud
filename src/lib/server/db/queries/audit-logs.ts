import { query } from '$lib/server/db/client';
import type { AuditLog } from '$lib/types';

export async function insertAuditLog(data: {
	action: string;
	entityType: string;
	entityId?: string;
	userId?: string;
	ipAddress?: string;
	metadataJson?: Record<string, unknown>;
}): Promise<AuditLog> {
	const res = await query<AuditLog>(
		`INSERT INTO audit_logs (user_id, action, entity_type, entity_id, ip_address, metadata_json)
		 VALUES ($1, $2, $3, $4, $5::inet, $6)
		 RETURNING *`,
		[
			data.userId ?? null,
			data.action,
			data.entityType,
			data.entityId ?? null,
			data.ipAddress ?? null,
			JSON.stringify(data.metadataJson ?? {})
		]
	);
	return res.rows[0];
}

export async function findAuditLogsByEntity(
	entityType: string,
	entityId: string
): Promise<AuditLog[]> {
	const res = await query<AuditLog>(
		`SELECT * FROM audit_logs
		 WHERE entity_type = $1 AND entity_id = $2
		 ORDER BY created_at DESC`,
		[entityType, entityId]
	);
	return res.rows;
}

export async function findAuditLogsByUserId(userId: string): Promise<AuditLog[]> {
	const res = await query<AuditLog>(
		`SELECT * FROM audit_logs WHERE user_id = $1 ORDER BY created_at DESC`,
		[userId]
	);
	return res.rows;
}
