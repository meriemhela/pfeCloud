import type { DeployedResource } from '$lib/types';

export interface SshCredentials {
	ssh_user: string;
	ssh_private_key_path: string;
}

export interface AnsibleOutput {
	inventoryYaml: string;
	playbookYaml: string;
}

/**
 * Generates Ansible inventory and playbook YAML from deployed ECS resources.
 */
export function generateAnsibleConfig(
	deployedResources: DeployedResource[],
	credentials: SshCredentials
): AnsibleOutput {
	const ecsInstances = deployedResources.filter((r) => r.resource_type === 'ecs');
	const natGateway = deployedResources.find((r) => r.resource_type === 'nat');

	const natPublicIp = natGateway?.public_ip ?? '';

	const hostLines = ecsInstances
		.map((ecs) => {
			const name = ecs.resource_name ?? ecs.id;
			const port = ecs.ssh_port ?? 22;
			return [
				`    ${name}:`,
				`      ansible_host: ${natPublicIp}`,
				`      ansible_port: ${port}`,
				`      ansible_user: ${credentials.ssh_user}`,
				`      ansible_ssh_private_key_file: ${credentials.ssh_private_key_path}`,
				`      private_ip: ${ecs.private_ip ?? ''}`
			].join('\n');
		})
		.join('\n');

	const inventoryYaml = `---
all:
  hosts:
${hostLines || '    # no ECS instances'}
  vars:
    ansible_ssh_common_args: '-o StrictHostKeyChecking=no'
`;

	const playbookYaml = `---
- name: Configure ECS instances
  hosts: all
  become: true
  gather_facts: true

  tasks:
    - name: Ensure system is up to date
      ansible.builtin.package:
        name: '*'
        state: latest
      when: ansible_os_family in ['Debian', 'RedHat']

    - name: Verify connectivity
      ansible.builtin.ping:
`;

	return { inventoryYaml, playbookYaml };
}
