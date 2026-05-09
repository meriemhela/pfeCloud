import * as XLSX from 'xlsx';
import type { ParsedFileData } from '$lib/types';

/**
 * Parses a ROS output Excel file buffer and extracts deployment resource info.
 *
 * Expected sheet structure (flexible column matching):
 *  - A column containing "NAT" or "nat_gateway" with a public IP value nearby
 *  - Rows with ECS instance names, private IPs, and SSH port mappings
 *
 * Returns a ParsedFileData object matching the uploaded_files.parsed_data_json shape.
 */
export function parseRosExcel(buffer: Buffer): ParsedFileData {
	const workbook = XLSX.read(buffer, { type: 'buffer' });

	const sheetName = workbook.SheetNames[0];
	if (!sheetName) throw new Error('Excel file contains no sheets');

	const sheet = workbook.Sheets[sheetName];
	const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
		defval: '',
		raw: false
	});

	let natPublicIp = '';
	const ecsInstances: ParsedFileData['ecs_instances'] = [];

	// Normalize a cell value to string
	const str = (v: unknown) => String(v ?? '').trim();

	// Find column names (case-insensitive)
	const findCol = (row: Record<string, unknown>, ...keywords: string[]) => {
		const key = Object.keys(row).find((k) =>
			keywords.some((kw) => k.toLowerCase().includes(kw.toLowerCase()))
		);
		return key ? str(row[key]) : '';
	};

	for (const row of rows) {
		const resourceType = findCol(row, 'resource_type', 'type', 'ResourceType').toLowerCase();
		const resourceName = findCol(row, 'resource_name', 'name', 'ResourceName', 'InstanceName');
		const publicIp = findCol(row, 'public_ip', 'PublicIp', 'EIP', 'eip');
		const privateIp = findCol(row, 'private_ip', 'PrivateIp', 'IntranetIp');
		const sshPortRaw = findCol(row, 'ssh_port', 'SshPort', 'Port', 'port');

		if (resourceType.includes('nat') || resourceName.toLowerCase().includes('nat')) {
			if (publicIp && isValidIp(publicIp)) {
				natPublicIp = publicIp;
			}
		} else if (resourceType.includes('ecs') || resourceName.toLowerCase().includes('ecs')) {
			if (privateIp && isValidIp(privateIp)) {
				const sshPort = parseInt(sshPortRaw, 10);
				ecsInstances.push({
					name: resourceName || `ecs-${ecsInstances.length + 1}`,
					private_ip: privateIp,
					ssh_port: Number.isFinite(sshPort) ? sshPort : 2221 + ecsInstances.length
				});
			}
		}
	}

	// Fallback: scan all rows for a NAT IP if not found via resource_type
	if (!natPublicIp) {
		for (const row of rows) {
			const values = Object.values(row).map(str);
			for (const v of values) {
				if (isPublicIp(v)) {
					natPublicIp = v;
					break;
				}
			}
			if (natPublicIp) break;
		}
	}

	return { nat_public_ip: natPublicIp, ecs_instances: ecsInstances };
}

function isValidIp(value: string): boolean {
	return /^\d{1,3}(\.\d{1,3}){3}$/.test(value);
}

function isPublicIp(value: string): boolean {
	if (!isValidIp(value)) return false;
	const parts = value.split('.').map(Number);
	// Exclude private ranges: 10.x, 172.16-31.x, 192.168.x
	if (parts[0] === 10) return false;
	if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return false;
	if (parts[0] === 192 && parts[1] === 168) return false;
	return true;
}
