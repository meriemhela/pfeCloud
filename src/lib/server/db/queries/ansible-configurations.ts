import { query } from '$lib/server/db/client';
import type { AnsibleConfiguration, AnsibleStatus } from '$lib/types';

export async function insertAnsibleConfiguration(data: {
	deploymentId: string;
	inventoryYaml: string;
	playbookYaml: string;
}): Promise<AnsibleConfiguration> {
	const res = await query<AnsibleConfiguration>(
		`INSERT INTO ansible_configurations (deployment_id, inventory_yaml, playbook_yaml)
		 VALUES ($1, $2, $3)
		 RETURNING *`,
		[data.deploymentId, data.inventoryYaml, data.playbookYaml]
	);
	return res.rows[0];
}

export async function updateAnsibleConfigurationStatus(
	id: string,
	status: AnsibleStatus,
	opts: { executionDurationMs?: number; outputLog?: string } = {}
): Promise<AnsibleConfiguration | null> {
	const res = await query<AnsibleConfiguration>(
		`UPDATE ansible_configurations
		 SET status = $2,
		     execution_duration_ms = COALESCE($3, execution_duration_ms),
		     output_log = COALESCE($4, output_log)
		 WHERE id = $1
		 RETURNING *`,
		[id, status, opts.executionDurationMs ?? null, opts.outputLog ?? null]
	);
	return res.rows[0] ?? null;
}

export async function findAnsibleConfigurationByDeploymentId(
	deploymentId: string
): Promise<AnsibleConfiguration | null> {
	const res = await query<AnsibleConfiguration>(
		`SELECT * FROM ansible_configurations WHERE deployment_id = $1 ORDER BY created_at DESC LIMIT 1`,
		[deploymentId]
	);
	return res.rows[0] ?? null;
}
