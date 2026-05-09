// ─── Types ────────────────────────────────────────────────────────────────────

import type { VpcTemplateRef } from './vpc-template.js';
import type { SecurityGroupTemplateRef } from './security-group-template.js';
import type { VSwitchTemplateRef } from './vswitch-template.js';
export type { VpcTemplateRef };
export type { SecurityGroupTemplateRef };
export type { VSwitchTemplateRef };

export interface EcsDisk {
	category: string;
	size: number;
}

export interface EcsTag {
	key: string;
	value: string;
}

export interface EcsFormState {
	// General
	template_name: string;
	template_description: string;
	resource_logical_name: string;
	instance_name: string;
	host_name: string;

	// Billing
	billing_method: 'PayAsYouGo' | 'Subscription';
	organization: string;
	project: string;
	period_unit: 'Month' | 'Year';
	period: number;
	auto_renew: boolean;

	// Instance
	instance_family: string;
	instance_type: string;
	quantity: number;

	// Image
	image_type: 'PublicImage' | 'CustomImage' | 'SharedImage';
	os_type: 'Linux' | 'Windows';
	os_version: string;
	image_id: string;
	security_hardening: boolean;

	// Storage
	system_disk_category: string;
	system_disk_size: number;
	data_disks: EcsDisk[];

	// Network
	network_mode: 'vpc_template' | 'manual';
	vpc_ref: VpcTemplateRef | null;
	vpc_id: string;
	vswitch_id: string;
	private_ip_mode: 'auto' | 'manual';
	private_ip_address: string;
	allocate_public_ip: boolean;
	public_bandwidth: number;

	// Security
	security_group_id: string;
	security_group_ref: SecurityGroupTemplateRef | null;
	vswitch_ref: VSwitchTemplateRef | null;
	login_method: 'Password' | 'KeyPair' | 'Later';
	password: string;
	confirm_password: string;
	key_pair_name: string;

	// Advanced
	user_data_enabled: boolean;
	user_data: string;
	tags: EcsTag[];
}

// ─── Instance families & types ────────────────────────────────────────────────

export const INSTANCE_FAMILIES = [
	{ value: 's7-k', label: 's7-k — General Purpose (Djezzy Cloud)' },
	{ value: 'c7',   label: 'c7 — Compute Optimized' },
	{ value: 'g7',   label: 'g7 — General Purpose Balanced' },
	{ value: 'r7',   label: 'r7 — Memory Optimized' }
] as const;

export interface InstanceTypeInfo {
	value: string;
	family: string;
	vcpu: number;
	memory: number;
}

