import { FIXED_REGION_ID, FIXED_ZONE_ID } from './cloud-region.js';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface VpcTag {
	key: string;
	value: string;
}

/** Summary of a saved VPC template — used in the ECS form's network selector. */
export interface VpcTemplateSummary {
	id: string;
	name: string;
	vpc_name: string;
	vpc_cidr_block: string;
	resource_logical_name: string;
	organization: string;
	resource_set: string;
	region: string;
	create_vswitch: boolean;
	vswitch_name: string;
	vswitch_cidr_block: string;
	vswitch_logical_name: string;
}

/** Reference embedded into an ECS form state when using "complete architecture" mode. */
export interface VpcTemplateRef {
	template_id: string;
	template_name: string;
	vpc_logical_name: string;
	vpc_name: string;
	vpc_cidr_block: string;
	create_vswitch: boolean;
	vswitch_logical_name: string;
	vswitch_name: string;
	vswitch_cidr_block: string;
}

export interface VpcFormState {
	// General
	template_name:         string;
	template_description:  string;
	resource_logical_name: string;
	vpc_name:              string;

	// Area
	organization:  string;
	resource_set:  string;
	region:        string;

	// Basic Settings
	cidr_mode:       'recommended' | 'custom';
	vpc_cidr_block:  string;
	enable_ipv6:     boolean;
	vpc_description: string;

	// VSwitch
	create_vswitch:       boolean;
	vswitch_logical_name: string;
	vswitch_name:         string;
	zone_id:              string;
	vswitch_cidr_block:   string;

	// Tags
	tags: VpcTag[];
}

// ─── CIDR helpers ─────────────────────────────────────────────────────────────

/**
 * Generate a seed from the current timestamp (1–254).
 * Used client-side when no numeric ID is available.
 */
export function generateFallbackSeed(): number {
	return (Math.floor(Date.now() / 1000) % 254) + 1;
}

/**
 * Given a numeric seed (1–254), produce suggested VPC and VSwitch CIDRs.
 *
 * seed = 17  →  vpc: 10.17.0.0/16  vswitch: 10.17.1.0/24
 * seed = 42  →  vpc: 10.42.0.0/16  vswitch: 10.42.1.0/24
 *
 * CAUTION: reduces collision risk between InfraCode templates but does NOT
 * guarantee the range is unused in an existing Djezzy Cloud account.
 */
export function generateSuggestedCidr(seed: number): { vpc: string; vswitch: string } {
	const second = ((seed - 1) % 254) + 1;
	return {
		vpc:     `10.${second}.0.0/16`,
		vswitch: `10.${second}.1.0/24`
	};
}

/** Returns true if the string is a well-formed IPv4 CIDR (/8 – /30). */
export function isValidCidr(cidr: string): boolean {
	if (!cidr) return false;
	const m = cidr.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/);
	if (!m) return false;
	const [, a, b, c, d, p] = m.map(Number);
	return [a, b, c, d].every((o) => o >= 0 && o <= 255) && p >= 8 && p <= 30;
}

/** Returns true if `inner` CIDR is fully contained within `outer` CIDR. */
export function isCidrContained(inner: string, outer: string): boolean {
	try {
		const toInt = (ip: string): number => {
			const [a, b, c, d] = ip.split('.').map(Number);
			return (((a << 24) | (b << 16) | (c << 8) | d) >>> 0);
		};
		const [outerIp, outerPfxStr] = outer.split('/');
		const [innerIp, innerPfxStr] = inner.split('/');
		const outerPfx = parseInt(outerPfxStr, 10);
		const innerPfx = parseInt(innerPfxStr, 10);
		if (innerPfx <= outerPfx) return false;
		const mask = outerPfx === 0 ? 0 : (0xffffffff << (32 - outerPfx)) >>> 0;
		return (toInt(outerIp) & mask) === (toInt(innerIp) & mask);
	} catch {
		return false;
	}
}

export function sanitizeVpcLogicalName(name: string): string {
	const clean = name.replace(/[^A-Za-z0-9_]/g, '');
	return /^[A-Za-z]/.test(clean) ? clean : 'V' + clean;
}

// ─── Defaults ─────────────────────────────────────────────────────────────────

export function defaultVpcForm(): VpcFormState {
	const suggested = generateSuggestedCidr(generateFallbackSeed());
	return {
		template_name:         'Virtual Private Cloud',
		template_description:  'ROS template to create a VPC and VSwitch on Djezzy Cloud.',
		resource_logical_name: 'Vpc',
		vpc_name:              'pfe-vpc-test',
		organization:          'Cloud Solution test',
		resource_set:          'ResourceSet(Cloud Solution test)',
		// Region (NOT zone). Zone is stored separately in zone_id.
		region:                FIXED_REGION_ID,
		cidr_mode:             'recommended',
		vpc_cidr_block:        suggested.vpc,
		enable_ipv6:           false,
		vpc_description:       'VPC for PFE test environment',
		create_vswitch:        true,
		vswitch_logical_name:  'VSwitch',
		vswitch_name:          'pfe-vswitch-test',
		zone_id:               FIXED_ZONE_ID,
		vswitch_cidr_block:    suggested.vswitch,
		tags: [
			{ key: 'project',     value: 'pfe' },
			{ key: 'environment', value: 'test' }
		]
	};
}

