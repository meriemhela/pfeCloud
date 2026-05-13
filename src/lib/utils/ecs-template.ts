// ─── Types ────────────────────────────────────────────────────────────────────

import type { VpcTemplateRef } from './vpc-template.js';
import type { SecurityGroupTemplateRef } from './security-group-template.js';
import type { VSwitchTemplateRef } from './vswitch-template.js';
import { FIXED_REGION_ID, FIXED_ZONE_ID } from './cloud-region.js';
import {
	DJEZZY_DEFAULT_OS_FAMILY,
	DJEZZY_DEFAULT_OS_IMAGE_ID,
	DJEZZY_DEFAULT_OS_VERSION_KEY
} from './djezzy-operating-systems.js';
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
	/** Catalog family key, e.g. `CentOS`, `Windows_Server`, `Alibaba_Cloud_Linux`. */
	os_family: string;
	/** Version branch key within the family, e.g. `7.9`, `2022`, `3.2104`. */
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

	/** ROS: VncPassword (exactly 8 characters). */
	vnc_password: string;
	/** ROS: AdminUser — non-root admin login name. */
	admin_user: string;
	/** ROS: AdminPassword — admin user password. */
	admin_password: string;

	// Advanced
	user_data_enabled: boolean;
	user_data: string;
	tags: EcsTag[];
}

// ─── Instance families & types ────────────────────────────────────────────────

/** Djezzy Cloud APSARA Stack — only `ecs.s7-k-*` shapes are valid for ROS ECS. */
export const INSTANCE_FAMILIES = [
	{ value: 's7-k', label: 's7-k — General Purpose (Djezzy Cloud APSARA Stack)' }
] as const;

export interface InstanceTypeInfo {
	/** Unique key for forms / `<select>` (suffix disambiguates duplicate catalog names). */
	value: string;
	/** Value sent to ROS / API (`ecs.s7-k-…`). */
	rosType: string;
	family: string;
	vcpu: number;
	memory: number;
	/** Approximate monthly price (DA), from Djezzy Cloud price list — indicative only. */
	priceDaMonth?: number;
}

/**
 * Djezzy Cloud ECS7K catalog (console IDs `ecs7k-*` → ROS `ecs.s7-k-*`).
 * Rows match the official spreadsheet; `#vcpu×GiB` in `value` distinguishes duplicate type names.
 */
const DJEZZY_INSTANCE_CATALOG_ROWS: ReadonlyArray<readonly [ecs7kId: string, vcpu: number, memoryGb: number, priceDa?: number]> = [
	['ecs7k-c1m1.small', 2, 2, 210],
	['ecs7k-c1m2.large', 2, 4, 435],
	['ecs7k-c1m3.large', 2, 6, 522],
	['ecs7k-c1m4.large', 2, 8, 774],
	['ecs7k-c1m6.large', 2, 12, 942],
	['ecs7k-c1m8.large', 2, 16, 1241],
	['ecs7k-c1m2.large', 4, 8, 1884],
	['ecs7k-c1m3.large', 4, 12, 2416],
	['ecs7k-c1m4.large', 4, 18, 3120],
	['ecs7k-c1m8.large', 4, 32, 4176],
	['ecs7k-c1m1.xlarge', 8, 8, 14160],
	['ecs7k-c1m2.xlarge', 8, 16, 17520],
	['ecs7k-c1m4.xlarge', 8, 32, 20855],
	['ecs7k-c1m6.xlarge', 8, 48, 24745],
	['ecs7k-c1m1.2xlarge', 12, 12, 21240],
	['ecs7k-c1m2.2xlarge', 12, 24, 26200],
	['ecs7k-c1m3.2xlarge', 12, 36, 31325],
	['ecs7k-c1m4.2xlarge', 12, 48, 38400],
	['ecs7k-c1m1.4xlarge', 16, 16, 28325],
	['ecs7k-c1m2.4xlarge', 16, 32, 35040],
	['ecs7k-c1m3.4xlarge', 16, 48, 41760],
	['ecs7k-c1m4.4xlarge', 16, 64, 52800],
	['ecs7k-c1m6.4xlarge', 16, 96, 61920],
	['ecs7k-c1m1.6xlarge', 24, 24, 42400],
	['ecs7k-c1m2.6xlarge', 24, 48, 52560],
	['ecs7k-c1m3.6xlarge', 24, 72, 62640],
	['ecs7k-c1m4.6xlarge', 24, 96, 72720],
	['ecs7k-c1m6.6xlarge', 24, 144, 92880],
	['ecs7k-c1m1.8xlarge', 32, 32, 51520],
	['ecs7k-c1m2.8xlarge', 32, 64, 70080],
	['ecs7k-c1m4.8xlarge', 32, 128, 95960],
	['ecs7k-c1m6.8xlarge', 32, 192, 123840],
	['ecs7k-c1m1.10xlarge', 40, 40, 70000],
	['ecs7k-c1m2.10xlarge', 40, 80, 90240],
	['ecs7k-c1m3.10xlarge', 40, 120, 104200],
	['ecs7k-c1m4.10xlarge', 40, 160, 122000],
	['ecs7k-c1m1.12xlarge', 48, 48, 84960],
	['ecs7k-c1m2.12xlarge', 48, 96, 103120],
	['ecs7k-c1m3.12xlarge', 48, 144, 125280],
	['ecs7k-c1m4.12xlarge', 48, 192, 145120],
	['ecs7k-c1m6.12xlarge', 48, 288, 185000],
	['ecs7k-c1m8.12xlarge', 48, 384, 226080]
];

