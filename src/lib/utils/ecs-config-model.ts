import { FIXED_REGION_ID } from './cloud-region.js';
import {
	DJEZZY_DEFAULT_S7K_INSTANCE_TYPE,
	normalizeDjezzySystemDiskCategory,
	resolveDjezzyS7kInstanceType
} from './ecs-template.js';
import { DJEZZY_DEFAULT_OS_IMAGE_ID } from './djezzy-operating-systems.js';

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
				category: normalizeDjezzySystemDiskCategory(String(d.category ?? 'cloud_sperf')),
				size: Number(d.size ?? 100),
				...(Number.isFinite(iops) && iops > 0 ? { iops } : {})
			};
		})
		.filter((d) => d.size > 0)
		.slice(0, 16);

	const safeType = resolveDjezzyS7kInstanceType(
		String(config.instance_type ?? DJEZZY_DEFAULT_S7K_INSTANCE_TYPE)
	);

	return {
		region: FIXED_REGION_ID,
		billing: {
			type: billingMethod === 'Subscription' || billingMethod === 'PrePaid' ? 'PrePaid' : 'PostPaid',
			period: Number(config.period ?? 1),
			autoRenew: Boolean(config.auto_renew)
		},
		instance: {
			type: safeType,
			imageId: String(config.image_id ?? '').trim() || DJEZZY_DEFAULT_OS_IMAGE_ID,
			systemDisk: {
				category: normalizeDjezzySystemDiskCategory(String(config.system_disk_category ?? 'cloud_sperf')),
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