// ─── ROS JSON Template Generator ─────────────────────────────────────────────
//
// Generates a valid ALIYUN::ECS::VPC (and optionally ALIYUN::ECS::VSwitch) template.
// All mutable fields are declared as Parameters and referenced via { "Ref": "..." }.

export function generateVpcTemplate(f: VpcFormState): Record<string, unknown> {
	const vpcLogical     = sanitizeVpcLogicalName(f.resource_logical_name  || 'Vpc')     || 'Vpc';
	const vswitchLogical = sanitizeVpcLogicalName(f.vswitch_logical_name   || 'VSwitch') || 'VSwitch';

	// ── Parameters ────────────────────────────────────────────────────────────
	const parameters: Record<string, unknown> = {
		VpcName: {
			Type:    'String',
			Default: f.vpc_name || 'pfe-vpc-test'
		},
		VpcCidrBlock: {
			Type:    'String',
			Default: f.vpc_cidr_block || '10.1.0.0/16'
		},
		EnableIpv6: {
			Type:    'Boolean',
			Default: f.enable_ipv6
		},
		VpcDescription: {
			Type:    'String',
			Default: f.vpc_description || ''
		}
	};

	if (f.create_vswitch) {
		parameters.VSwitchName      = { Type: 'String', Default: f.vswitch_name     || 'pfe-vswitch-test' };
		parameters.ZoneId           = { Type: 'String', Default: f.zone_id          || FIXED_ZONE_ID };
		parameters.VSwitchCidrBlock = { Type: 'String', Default: f.vswitch_cidr_block || '10.1.1.0/24' };
	}

	// ── VPC Properties ────────────────────────────────────────────────────────
	const vpcProperties: Record<string, unknown> = {
		VpcName:     { Ref: 'VpcName' },
		CidrBlock:   { Ref: 'VpcCidrBlock' },
		EnableIpv6:  { Ref: 'EnableIpv6' },
		Description: { Ref: 'VpcDescription' }
	};

	const validTags = f.tags.filter((t) => t.key.trim());
	if (validTags.length > 0) {
		vpcProperties.Tags = validTags.map((t) => ({ Key: t.key, Value: t.value }));
	}

	// ── Resources ─────────────────────────────────────────────────────────────
	const resources: Record<string, unknown> = {
		[vpcLogical]: {
			Type:       'ALIYUN::ECS::VPC',
			Properties: vpcProperties
		}
	};

	if (f.create_vswitch) {
		resources[vswitchLogical] = {
			Type: 'ALIYUN::ECS::VSwitch',
			Properties: {
				VpcId:       { Ref: vpcLogical },
				ZoneId:      { Ref: 'ZoneId' },
				CidrBlock:   { Ref: 'VSwitchCidrBlock' },
				VSwitchName: { Ref: 'VSwitchName' }
			},
			DependsOn: vpcLogical
		};
	}

	// ── Outputs ───────────────────────────────────────────────────────────────
	const outputs: Record<string, unknown> = {
		VpcId: { Value: { Ref: vpcLogical } }
	};
	if (f.create_vswitch) {
		outputs.VSwitchId = { Value: { Ref: vswitchLogical } };
	}

	// ── Assemble ──────────────────────────────────────────────────────────────
	const desc = f.template_description.trim() || `${f.template_name} — generated by InfraCode`;

	const template = {
		ROSTemplateFormatVersion: '2015-09-01',
		Description:  desc,
		Parameters:   parameters,
		Resources:    resources,
		Outputs:      outputs
	};

	// Safety invariant: only ALIYUN::ECS::VPC and ALIYUN::ECS::VSwitch are allowed
	const serialized = JSON.stringify(template);
	if (
		serialized.includes('"ALIYUN::Network::') ||
		serialized.includes('"ALIYUN::VPC::')     ||
		serialized.includes('"ALIYUN::Compute::')
	) {
		throw new Error('FATAL: VPC template generator produced a forbidden resource type.');
	}
	if (!serialized.includes('"ALIYUN::ECS::VPC"')) {
		throw new Error('FATAL: VPC template does not contain ALIYUN::ECS::VPC.');
	}

	return template;
}

/** Convenience wrapper: returns the pretty-printed JSON string for display/storage. */
export function generateVpcJson(f: VpcFormState): string {
	return JSON.stringify(generateVpcTemplate(f), null, 2);
}