function catalogRowToInstanceTypeInfo([ecs7kId, vcpu, memory, priceDa]: (typeof DJEZZY_INSTANCE_CATALOG_ROWS)[number]): InstanceTypeInfo {
	const id = ecs7kId.trim();
	const rosType = id.startsWith('ecs7k-') ? `ecs.s7-k-${id.slice('ecs7k-'.length)}` : id;
	return {
		value: `${rosType}#${vcpu}x${memory}`,
		rosType,
		family: 's7-k',
		vcpu,
		memory,
		...(priceDa != null ? { priceDaMonth: priceDa } : {})
	};
}

export const INSTANCE_TYPES: InstanceTypeInfo[] = DJEZZY_INSTANCE_CATALOG_ROWS.map(catalogRowToInstanceTypeInfo);

/** Recommended default on Djezzy APSARA Stack ROS. */
export const DJEZZY_DEFAULT_S7K_INSTANCE_TYPE = 'ecs.s7-k-c1m2.large';

/** Default `<select>` value (2 vCPU / 4 GB row for `ecs.s7-k-c1m2.large`). */
export function defaultDjezzyInstanceTypeFormValue(): string {
	return (
		INSTANCE_TYPES.find((t) => t.rosType === DJEZZY_DEFAULT_S7K_INSTANCE_TYPE && t.vcpu === 2 && t.memory === 4)?.value ??
		INSTANCE_TYPES[0]?.value ??
		`${DJEZZY_DEFAULT_S7K_INSTANCE_TYPE}#2x4`
	);
}

/** Older presets used non-catalog names; map to the closest confirmed ROS shape. */
const DJEZZY_INSTANCE_TYPE_ALIASES: Record<string, string> = {
	'ecs.s7-k-c2m4.large': 'ecs.s7-k-c1m2.large'
};

/** Normalizes deprecated `ecs7k-*` prefixes to valid `ecs.s7-k-*`. */
export function normalizeDjezzyInstanceTypeString(raw: string): string {
	const t = raw.trim();
	if (!t) return '';
	if (t.startsWith('ecs7k-')) return `ecs.s7-k-${t.slice('ecs7k-'.length)}`;
	const aliased = DJEZZY_INSTANCE_TYPE_ALIASES[t];
	if (aliased) return aliased;
	return t;
}

/** Strips `#2x4` style disambiguator from form `instance_type` values. */
export function stripDjezzyInstanceTypeFormSuffix(raw: string): string {
	const t = raw.trim();
	const i = t.indexOf('#');
	return i >= 0 ? t.slice(0, i) : t;
}

/** True if instance size is ≥8xlarge (capacity risk). */
export function isDjezzyHighRiskInstanceType(instanceType: string): boolean {
	const m = stripDjezzyInstanceTypeFormSuffix(instanceType).match(/\.(\d+)xlarge$/);
	if (!m) return false;
	return parseInt(m[1], 10) >= 8;
}

/** True if instance size is ≥12xlarge (high scarcity). */
export function isDjezzyVeryHighRiskInstanceType(instanceType: string): boolean {
	const m = stripDjezzyInstanceTypeFormSuffix(instanceType).match(/\.(\d+)xlarge$/);
	if (!m) return false;
	return parseInt(m[1], 10) >= 12;
}

