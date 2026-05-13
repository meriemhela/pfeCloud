import type { TemplateField } from '$lib/types';
import { INSTANCE_TYPES } from './ecs-template.js';

// ─── App meta ─────────────────────────────────────────────────────────────────
export const APP_NAME = 'InfraCode';
export const APP_LOGO = '/logo/infracode-logo.svg'; // path inside /static

// ─── Popular stacks shown on the dashboard ────────────────────────────────────
export const POPULAR_STACKS = [
	{
		id: 'ha-web-app',
		title: 'High-availability web app',
		description: 'Multi-AZ ECS + SLB + RDS in private subnet',
		image: '/stacks/ha-web.png',
		components: ['3 ECS', '1 VPC', '1 SLB'],
		features: [
			'Automated deployment via ROS templates',
			'Multi-AZ ECS instances for high availability',
			'SLB load balancing across web servers',
			'RDS database in private subnet',
			'VPC security groups and firewall rules'
		],
		href: '/stacks/ha-web-app'   // → architecturePresets.ts id
	},
	{
		id: 'secure-arch',
		title: 'Secure Architecture (Security-first)',
		description: 'WAF + Security Groups + private networking',
		image: '/stacks/secure.png',
		components: ['1 WAF', '2 ECS', '1 VPC'],
		features: [
			'Web Application Firewall protection',
			'Network segmentation with private subnets',
			'Security group whitelisting',
			'Encrypted storage volumes',
			'Audit logging enabled'
		],
		href: '/stacks/secure-arch'
	},
	{
		id: 'auto-scaling',
		title: 'Auto-Scaling Architecture',
		description: 'ESS + SLB + CloudMonitor auto-scaling group',
		image: '/stacks/autoscale.png',
		components: ['1 ESS', '1 SLB', '1 VPC'],
		features: [
			'Elastic Scaling Service rules',
			'Automatic instance provisioning',
			'CloudMonitor metrics integration',
			'Cost-optimised with scheduled scaling',
			'Health check and auto-recovery'
		],
		href: '/stacks/auto-scaling'
	},
	{
		id: 'serverless-api',
		title: 'Serverless API Gateway',
		description: 'API Gateway + Function Compute + OSS',
		image: '/stacks/serverless.png',
		components: ['1 API GW', '1 FC', '1 OSS'],
		features: [
			'Zero server management',
			'Pay-per-request billing',
			'Auto-scaling to zero',
			'Integrated object storage',
			'Built-in API throttling'
		],
		href: '/stacks/serverless-api'
	}
] as const;

// ─── Template field definitions per category ─────────────────────────────────

