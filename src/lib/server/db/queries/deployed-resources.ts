import { query, withTransaction } from '$lib/server/db/client';
import type { DeployedResource, ResourceType } from '$lib/types';

export interface NewDeployedResource {
	deploymentId: string;
	resourceType: ResourceType;
	resourceName?: string;
	resourceIdCloud?: string;
	privateIp?: string;
	publicIp?: string;
	sshPort?: number;
	metadataJson?: Record<string, unknown>;
}

export async function insertManyDeployedResources(
	resources: NewDeployedResource[]
): Promise<DeployedResource[]> {
	if (resources.length === 0) return [];

	return withTransaction(async (client) => {
		const inserted: DeployedResource[] = [];
		for (const r of resources) {
			const res = await client.query<DeployedResource>(
				`INSERT INTO deployed_resources
					(deployment_id, resource_type, resource_name, resource_id_cloud,
					 private_ip, public_ip, ssh_port, metadata_json)
				 VALUES ($1, $2, $3, $4, $5::inet, $6::inet, $7, $8)
				 RETURNING *`,
				[
					r.deploymentId,
					r.resourceType,
					r.resourceName ?? null,
					r.resourceIdCloud ?? null,
					r.privateIp ?? null,
					r.publicIp ?? null,
					r.sshPort ?? null,
					JSON.stringify(r.metadataJson ?? {})
				]
			);
			inserted.push(res.rows[0]);
		}
		return inserted;
	});
}

export async function findDeployedResourcesByDeploymentId(
	deploymentId: string
): Promise<DeployedResource[]> {
	const res = await query<DeployedResource>(
		`SELECT * FROM deployed_resources WHERE deployment_id = $1 ORDER BY created_at ASC`,
		[deploymentId]
	);
	return res.rows;
}