/** ROS/API instance type: normalizes `ecs7k-*`, applies aliases, strips form `#vcpu×mem` suffix. */
export function resolveDjezzyS7kInstanceType(raw: string): string {
	const withoutSuffix = stripDjezzyInstanceTypeFormSuffix(raw);
	const normalized = normalizeDjezzyInstanceTypeString(withoutSuffix);
	if (!normalized) return DJEZZY_DEFAULT_S7K_INSTANCE_TYPE;
	if (/^ecs\.s7-k-[a-z0-9.-]+$/i.test(normalized)) return normalized;
	return DJEZZY_DEFAULT_S7K_INSTANCE_TYPE;
}

/** When `instance_type` is a bare ROS id (or legacy value), map it to a catalog `<select>` entry. */
export function coerceDjezzyInstanceTypeFormValue(raw: string): string {
	const t = raw.trim();
	if (INSTANCE_TYPES.some((x) => x.value === t)) return t;
	const ros = resolveDjezzyS7kInstanceType(t);
	const first = INSTANCE_TYPES.find((x) => x.rosType === ros);
	return first?.value ?? defaultDjezzyInstanceTypeFormValue();
}

// ─── Disk categories ──────────────────────────────────────────────────────────
//
// Djezzy APSARA Stack uses internal disk type codes (not Alibaba public `cloud_*` names).

export const DISK_CATEGORIES = [
	{ value: 'cloud_sperf', label: 'SSD — Standard SSD (cloud_sperf)' },
	{ value: 'cloud_pperf', label: 'Cloud — Basic Cloud Disk (cloud_pperf)' }
] as const;

export type DjezzyRosDiskCategory = 'cloud_pperf' | 'cloud_sperf';

/**
 * ROS Djezzy autorise entre autres `cloud_sperf` et `cloud_pperf` (pas les codes courts `sperf` / `pperf`).
 */
export function normalizeDjezzySystemDiskCategory(raw: string): DjezzyRosDiskCategory {
	const t = (raw || '').trim().toLowerCase();
	if (t === 'cloud_pperf' || t === 'pperf') return 'cloud_pperf';
	if (t === 'cloud_sperf' || t === 'sperf') return 'cloud_sperf';
	if (t === 'cloud' || t === 'cloud_efficiency') return 'cloud_pperf';
	if (t === 'cloud_ssd' || t === 'cloud_essd') return 'cloud_sperf';
	return 'cloud_sperf';
}

// ─── Defaults ─────────────────────────────────────────────────────────────────

export function defaultEcsForm(): EcsFormState {
	return {
		template_name:         'Elastic Compute Service',
		template_description:  '',
		resource_logical_name: 'EcsInstance',
		instance_name:         'pfe-ecs-instance',
		host_name:             'pfe-host',
		billing_method:        'PayAsYouGo',
		organization:          '',
		project:               '',
		period_unit:           'Month',
		period:                1,
		auto_renew:            false,
		instance_family:       's7-k',
		instance_type:         defaultDjezzyInstanceTypeFormValue(),
		quantity:              1,
		image_type:            'PublicImage',
		os_family:             DJEZZY_DEFAULT_OS_FAMILY,
		os_version:            DJEZZY_DEFAULT_OS_VERSION_KEY,
		image_id:              DJEZZY_DEFAULT_OS_IMAGE_ID,
		security_hardening:    false,
		system_disk_category:  'cloud_sperf',
		system_disk_size:      40,
		data_disks:            [],
		// ROS templates always embed VPC/VSwitch/SG (Approach 2); refs below are optional hints for CIDR defaults.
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
		vnc_password:          '',
		admin_user:            'djezzy-admin',
		admin_password:        '',
		user_data_enabled:     false,
		user_data:             '',
		tags:                  []
	};
}

/** Allowed non-alphanumeric symbols for Djezzy ECS instance login password (ROS validator). */
/** Underscore excluded: some APSARA/ROS paths miscount or reject it for instance login passwords. */
export const DJEZZY_INSTANCE_PASSWORD_SPECIAL_RE = /[!@$%^&*()\-=+]/;

