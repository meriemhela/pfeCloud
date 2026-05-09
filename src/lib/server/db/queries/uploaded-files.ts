import { query } from '$lib/server/db/client';
import type { ParsedFileData, UploadedFile } from '$lib/types';

export async function insertUploadedFile(data: {
	deploymentId: string;
	userId: string;
	originalFilename: string;
	fileSizeBytes?: number;
	parsedDataJson: ParsedFileData;
}): Promise<UploadedFile> {
	const res = await query<UploadedFile>(
		`INSERT INTO uploaded_files
			(deployment_id, user_id, original_filename, file_size_bytes, parsed_data_json)
		 VALUES ($1, $2, $3, $4, $5)
		 RETURNING *`,
		[
			data.deploymentId,
			data.userId,
			data.originalFilename,
			data.fileSizeBytes ?? null,
			JSON.stringify(data.parsedDataJson)
		]
	);
	return res.rows[0];
}

export async function findUploadedFilesByDeploymentId(
	deploymentId: string
): Promise<UploadedFile[]> {
	const res = await query<UploadedFile>(
		`SELECT * FROM uploaded_files WHERE deployment_id = $1 ORDER BY uploaded_at DESC`,
		[deploymentId]
	);
	return res.rows;
}

export async function findUploadedFilesByUserId(userId: string): Promise<UploadedFile[]> {
	const res = await query<UploadedFile>(
		`SELECT * FROM uploaded_files WHERE user_id = $1 ORDER BY uploaded_at DESC`,
		[userId]
	);
	return res.rows;
}