export const INSTANCE_TYPES: InstanceTypeInfo[] = [
	// s7-k (Djezzy Cloud / ECS7K) — values sourced from table-3b049a9d-1aec-4bf6-8cc8-44212ad67a62.xlsx
	// NOTE: vCPU/memory values are not used by ROS generation; they power UI display only.
	{ value: 'ecs7k-c1m1.small',   family: 's7-k', vcpu: 2,  memory: 2  },
	{ value: 'ecs7k-c1m1.large',   family: 's7-k', vcpu: 4,  memory: 8  },
	{ value: 'ecs7k-c1m2.large',   family: 's7-k', vcpu: 4,  memory: 12 },
	{ value: 'ecs7k-c1m3.large',   family: 's7-k', vcpu: 2,  memory: 6  },
	{ value: 'ecs7k-c1m4.large',   family: 's7-k', vcpu: 2,  memory: 8  },
	{ value: 'ecs7k-c1m6.large',   family: 's7-k', vcpu: 2,  memory: 12 },
	{ value: 'ecs7k-c1m8.large',   family: 's7-k', vcpu: 2,  memory: 16 },
	{ value: 'ecs7k-c1m1.xlarge',  family: 's7-k', vcpu: 8,  memory: 8  },
	{ value: 'ecs7k-c1m2.xlarge',  family: 's7-k', vcpu: 8,  memory: 16 },
	{ value: 'ecs7k-c1m4.xlarge',  family: 's7-k', vcpu: 8,  memory: 32 },
	{ value: 'ecs7k-c1m6.xlarge',  family: 's7-k', vcpu: 8,  memory: 48 },
	{ value: 'ecs7k-c1m1.2xlarge', family: 's7-k', vcpu: 12, memory: 12 },
	{ value: 'ecs7k-c1m2.2xlarge', family: 's7-k', vcpu: 12, memory: 24 },
	{ value: 'ecs7k-c1m3.2xlarge', family: 's7-k', vcpu: 12, memory: 36 },
	{ value: 'ecs7k-c1m4.2xlarge', family: 's7-k', vcpu: 12, memory: 48 },
	{ value: 'ecs7k-c1m1.4xlarge', family: 's7-k', vcpu: 16, memory: 16 },
	{ value: 'ecs7k-c1m2.4xlarge', family: 's7-k', vcpu: 16, memory: 32 },
	{ value: 'ecs7k-c1m3.4xlarge', family: 's7-k', vcpu: 16, memory: 48 },
	{ value: 'ecs7k-c1m4.4xlarge', family: 's7-k', vcpu: 16, memory: 64 },
	{ value: 'ecs7k-c1m6.4xlarge', family: 's7-k', vcpu: 16, memory: 96 },
	{ value: 'ecs7k-c1m1.6xlarge', family: 's7-k', vcpu: 24, memory: 24 },
	{ value: 'ecs7k-c1m2.6xlarge', family: 's7-k', vcpu: 24, memory: 48 },
	{ value: 'ecs7k-c1m3.6xlarge', family: 's7-k', vcpu: 24, memory: 72 },
	{ value: 'ecs7k-c1m4.6xlarge', family: 's7-k', vcpu: 24, memory: 96 },
	{ value: 'ecs7k-c1m6.6xlarge', family: 's7-k', vcpu: 24, memory: 144 },
	{ value: 'ecs7k-c1m1.8xlarge', family: 's7-k', vcpu: 32, memory: 32 },
	{ value: 'ecs7k-c1m2.8xlarge', family: 's7-k', vcpu: 32, memory: 64 },
	{ value: 'ecs7k-c1m4.8xlarge', family: 's7-k', vcpu: 32, memory: 128 },
	{ value: 'ecs7k-c1m6.8xlarge', family: 's7-k', vcpu: 32, memory: 192 },
	{ value: 'ecs7k-c1m1.10xlarge', family: 's7-k', vcpu: 40, memory: 40 },
	{ value: 'ecs7k-c1m2.10xlarge', family: 's7-k', vcpu: 40, memory: 80 },
	{ value: 'ecs7k-c1m3.10xlarge', family: 's7-k', vcpu: 40, memory: 120 },
	{ value: 'ecs7k-c1m4.10xlarge', family: 's7-k', vcpu: 40, memory: 160 },
	{ value: 'ecs7k-c1m1.12xlarge', family: 's7-k', vcpu: 48, memory: 48 },
	{ value: 'ecs7k-c1m2.12xlarge', family: 's7-k', vcpu: 48, memory: 96 },
	{ value: 'ecs7k-c1m3.12xlarge', family: 's7-k', vcpu: 48, memory: 144 },
	{ value: 'ecs7k-c1m4.12xlarge', family: 's7-k', vcpu: 48, memory: 192 },
	{ value: 'ecs7k-c1m6.12xlarge', family: 's7-k', vcpu: 48, memory: 288 },
	{ value: 'ecs7k-c1m8.12xlarge', family: 's7-k', vcpu: 48, memory: 384 },
	// c7 — Compute Optimized
	{ value: 'ecs.c7.large',   family: 'c7', vcpu: 2,  memory: 4  },
	{ value: 'ecs.c7.xlarge',  family: 'c7', vcpu: 4,  memory: 8  },
	{ value: 'ecs.c7.2xlarge', family: 'c7', vcpu: 8,  memory: 16 },
	{ value: 'ecs.c7.4xlarge', family: 'c7', vcpu: 16, memory: 32 },
	// g7 — General Purpose
	{ value: 'ecs.g7.large',   family: 'g7', vcpu: 2,  memory: 8  },
	{ value: 'ecs.g7.xlarge',  family: 'g7', vcpu: 4,  memory: 16 },
	{ value: 'ecs.g7.2xlarge', family: 'g7', vcpu: 8,  memory: 32 },
	// r7 — Memory Optimized
	{ value: 'ecs.r7.large',   family: 'r7', vcpu: 2,  memory: 16 },
	{ value: 'ecs.r7.xlarge',  family: 'r7', vcpu: 4,  memory: 32 },
	{ value: 'ecs.r7.2xlarge', family: 'r7', vcpu: 8,  memory: 64 }
];

