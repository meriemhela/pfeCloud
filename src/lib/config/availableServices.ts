import type { ServiceType } from './serviceDependencies.js';

export type ServiceCategory =
	| 'Compute'
	| 'Network'
	| 'Storage'
	| 'Database'
	| 'Security'
	| 'Dev Services'
	| 'Monitoring';

export interface AvailableService {
	type: ServiceType;
	label: string;
	shortLabel: string;
	category: ServiceCategory;
	description: string;
	/** Lucide icon name (kebab-case). */
	icon: string;
	/** Types that must already be present in the stack before this can be added. */
	requiredDependencies: ServiceType[];
	/** Can multiple instances of this type exist in the same stack? */
	allowMultiple: boolean;
	minCount: number;
	maxCount?: number;
	/** True if a verified ROS generator exists for this type. */
	rosSupported: boolean;
}

export const AVAILABLE_SERVICES: AvailableService[] = [
	// ── Compute ────────────────────────────────────────────────────────────────
	{
		type: 'ECS', label: 'Elastic Compute Service', shortLabel: 'ECS',
		category: 'Compute', description: 'Virtual cloud server instance (VM)',
		icon: 'server', requiredDependencies: ['VPC', 'VSwitch', 'SecurityGroup'],
		allowMultiple: true, minCount: 0, rosSupported: true
	},
	{
		type: 'AutoScaling', label: 'Auto Scaling (ESS)', shortLabel: 'ESS',
		category: 'Compute', description: 'Automatically scale ECS instances based on load metrics',
		icon: 'trending-up', requiredDependencies: ['VPC', 'VSwitch', 'SecurityGroup'],
		allowMultiple: false, minCount: 0, rosSupported: false
	},
	{
		type: 'Kubernetes', label: 'Container Service for Kubernetes', shortLabel: 'ACK',
		category: 'Compute', description: 'Managed Kubernetes cluster on Djezzy Cloud',
		icon: 'boxes', requiredDependencies: ['VPC', 'VSwitch', 'SecurityGroup'],
		allowMultiple: false, minCount: 0, rosSupported: false
	},

	// ── Network ────────────────────────────────────────────────────────────────
	{
		type: 'VPC', label: 'Virtual Private Cloud', shortLabel: 'VPC',
		category: 'Network', description: 'Private isolated network environment',
		icon: 'globe', requiredDependencies: [],
		allowMultiple: false, minCount: 0, rosSupported: true
	},
	{
		type: 'VSwitch', label: 'VSwitch', shortLabel: 'VSwitch',
		category: 'Network', description: 'Subnet inside a VPC for availability zone isolation',
		icon: 'git-branch', requiredDependencies: ['VPC'],
		allowMultiple: true, minCount: 0, rosSupported: true
	},
	{
		type: 'EIP', label: 'Elastic IP Address', shortLabel: 'EIP',
		category: 'Network', description: 'Static public IP address that can be attached to resources',
		icon: 'radio', requiredDependencies: [],
		allowMultiple: true, minCount: 0, rosSupported: true
	},
	{
		type: 'SLB', label: 'Server Load Balancer', shortLabel: 'SLB',
		category: 'Network', description: 'Distribute incoming traffic across multiple ECS instances',
		icon: 'shuffle', requiredDependencies: ['VPC', 'VSwitch'],
		allowMultiple: false, minCount: 0, rosSupported: false
	},
	{
		type: 'NATGateway', label: 'NAT Gateway', shortLabel: 'NAT',
		category: 'Network', description: 'Outbound internet access for private instances without a public IP',
		icon: 'arrow-right-left', requiredDependencies: ['VPC', 'VSwitch', 'EIP'],
		allowMultiple: false, minCount: 0, rosSupported: false
	},
	{
		type: 'VPNGateway', label: 'VPN Gateway', shortLabel: 'VPN',
		category: 'Network', description: 'Encrypted IPsec/SSL VPN tunnel to on-premises network',
		icon: 'lock', requiredDependencies: ['VPC', 'VSwitch'],
		allowMultiple: false, minCount: 0, rosSupported: false
	},

	// ── Storage ────────────────────────────────────────────────────────────────
	{
		type: 'OSS', label: 'Object Storage Service', shortLabel: 'OSS',
		category: 'Storage', description: 'Scalable object storage bucket for files, images and backups',
		icon: 'hard-drive', requiredDependencies: [],
		allowMultiple: true, minCount: 0, rosSupported: false
	},
	{
		type: 'NAS', label: 'NAS File System', shortLabel: 'NAS',
		category: 'Storage', description: 'Shared NFS/SMB file system mountable by multiple ECS instances',
		icon: 'folder-open', requiredDependencies: ['VPC', 'VSwitch'],
		allowMultiple: false, minCount: 0, rosSupported: false
	},
	{
		type: 'BlockStorage', label: 'Block Storage', shortLabel: 'Disk',
		category: 'Storage', description: 'Attachable cloud disk (ESSD/SSD) for ECS instances',
		icon: 'database', requiredDependencies: ['ECS'],
		allowMultiple: true, minCount: 0, rosSupported: false
	},

	// ── Database ───────────────────────────────────────────────────────────────
	{
		type: 'RDS', label: 'Relational Database Service', shortLabel: 'RDS',
		category: 'Database', description: 'Managed MySQL, PostgreSQL or SQL Server database',
		icon: 'cylinder', requiredDependencies: ['VPC', 'VSwitch'],
		allowMultiple: false, minCount: 0, rosSupported: false
	},

	// ── Security ───────────────────────────────────────────────────────────────
	{
		type: 'SecurityGroup', label: 'Security Group', shortLabel: 'SG',
		category: 'Security', description: 'Virtual firewall — inbound and outbound rules for ECS',
		icon: 'shield', requiredDependencies: ['VPC'],
		allowMultiple: false, minCount: 0, rosSupported: true
	},
	{
		type: 'WAF', label: 'Web Application Firewall', shortLabel: 'WAF',
		category: 'Security', description: 'Protect web applications against OWASP Top 10 threats',
		icon: 'shield-check', requiredDependencies: ['SLB'],
		allowMultiple: false, minCount: 0, rosSupported: false
	},
	{
		type: 'AntiDDoS', label: 'Anti-DDoS', shortLabel: 'DDoS',
		category: 'Security', description: 'Volumetric DDoS attack scrubbing and mitigation',
		icon: 'shield-alert', requiredDependencies: ['EIP'],
		allowMultiple: false, minCount: 0, rosSupported: false
	},
	{
		type: 'ServerGuard', label: 'Server Guard', shortLabel: 'Guard',
		category: 'Security', description: 'Host-based intrusion detection and baseline compliance for ECS',
		icon: 'scan-line', requiredDependencies: ['ECS'],
		allowMultiple: false, minCount: 0, rosSupported: false
	},

	// ── Dev Services ──────────────────────────────────────────────────────────
	{
		type: 'ContainerRegistry', label: 'Container Registry', shortLabel: 'ACR',
		category: 'Dev Services', description: 'Private Docker/OCI image repository',
		icon: 'package', requiredDependencies: [],
		allowMultiple: false, minCount: 0, rosSupported: false
	},

	// ── Monitoring ────────────────────────────────────────────────────────────
	{
		type: 'CloudMonitor', label: 'CloudMonitor', shortLabel: 'Monitor',
		category: 'Monitoring', description: 'Metrics collection, dashboards and alerting for cloud resources',
		icon: 'activity', requiredDependencies: [],
		allowMultiple: false, minCount: 0, rosSupported: false
	},
	{
		type: 'LogService', label: 'Log Service (SLS)', shortLabel: 'SLS',
		category: 'Monitoring', description: 'Centralized log collection, query and real-time analysis',
		icon: 'file-text', requiredDependencies: [],
		allowMultiple: false, minCount: 0, rosSupported: false
	}
];

export const SERVICE_CATEGORIES: ServiceCategory[] = [
	'Compute', 'Network', 'Storage', 'Database', 'Security', 'Dev Services', 'Monitoring'
];

/** Returns the catalog entry for a given service type, or undefined if not catalogued. */
export function getServiceDef(type: ServiceType): AvailableService | undefined {
	return AVAILABLE_SERVICES.find((s) => s.type === type);
}