/**
 * Normalizes the ECS instance login password so ROS CreateStack accepts it:
 * 8–30 chars; uppercase, lowercase, digit, and one allowed special character.
 * Unsupported symbols (e.g. `#`, quotes) are mapped to `!`.
 */
export function ensureDjezzyRosInstancePassword(raw: string): string {
	const fallback = 'Aa1!xYz9Mm';
	let p = String(raw ?? '')
		.replace(/[^\x21-\x7e]/g, '')
		.trim();

	// Redacted / placeholder values from consoles must never be sent as real passwords.
	if (/^\*+$/.test(p) || /^[•·]+$/.test(p)) return fallback;

	p = p.replace(/_/g, '!');
	p = p.replace(/[^A-Za-z0-9!@$%^&*()\-=+]/g, '!');

	if (!p) return fallback;

	if (!/[A-Z]/.test(p)) p += 'Z';
	if (!/[a-z]/.test(p)) p += 'a';
	if (!/[0-9]/.test(p)) p += '9';
	if (!DJEZZY_INSTANCE_PASSWORD_SPECIAL_RE.test(p)) p += '!';

	while (p.length < 8) p += 'x';
	if (p.length > 30) p = p.slice(0, 30);

	const ok =
		p.length >= 8 &&
		p.length <= 30 &&
		/[A-Z]/.test(p) &&
		/[a-z]/.test(p) &&
		/[0-9]/.test(p) &&
		DJEZZY_INSTANCE_PASSWORD_SPECIAL_RE.test(p);
	return ok ? p : fallback;
}

/** Form / server error message when the instance login password does not match Djezzy ROS rules. */
export function validateDjezzyInstancePasswordPolicy(pwd: string): string {
	const p = pwd.trim();
	if (!p) return '';
	if (/^\*+$/.test(p) || /^[•·]+$/.test(p)) {
		return 'Enter a real password (masked placeholders are not accepted).';
	}
	if (p.length < 8 || p.length > 30) return 'Must be 8–30 characters';
	if (!/[A-Z]/.test(p) || !/[a-z]/.test(p) || !/[0-9]/.test(p) || !DJEZZY_INSTANCE_PASSWORD_SPECIAL_RE.test(p)) {
		return 'Must include uppercase, lowercase, a digit, and a special character (!@$%^&*()-=+)';
	}
	if (/[^A-Za-z0-9!@$%^&*()\-=+]/.test(p)) {
		return 'Use only letters, digits, and allowed symbols (!@$%^&*()-=+). Underscore is not allowed.';
	}
	return '';
}