const DJEZZY_ALLOWED_INSTANCE_TYPES = new Set(INSTANCE_TYPES.filter((t) => t.family === 's7-k').map((t) => t.value));
const DJEZZY_DEFAULT_INSTANCE_TYPE = 'ecs7k-c1m1.large';

// ─── Disk categories ──────────────────────────────────────────────────────────

export const DISK_CATEGORIES = [
	// Djezzy Cloud region rejects `cloud_efficiency` for ECS instances.
	{ value: 'cloud',            label: 'Cloud — Basic Cloud Disk' },
	{ value: 'cloud_ssd',        label: 'SSD — Standard SSD' },
	{ value: 'cloud_essd',       label: 'ESSD — Enhanced SSD' }
] as const;

// ─── OS versions & auto-populated image IDs ───────────────────────────────────

export const OS_VERSIONS: Record<string, string[]> = {
	Linux: [
		'CentOS 7.9 64-bit',
		'CentOS 8.5 64-bit',
		'Ubuntu 20.04 LTS 64-bit',
		'Ubuntu 22.04 LTS 64-bit',
		'Debian 11 64-bit',
		'AliyunLinux 3.2104 LTS 64-bit'
	],
	Windows: [
		'Windows Server 2019 Datacenter 64-bit',
		'Windows Server 2022 Datacenter 64-bit',
		'Windows Server 2016 Datacenter 64-bit'
	]
};

export const IMAGE_IDS: Record<string, string> = {
	'CentOS 7.9 64-bit':                     'centos_7_9_x64_20G_alibase',
	'CentOS 8.5 64-bit':                     'centos_8_5_x64_20G_alibase',
	'Ubuntu 20.04 LTS 64-bit':               'ubuntu_20_04_x64_20G_alibase',
	'Ubuntu 22.04 LTS 64-bit':               'ubuntu_22_04_x64_20G_alibase',
	'Debian 11 64-bit':                      'debian_11_x64_20G_alibase',
	'AliyunLinux 3.2104 LTS 64-bit':         'aliyunlinux_3_x64_20G_alibase',
	'Windows Server 2019 Datacenter 64-bit': 'win2019_datacenter_x64_20G_alibase',
	'Windows Server 2022 Datacenter 64-bit': 'win2022_datacenter_x64_20G_alibase',
	'Windows Server 2016 Datacenter 64-bit': 'win2016_datacenter_x64_20G_alibase'
};

// ─── Defaults ─────────────────────────────────────────────────────────────────