export const CATEGORY_FIELDS: Record<string, TemplateField[]> = {
	compute: [
		{ name: 'billing_method',   label: 'Billing Method',            type: 'select',   required: true,  options: ['PayAsYouGo', 'Subscription'] },
		{ name: 'zone',             label: 'Zone',                      type: 'text',     required: true,  placeholder: 'e.g. cn-hangzhou-h' },
		{ name: 'organization',     label: 'Organization',              type: 'text',     required: true,  placeholder: 'Resource Group or Project' },
		{ name: 'instance_name',    label: 'Instance Name',             type: 'text',     required: true,  placeholder: 'e.g. web-server-01' },
		{ name: 'host_name',        label: 'Host Name',                 type: 'text',     required: true,  placeholder: 'e.g. web-01' },
		{ name: 'instance_type',    label: 'Instance Type',             type: 'select',   required: true,  options: INSTANCE_TYPES.map((t) => t.value) },
		{ name: 'image_id',         label: 'Image ID',                  type: 'text',     required: false, placeholder: 'e.g. centos_7_9_x86_64_20G_alibase_20240802.vhd' },
		{ name: 'system_disk_size', label: 'System Disk Size (GB)',     type: 'number',   required: false, default: 40 },
		{ name: 'bandwidth',        label: 'Internet Bandwidth (Mbps)', type: 'number',   required: false, default: 5 }
	],
	network: [
		{ name: 'vpc_name',     label: 'VPC Name',        type: 'text',   required: true,  placeholder: 'e.g. prod-vpc' },
		{ name: 'cidr_block',   label: 'CIDR Block',      type: 'text',   required: true,  placeholder: 'e.g. 192.168.0.0/16' },
		{ name: 'subnet_name',  label: 'Subnet Name',     type: 'text',   required: false, placeholder: 'e.g. prod-subnet-a' },
		{ name: 'subnet_cidr',  label: 'Subnet CIDR',     type: 'text',   required: false, placeholder: 'e.g. 192.168.1.0/24' },
		{ name: 'zone',         label: 'Availability Zone', type: 'text', required: false, placeholder: 'e.g. cn-hangzhou-h' },
		{ name: 'description',  label: 'Description',     type: 'textarea', required: false }
	],
	storage: [
		{ name: 'bucket_name',  label: 'Bucket Name',       type: 'text',   required: true,  placeholder: 'e.g. my-app-assets' },
		{ name: 'storage_class',label: 'Storage Class',     type: 'select', required: true,  options: ['Standard', 'IA', 'Archive', 'ColdArchive'] },
		{ name: 'acl',          label: 'Access Control',    type: 'select', required: true,  options: ['private', 'public-read', 'public-read-write'] },
		{ name: 'versioning',   label: 'Versioning',        type: 'select', required: false, options: ['Enabled', 'Suspended'] },
		{ name: 'encryption',   label: 'Encryption',        type: 'select', required: false, options: ['None', 'AES256', 'KMS'] }
	],
	security: [
		{ name: 'sg_name',       label: 'Security Group Name',type: 'text',     required: true,  placeholder: 'e.g. web-sg' },
		{ name: 'vpc_id',        label: 'VPC ID',             type: 'text',     required: true,  placeholder: 'e.g. vpc-xxxx' },
		{ name: 'inbound_rules', label: 'Inbound Rules',      type: 'textarea', required: false, placeholder: 'TCP:80,443 from 0.0.0.0/0' },
		{ name: 'description',   label: 'Description',        type: 'textarea', required: false }
	],
	'web-service': [
		{ name: 'app_name',      label: 'Application Name',type: 'text',   required: true,  placeholder: 'e.g. my-web-app' },
		{ name: 'runtime',       label: 'Runtime',         type: 'select', required: true,  options: ['node18', 'python3.10', 'java11', 'go1.20', 'php8.1'] },
		{ name: 'memory',        label: 'Memory (MB)',     type: 'select', required: true,  options: ['128', '256', '512', '1024', '2048'] },
		{ name: 'timeout',       label: 'Timeout (s)',     type: 'number', required: false, default: 30 },
		{ name: 'environment',   label: 'Environment',     type: 'select', required: false, options: ['dev', 'staging', 'production'] }
	]
};

// ─── Example sub-templates per category (shown on category listing page) ─────

export const CATEGORY_TEMPLATES: Record<string, Array<{ name: string; description: string; icon: string }>> = {
	compute: [
		{ name: 'Elastic Compute Service', description: 'Standard ECS instance with configurable specs', icon: 'server' },
		{ name: 'Container Service for K8s', description: 'Managed Kubernetes cluster', icon: 'container' },
		{ name: 'Container Registry', description: 'Private Docker image repository', icon: 'package' },
		{ name: 'Auto Scaling', description: 'Elastic Scaling Service rule set', icon: 'trending-up' },
		{ name: 'ROS Stack', description: 'Resource Orchestration Service template', icon: 'layers' }
	],
	network: [
		{ name: 'VPC', description: 'Virtual Private Cloud with subnets', icon: 'network' },
		{ name: 'Load Balancer (SLB)', description: 'Server Load Balancer instance', icon: 'shuffle' },
		{ name: 'Elastic IP', description: 'Static public IP address', icon: 'globe' },
		{ name: 'NAT Gateway', description: 'Outbound internet for private instances', icon: 'arrow-right-left' }
	],
	storage: [
		{ name: 'Object Storage (OSS)', description: 'Scalable object storage bucket', icon: 'hard-drive' },
		{ name: 'Network File System', description: 'Shared NAS file system', icon: 'folder' },
		{ name: 'Block Storage', description: 'Cloud disk for ECS instances', icon: 'database' }
	],
	security: [
		{ name: 'Security Group', description: 'Firewall rules for ECS instances', icon: 'shield' },
		{ name: 'WAF Rules', description: 'Web Application Firewall policy', icon: 'shield-check' },
		{ name: 'RAM Policy', description: 'Identity and Access Management policy', icon: 'lock' }
	],
	'web-service': [
		{ name: 'Function Compute', description: 'Serverless function deployment', icon: 'zap' },
		{ name: 'API Gateway', description: 'Managed REST / HTTP API gateway', icon: 'git-branch' },
		{ name: 'Web Hosting', description: 'Static site hosting via OSS + CDN', icon: 'globe' }
	]
};

export const NAV_ITEMS = [
	{ href: '/home',         label: 'Home',         icon: 'home' },
	{ href: '/stacks',       label: 'Stacks',       icon: 'layers' },
	{ href: '/my-templates', label: 'My Templates', icon: 'folder-open' },
	{ href: '/documentation',label: 'Documentation',icon: 'book-open' },
	{ href: '/settings',     label: 'Settings',     icon: 'settings' }
] as const;