/** Client + server validation for VNC / admin bootstrap parameters. */
export function validateEcsVncAdminFields(f: EcsFormState): {
	vnc_password: string;
	admin_user: string;
	admin_password: string;
} {
	const vnc = (f.vnc_password ?? '').trim();
	const au = (f.admin_user ?? '').trim();
	const ap = f.admin_password ?? '';
	return {
		vnc_password: vnc.length !== 8 ? 'VNC password must be exactly 8 characters.' : '',
		admin_user: !au
			? 'Admin username is required.'
			: !/^[a-zA-Z0-9-]+$/.test(au)
				? 'Use only letters, digits, and hyphens (no spaces).'
				: '',
		admin_password: ap.length < 8 ? 'Admin password must be at least 8 characters.' : ''
	};
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function sanitizeLogicalName(name: string): string {
	const clean = name.replace(/[^A-Za-z0-9_]/g, '');
	return /^[A-Za-z]/.test(clean) ? clean : 'R' + clean;
}

/** Segment for ROS stack names (2–255 chars; letters, digits, _, -; must start with a letter — ensured via `pfe-` prefix). */
export function slugifyPfeStackSegment(raw: string): string {
	let s = (raw || '')
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.replace(/-{2,}/g, '-');
	if (!s) return '';
	if (/^[0-9]/.test(s)) s = `s-${s}`;
	return s.slice(0, 200);
}

/** Suggested stack name for Djezzy ROS console: `pfe-` + rôle dérivé du formulaire ECS. */
export function suggestPfeStackNameFromEcsForm(f: EcsFormState): string {
	for (const candidate of [f.template_name, f.resource_logical_name, f.instance_name]) {
		const slug = slugifyPfeStackSegment(candidate || '');
		if (slug.length > 0) return `pfe-${slug}`;
	}
	return 'pfe-ecs-stack';
}

// ─── ROS JSON Template Generator ─────────────────────────────────────────────
//
// Approach 2 — self-contained stack for Djezzy Cloud APSARA Stack:
// VPC → VSwitch → SecurityGroup → SecurityGroupIngress (SSH/HTTP/HTTPS) → ECS Instance.
// Logical IDs match ROS expectations: Vpc, VSwitch, SecurityGroup, SgRule*, EcsInstance (or custom).

const ROS_VPC_LOGICAL = 'Vpc';
const ROS_VSWITCH_LOGICAL = 'VSwitch';
const ROS_SG_LOGICAL = 'SecurityGroup';
const ROS_SG_RULE_SSH = 'SgRuleSSH';
const ROS_SG_RULE_HTTP = 'SgRuleHTTP';
const ROS_SG_RULE_HTTPS = 'SgRuleHTTPS';

export function generateEcsTemplate(f: EcsFormState): Record<string, unknown> {
	const logicalName = sanitizeLogicalName(f.resource_logical_name || 'EcsInstance') || 'EcsInstance';
	const isPrePaid = f.billing_method === 'Subscription';

	const instanceTypeDefault = resolveDjezzyS7kInstanceType(
		typeof f.instance_type === 'string' ? f.instance_type : ''
	);

	const vpcCidrDefault =
		f.vpc_ref?.vpc_cidr_block?.trim() || '10.27.0.0/16';
	const vswitchCidrDefault =
		f.vpc_ref?.vswitch_cidr_block?.trim() || '10.27.1.0/24';

	// ── Parameters (Djezzy mandatory core + optional extensions) ─────────────
	const parameters: Record<string, unknown> = {
		InstanceName: {
			Type: 'String',
			Default: f.instance_name || 'pfe-ecs-instance'
		},
		HostName: {
			Type: 'String',
			Default: f.host_name || 'pfe-host'
		},
		InstanceType: {
			Type: 'String',
			Default: instanceTypeDefault
		},
		ImageId: {
			Type: 'String',
			Default: (f.image_id ?? '').trim() || DJEZZY_DEFAULT_OS_IMAGE_ID
		},
		VpcCidrBlock: {
			Type: 'String',
			Default: vpcCidrDefault
		},
		VSwitchCidrBlock: {
			Type: 'String',
			Default: vswitchCidrDefault
		},
		SystemDiskCategory: {
			Type: 'String',
			Default: normalizeDjezzySystemDiskCategory(f.system_disk_category),
			AllowedValues: ['cloud_sperf', 'cloud_pperf']
		},
		SystemDiskSize: {
			Type: 'Number',
			Default: f.system_disk_size >= 40 ? f.system_disk_size : 40
		},
		Password: {
			Type: 'String',
			Default: ensureDjezzyRosInstancePassword(
				f.login_method === 'Password' ? (f.password ?? '') : 'Aa1!xYz9Mm'
			),
			// No NoEcho: some ROS consoles replace NoEcho defaults with a short mask (e.g. 5 chars), breaking CreateStack.
			MinLength: 8,
			MaxLength: 30,
			Description:
				'Instance login password: 8–30 characters; must include uppercase, lowercase, digit, and special (!@$%^&*()-=+).'
		},
		VncPassword: {
			Type: 'String',
			NoEcho: true,
			MinLength: 8,
			MaxLength: 8,
			Description: 'Mot de passe VNC (exactement 8 caractères)',
			Default: (f.vnc_password ?? '').trim()
		},
		AdminUser: {
			Type: 'String',
			Default: (f.admin_user ?? '').trim() || 'djezzy-admin',
			Description: "Nom de l'utilisateur administrateur non-root"
		},
		AdminPassword: {
			Type: 'String',
			NoEcho: true,
			Description: "Mot de passe de l'utilisateur administrateur",
			Default: f.admin_password ?? ''
		}
	};

	if (f.login_method === 'KeyPair') {
		parameters.KeyPairName = {
			Type: 'String',
			Default: f.key_pair_name || ''
		};
	}

	if (isPrePaid) {
		parameters.PeriodUnit = { Type: 'String', Default: f.period_unit };
		parameters.Period = { Type: 'Number', Default: f.period >= 1 ? f.period : 1 };
	}

	if (f.private_ip_mode === 'manual' && f.private_ip_address) {
		parameters.PrivateIpAddress = {
			Type: 'String',
			Default: f.private_ip_address
		};
	}

	f.data_disks.forEach((disk, i) => {
		const n = i + 1;
		parameters[`DataDisk${n}Category`] = {
			Type: 'String',
			Default: normalizeDjezzySystemDiskCategory(disk.category)
		};
		parameters[`DataDisk${n}Size`] = {
			Type: 'Number',
			Default: disk.size > 0 ? disk.size : 100
		};
	});

	// ── ECS instance properties ───────────────────────────────────────────────
	const properties: Record<string, unknown> = {
		InstanceName: { Ref: 'InstanceName' },
		HostName: { Ref: 'HostName' },
		InstanceType: { Ref: 'InstanceType' },
		ImageId: { Ref: 'ImageId' },
		ZoneId: FIXED_ZONE_ID,
		VpcId: { Ref: ROS_VPC_LOGICAL },
		VSwitchId: { Ref: ROS_VSWITCH_LOGICAL },
		SecurityGroupId: { Ref: ROS_SG_LOGICAL },
		SystemDiskCategory: { Ref: 'SystemDiskCategory' },
		SystemDiskSize: { Ref: 'SystemDiskSize' },
		AllocatePublicIP: false
	};

	if (f.private_ip_mode === 'manual' && f.private_ip_address) {
		properties.PrivateIpAddress = { Ref: 'PrivateIpAddress' };
	}

	if (f.login_method === 'KeyPair') {
		properties.KeyPairName = { Ref: 'KeyPairName' };
	} else {
		properties.Password = { Ref: 'Password' };
	}

	if (isPrePaid) {
		properties.PeriodUnit = { Ref: 'PeriodUnit' };
		properties.Period = { Ref: 'Period' };
		properties.AutoRenew = f.auto_renew;
	}

	const vncAdminScriptParts: unknown[] = [
		'#!/bin/bash\n',
		'useradd -m -s /bin/bash ',
		{ Ref: 'AdminUser' },
		'\n',
		"echo '",
		{ Ref: 'AdminUser' },
		':',
		{ Ref: 'AdminPassword' },
		"' | chpasswd\n",
		'usermod -aG wheel ',
		{ Ref: 'AdminUser' },
		'\n',
		"echo '",
		{ Ref: 'AdminUser' },
		" ALL=(ALL) NOPASSWD:ALL' >> /etc/sudoers\n",
		'mkdir -p /root/.vnc\n',
		"vncpasswd -f <<< '",
		{ Ref: 'VncPassword' },
		"' > /root/.vnc/passwd\n",
		'chmod 600 /root/.vnc/passwd\n'
	];
	const userDataJoinParts: unknown[] =
		f.user_data_enabled && f.user_data.trim().length > 0
			? [f.user_data.trim() + '\n', ...vncAdminScriptParts]
			: vncAdminScriptParts;
	properties.UserData = { 'Fn::Join': ['', userDataJoinParts] };

	const validDisks = f.data_disks.filter((d) => d.size > 0);
	if (validDisks.length > 0) {
		properties.DiskMappings = validDisks.map((_, i) => ({
			Category: { Ref: `DataDisk${i + 1}Category` },
			Size: { Ref: `DataDisk${i + 1}Size` }
		}));
	}

	const validTags = f.tags.filter((t) => t.key.trim());
	if (validTags.length > 0) {
		properties.Tags = validTags.map((t) => ({ Key: t.key, Value: t.value }));
	}

	// Djezzy APSARA ROS rejects `VncPassword` on ALIYUN::ECS::Instance (unknown property).
	// VNC bootstrap stays in UserData only; Parameters.VncPassword remains for Ref in Fn::Join.
	delete (properties as Record<string, unknown>).VncPassword;

	const ecsDependsOn: string[] = [
		ROS_VSWITCH_LOGICAL,
		ROS_SG_LOGICAL,
		ROS_SG_RULE_SSH,
		ROS_SG_RULE_HTTP,
		ROS_SG_RULE_HTTPS
	];

	// ── Resources (fixed order & DependsOn) ───────────────────────────────────
	const resources: Record<string, unknown> = {
		[ROS_VPC_LOGICAL]: {
			Type: 'ALIYUN::ECS::VPC',
			Properties: {
				CidrBlock: { Ref: 'VpcCidrBlock' },
				VpcName: 'pfe-vpc'
			}
		},
		[ROS_VSWITCH_LOGICAL]: {
			Type: 'ALIYUN::ECS::VSwitch',
			DependsOn: ROS_VPC_LOGICAL,
			Properties: {
				VpcId: { Ref: ROS_VPC_LOGICAL },
				CidrBlock: { Ref: 'VSwitchCidrBlock' },
				VSwitchName: 'pfe-vswitch',
				ZoneId: FIXED_ZONE_ID
			}
		},
		[ROS_SG_LOGICAL]: {
			Type: 'ALIYUN::ECS::SecurityGroup',
			DependsOn: ROS_VPC_LOGICAL,
			Properties: {
				VpcId: { Ref: ROS_VPC_LOGICAL },
				SecurityGroupName: 'pfe-sg',
				Description: 'Security group managed by InfraCode — PFE Djezzy'
			}
		},
		[ROS_SG_RULE_SSH]: {
			Type: 'ALIYUN::ECS::SecurityGroupIngress',
			DependsOn: ROS_SG_LOGICAL,
			Properties: {
				SecurityGroupId: { Ref: ROS_SG_LOGICAL },
				IpProtocol: 'tcp',
				PortRange: '22/22',
				SourceCidrIp: '0.0.0.0/0',
				NicType: 'intranet'
			}
		},
		[ROS_SG_RULE_HTTP]: {
			Type: 'ALIYUN::ECS::SecurityGroupIngress',
			DependsOn: ROS_SG_LOGICAL,
			Properties: {
				SecurityGroupId: { Ref: ROS_SG_LOGICAL },
				IpProtocol: 'tcp',
				PortRange: '80/80',
				SourceCidrIp: '0.0.0.0/0',
				NicType: 'intranet'
			}
		},
		[ROS_SG_RULE_HTTPS]: {
			Type: 'ALIYUN::ECS::SecurityGroupIngress',
			DependsOn: ROS_SG_LOGICAL,
			Properties: {
				SecurityGroupId: { Ref: ROS_SG_LOGICAL },
				IpProtocol: 'tcp',
				PortRange: '443/443',
				SourceCidrIp: '0.0.0.0/0',
				NicType: 'intranet'
			}
		},
		[logicalName]: {
			Type: 'ALIYUN::ECS::Instance',
			DependsOn: ecsDependsOn,
			Properties: properties
		}
	};

	// ── Outputs ─────────────────────────────────────────────────────────────
	const outputs: Record<string, unknown> = {
		InstanceId: { Value: { Ref: logicalName } },
		PrivateIp: { Value: { 'Fn::GetAtt': [logicalName, 'PrivateIp'] } },
		VpcId: { Value: { Ref: ROS_VPC_LOGICAL } },
		SecurityGroupId: { Value: { Ref: ROS_SG_LOGICAL } },
		HostName: { Value: { 'Fn::GetAtt': [logicalName, 'HostName'] } }
	};
	// ── Description ───────────────────────────────────────────────────────────
	const descBase = f.template_description.trim() || f.template_name.trim() || 'ECS stack';
	let desc = `${descBase} — generated by InfraCode`;
	const riskNotes: string[] = [];
	if (isDjezzyVeryHighRiskInstanceType(instanceTypeDefault)) {
		riskNotes.push(
			'Availability: ECS instance type is ≥12xlarge — capacity is often unavailable on Djezzy Cloud APSARA Stack; prefer a smaller shape if deployment fails.'
		);
	} else if (isDjezzyHighRiskInstanceType(instanceTypeDefault)) {
		riskNotes.push(
			'Availability: ECS instance type is ≥8xlarge — capacity is not guaranteed on Djezzy Cloud APSARA Stack.'
		);
	}
	if (riskNotes.length > 0) {
		desc = desc ? `${desc} ${riskNotes.join(' ')}` : riskNotes.join(' ');
	}

	const template = {
		ROSTemplateFormatVersion: '2015-09-01',
		Description: desc,
		Metadata: {
			InfraCode: {
				Region: FIXED_REGION_ID,
				ZoneId: FIXED_ZONE_ID,
				Organization: 'Cloud Solution test',
				ResourceSet: 'ResourceSet(Cloud Solution test)',
				SuggestedStackName: suggestPfeStackNameFromEcsForm(f)
			}
		},
		Parameters: parameters,
		Resources: resources,
		Outputs: outputs
	};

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