export function defaultEcsForm(): EcsFormState {
	return {
		template_name:         'Elastic Compute Service',
		template_description:  '',
		resource_logical_name: 'EcsInstance',
		instance_name:         'ecs-instance',
		host_name:             'ecs-host',
		billing_method:        'PayAsYouGo',
		organization:          '',
		project:               '',
		period_unit:           'Month',
		period:                1,
		auto_renew:            false,
		instance_family:       's7-k',
		instance_type:         'ecs7k-c1m1.large',
		quantity:              1,
		image_type:            'PublicImage',
		os_type:               'Linux',
		os_version:            'CentOS 7.9 64-bit',
		image_id:              'centos_7_9_x64_20G_alibase',
		security_hardening:    false,
		system_disk_category:  'cloud_ssd',
		system_disk_size:      40,
		data_disks:            [],
		// Infrastructure binding is done via explicit IDs (no implicit VPC creation).
		network_mode:          'manual',
		vpc_ref:               null,
		vpc_id:                '',
		vswitch_id:            '',
		private_ip_mode:       'auto',
		private_ip_address:    '',
		allocate_public_ip:    false,
		public_bandwidth:      5,
		security_group_id:     '',
		security_group_ref:    null,
		vswitch_ref:           null,
		login_method:          'Password',
		password:              '',
		confirm_password:      '',
		key_pair_name:         '',
		user_data_enabled:     false,
		user_data:             '',
		tags:                  []
	};
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function sanitizeLogicalName(name: string): string {
	const clean = name.replace(/[^A-Za-z0-9_]/g, '');
	return /^[A-Za-z]/.test(clean) ? clean : 'R' + clean;
}

// ─── ROS JSON Template Generator ─────────────────────────────────────────────
//
// Produces a valid ALIYUN::ECS::Instance ROS template as a plain object.
// All mutable fields are declared as Parameters and referenced via { "Ref": "..." }.
// Hardcoded values (InstanceChargeType, AllocatePublicIP, AutoRenew) are inlined
// directly because they depend on the user's form choices, not runtime inputs.

export function generateEcsTemplate(f: EcsFormState): Record<string, unknown> {
	const logicalName = sanitizeLogicalName(f.resource_logical_name || 'EcsInstance') || 'EcsInstance';
	const isPrePaid   = f.billing_method === 'Subscription';
	const hasCloudIdPrefix = (value: string, prefix: string): boolean =>
		typeof value === 'string' && value.trim().toLowerCase().startsWith(prefix);

	// Djezzy Cloud (dz-algiers-djezzy) currently rejects VPC/VSwitch creation from ROS
	// and also rejects VPC-mode properties on ECS. Force "classic" network template.
	const useEmbeddedNetwork = false;
	const embeddedVpcLogical    = 'Vpc';
	const embeddedVSwitchLogical = 'VSwitch';
	const embeddedSgLogical     = sanitizeLogicalName(f.security_group_ref?.sg_logical_name || 'SecurityGroup') || 'SecurityGroup';

	// ── Parameters ────────────────────────────────────────────────────────────

	const safeInstanceType =
		typeof f.instance_type === 'string' && DJEZZY_ALLOWED_INSTANCE_TYPES.has(f.instance_type)
			? f.instance_type
			: DJEZZY_DEFAULT_INSTANCE_TYPE;

	const parameters: Record<string, unknown> = {
		InstanceName: {
			Type:    'String',
			Default: f.instance_name || 'ecs-instance'
		},
		HostName: {
			Type:    'String',
			Default: f.host_name || 'ecs-host'
		},
		InstanceType: {
			Type:    'String',
			Default: safeInstanceType,
			AllowedValues: [
				'ecs7k-c1m1.small',
				'ecs7k-c1m1.large',
				'ecs7k-c1m2.large',
				'ecs7k-c1m3.large',
				'ecs7k-c1m4.large',
				'ecs7k-c1m6.large',
				'ecs7k-c1m8.large',
				'ecs7k-c1m1.xlarge',
				'ecs7k-c1m2.xlarge',
				'ecs7k-c1m4.xlarge',
				'ecs7k-c1m6.xlarge',
				'ecs7k-c1m1.2xlarge',
				'ecs7k-c1m2.2xlarge',
				'ecs7k-c1m3.2xlarge',
				'ecs7k-c1m4.2xlarge',
				'ecs7k-c1m1.4xlarge',
				'ecs7k-c1m2.4xlarge',
				'ecs7k-c1m3.4xlarge',
				'ecs7k-c1m4.4xlarge',
				'ecs7k-c1m6.4xlarge',
				'ecs7k-c1m1.6xlarge',
				'ecs7k-c1m2.6xlarge',
				'ecs7k-c1m3.6xlarge',
				'ecs7k-c1m4.6xlarge',
				'ecs7k-c1m6.6xlarge',
				'ecs7k-c1m1.8xlarge',
				'ecs7k-c1m2.8xlarge',
				'ecs7k-c1m4.8xlarge',
				'ecs7k-c1m6.8xlarge',
				'ecs7k-c1m1.10xlarge',
				'ecs7k-c1m2.10xlarge',
				'ecs7k-c1m3.10xlarge',
				'ecs7k-c1m4.10xlarge',
				'ecs7k-c1m1.12xlarge',
				'ecs7k-c1m2.12xlarge',
				'ecs7k-c1m3.12xlarge',
				'ecs7k-c1m4.12xlarge',
				'ecs7k-c1m6.12xlarge',
				'ecs7k-c1m8.12xlarge'
			]
		},
		ImageId: {
			Type:    'String',
			Default: f.image_id || 'centos_7_9_x64_20G_alibase'
		},
		SystemDiskCategory: {
			Type:    'String',
			Default: f.system_disk_category || 'cloud_ssd',
			AllowedValues: ['cloud', 'cloud_ssd', 'cloud_essd']
		},
		SystemDiskSize: {
			Type:    'Number',
			Default: f.system_disk_size >= 40 ? f.system_disk_size : 40
		}
	};

	// Security group: on Djezzy classic network we can create it without VPC binding.
	const hasSg = hasCloudIdPrefix(f.security_group_id, 'sg-');
	parameters.SecurityGroupName = {
		Type: 'String',
		Default: f.security_group_ref?.sg_name || 'pfe-security-group'
	};
	parameters.SecurityGroupDescription = {
		Type: 'String',
		Default: 'Security group managed by InfraCode'
	};
	if (hasSg) {
		parameters.SecurityGroupId = {
			Type: 'String',
			Default: f.security_group_id
		};
	}

	// Subscription-only parameters
	if (isPrePaid) {
		parameters.PeriodUnit = { Type: 'String', Default: f.period_unit };
		parameters.Period     = { Type: 'Number', Default: f.period >= 1 ? f.period : 1 };
	}

	// Public IP bandwidth
	if (f.allocate_public_ip) {
		parameters.InternetMaxBandwidthOut = {
			Type:    'Number',
			Default: f.public_bandwidth >= 1 ? f.public_bandwidth : 5
		};
	}

	// Manual private IP assignment
	if (f.private_ip_mode === 'manual' && f.private_ip_address) {
		parameters.PrivateIpAddress = {
			Type:    'String',
			Default: f.private_ip_address
		};
	}

	// Password: Djezzy ROS rejects NoEcho+Default together.
	// Use Default (no NoEcho) when password is saved; NoEcho (no Default) when empty.
	if (f.login_method === 'Password') {
		parameters.Password = f.password
			? { Type: 'String', Default: f.password }
			: { Type: 'String', NoEcho: true };
	} else if (f.login_method === 'KeyPair') {
		parameters.KeyPairName = {
			Type:    'String',
			Default: f.key_pair_name || ''
		};
	}

	// Per-disk parameters
	f.data_disks.forEach((disk, i) => {
		const n = i + 1;
		parameters[`DataDisk${n}Category`] = { Type: 'String', Default: disk.category };
		parameters[`DataDisk${n}Size`]     = { Type: 'Number', Default: disk.size > 0 ? disk.size : 100 };
	});

	// ── Properties ────────────────────────────────────────────────────────────

	const properties: Record<string, unknown> = {
		InstanceName:       { Ref: 'InstanceName' },
		HostName:           { Ref: 'HostName' },
		InstanceType:       { Ref: 'InstanceType' },
		ImageId:            { Ref: 'ImageId' },
		// Djezzy ROS rejects InstanceChargeType/IoOptimized; omit these properties.
		SecurityGroupId:    hasSg ? { Ref: 'SecurityGroupId' } : { Ref: embeddedSgLogical },
		SystemDiskCategory: { Ref: 'SystemDiskCategory' },
		SystemDiskSize:     { Ref: 'SystemDiskSize' }
	};

	// Classic network: do not include VpcId/VSwitchId.

	// PrePaid-only billing fields
	if (isPrePaid) {
		properties.PeriodUnit = { Ref: 'PeriodUnit' };
		properties.Period     = { Ref: 'Period' };
		properties.AutoRenew  = f.auto_renew;
	}

	properties.AllocatePublicIP = f.allocate_public_ip;
	if (f.allocate_public_ip) {
		properties.InternetMaxBandwidthOut = { Ref: 'InternetMaxBandwidthOut' };
	}

	if (f.private_ip_mode === 'manual' && f.private_ip_address) {
		properties.PrivateIpAddress = { Ref: 'PrivateIpAddress' };
	}

	if (f.login_method === 'Password') {
		properties.Password = { Ref: 'Password' };
	} else if (f.login_method === 'KeyPair') {
		properties.KeyPairName = { Ref: 'KeyPairName' };
	}

	if (f.user_data_enabled && f.user_data.trim()) {
		properties.UserData = { 'Fn::Base64': f.user_data };
	}

	const validDisks = f.data_disks.filter((d) => d.size > 0);
	if (validDisks.length > 0) {
		properties.DiskMappings = validDisks.map((_, i) => ({
			Category: { Ref: `DataDisk${i + 1}Category` },
			Size:     { Ref: `DataDisk${i + 1}Size` }
		}));
	}

	const validTags = f.tags.filter((t) => t.key.trim());
	if (validTags.length > 0) {
		properties.Tags = validTags.map((t) => ({ Key: t.key, Value: t.value }));
	}

	// ── Outputs ───────────────────────────────────────────────────────────────

	const outputs: Record<string, unknown> = {
		InstanceId: { Value: { Ref: logicalName } },
		PrivateIp:  { Value: { 'Fn::GetAtt': [logicalName, 'PrivateIp'] } },
		HostName:   { Value: { 'Fn::GetAtt': [logicalName, 'HostName'] } }
	};
	if (f.allocate_public_ip) {
		outputs.PublicIp = { Value: { 'Fn::GetAtt': [logicalName, 'PublicIp'] } };
	}

	// ── Resources ─────────────────────────────────────────────────────────────

	const resources: Record<string, unknown> = {};

	// Create a SecurityGroup unless an existing `sg-...` id was provided.
	if (!hasSg) {
		resources[embeddedSgLogical] = {
			Type: 'ALIYUN::ECS::SecurityGroup',
			Properties: {
				SecurityGroupName: { Ref: 'SecurityGroupName' },
				Description:       { Ref: 'SecurityGroupDescription' }
			}
		};
	}

	resources[logicalName] = {
		Type:       'ALIYUN::ECS::Instance',
		Properties: properties,
		...(!hasSg ? { DependsOn: embeddedSgLogical } : {})
	};

	// ── Assemble template ─────────────────────────────────────────────────────
	const desc = f.template_description.trim() || `${f.template_name} — generated by InfraCode`;

	const template = {
		ROSTemplateFormatVersion: '2015-09-01',
		Description: desc,
		Parameters:  parameters,
		Resources:   resources,
		Outputs:     outputs
	};

	// Safety invariant: resource type must always be ALIYUN::ECS::Instance
	const serialized = JSON.stringify(template);
	if (!serialized.includes('"ALIYUN::ECS::Instance"')) {
		throw new Error('FATAL: ECS template generator produced an invalid resource type.');
	}
	if (serialized.includes('Compute::Resource') || serialized.includes('::Resource"')) {
		throw new Error('FATAL: ECS template contains a forbidden resource type pattern.');
	}

	return template;
}

// Convenience wrapper: returns the pretty-printed JSON string for display/storage
export function generateEcsJson(f: EcsFormState): string {
	return JSON.stringify(generateEcsTemplate(f), null, 2);
}
