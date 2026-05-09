import { FIXED_REGION_ID } from './cloud-region.js';
import { INSTANCE_TYPES } from './ecs-template.js';

export type EcsBillingType = 'PostPaid' | 'PrePaid';
export type EcsLoginType = 'password' | 'keypair';

export interface EcsDataDisk {
	category: string;
	size: number;
	iops?: number;
}

export interface EcsConfigModel {
	region: string;
	billing: {
		type: EcsBillingType;
		period?: number;
		autoRenew?: boolean;
	};
	instance: {
		type: string;
		imageId: string;
		systemDisk: {
			category: string;
			size: number;
		};
		dataDisks: EcsDataDisk[];
	};
	network: {
		vpcId: string;
		vswitchId: string;
		securityGroupId: string;
		publicIp: boolean;
	};
	security: {
		loginType: EcsLoginType;
		password?: string;
		keyPairName?: string;
	};
	advanced: {
		deploymentSetId?: string;
		securityHardening: boolean;
	};
}

export function normalizeEcsConfig(config: Record<string, unknown>): EcsConfigModel {
	const billingMethod = String(config.billing_method ?? 'PostPaid');
	const loginMethod = String(config.login_method ?? 'Password');
	const rawDisks = Array.isArray(config.data_disks) ? config.data_disks : [];

	const dataDisks: EcsDataDisk[] = rawDisks
		.map((disk) => {
			const d = (disk ?? {}) as Record<string, unknown>;
			const iops = Number(d.iops);
			return {
				category: String(d.category ?? 'cloud_essd'),
				size: Number(d.size ?? 100),
				...(Number.isFinite(iops) && iops > 0 ? { iops } : {})
			};
		})
		.filter((d) => d.size > 0)
		.slice(0, 16);

	// Djezzy Cloud only supports ECS7K instance types (ecs7k-*). If older templates
	// contain other families (ecs.c7.*, ecs.g7.*, ecs.s7-k-*), fallback safely.
	const allowed = new Set(INSTANCE_TYPES.filter((t) => t.family === 's7-k').map((t) => t.value));
	const defaultType = 'ecs7k-c1m1.large';
	const rawType = String(config.instance_type ?? defaultType);
	const safeType = allowed.has(rawType) ? rawType : defaultType;

	return {
		region: FIXED_REGION_ID,
		billing: {
			type: billingMethod === 'Subscription' || billingMethod === 'PrePaid' ? 'PrePaid' : 'PostPaid',
			period: Number(config.period ?? 1),
			autoRenew: Boolean(config.auto_renew)
		},
		instance: {
			type: safeType,
			imageId: String(config.image_id ?? 'centos_7_9_x64_20G_alibase'),
			systemDisk: {
				category: String(config.system_disk_category ?? 'cloud_essd'),
				size: Number(config.system_disk_size ?? 40)
			},
			dataDisks
		},
		network: {
			vpcId: String(config.vpc_logical_name ?? ''),
			vswitchId: String(config.vswitch_logical_name ?? ''),
			securityGroupId: String(config.security_group_logical_name ?? ''),
			publicIp: Boolean(config.allocate_public_ip)
		},
		security: {
			loginType: loginMethod === 'KeyPair' ? 'keypair' : 'password',
			password: String(config.password ?? ''),
			keyPairName: String(config.key_pair_name ?? '')
		},
		advanced: {
			deploymentSetId: String(config.deployment_set_id ?? ''),
			securityHardening: Boolean(config.security_hardening)
		}
	};
}

export function isStrongPassword(password: string): boolean {
	return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(password);
}
