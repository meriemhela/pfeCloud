/**
 * ROS template generator for Architecture Stacks.
 *
 * Resources are inlined in `Resources`; deployment metadata uses `Parameters`
 * for `ResourceSet` and suggested `StackName` (Djezzy ROS console).
 *
 * ROS type verification status:
 *   ✓ ALIYUN::ECS::VPC             — verified
 *   ✓ ALIYUN::ECS::VSwitch         — verified
 *   ✓ ALIYUN::ECS::SecurityGroup   — verified
 *   ✓ ALIYUN::ECS::Instance        — verified
 *   ? ALIYUN::SLB::LoadBalancer    — TODO: verify on Djezzy Cloud
 *   ? ALIYUN::VPC::EIP             — TODO: may be ALIYUN::ECS::EIP
 *   ? ALIYUN::VPC::NatGateway      — TODO: verify on Djezzy Cloud
 *   ? ALIYUN::NAS::FileSystem      — TODO: verify on Djezzy Cloud
 *   ? ALIYUN::RDS::DBInstance      — TODO: verify on Djezzy Cloud
 */

import type { StackComponent, ArchitectureStack } from './stack-builder.js';
import { getSortedComponents } from './stack-builder.js';
import { normalizeEcsConfig } from './ecs-config-model.js';
import { FIXED_REGION_ID, FIXED_ZONE_ID } from './cloud-region.js';
import {
	isDjezzyHighRiskInstanceType,
	isDjezzyVeryHighRiskInstanceType,
	slugifyPfeStackSegment
} from './ecs-template.js';

function suggestPfeStackNameFromArchitectureStack(stack: ArchitectureStack): string {
	const slug = slugifyPfeStackSegment(stack.name || '');
	if (slug) return `pfe-${slug}`;
	const presetSlug = slugifyPfeStackSegment(stack.presetId || '');
	if (presetSlug) return `pfe-${presetSlug}`;
	return 'pfe-architecture-stack';
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

function ref(logicalName: string): { Ref: string } {
	return { Ref: logicalName };
}

function getAttr(logicalName: string, attr: string): { 'Fn::GetAtt': [string, string] } {
	return { 'Fn::GetAtt': [logicalName, attr] };
}

function str(v: unknown, fallback: string): string {
	return v !== undefined && v !== '' ? String(v) : fallback;
}

function num(v: unknown, fallback: number): number {
	const n = Number(v);
	return isNaN(n) ? fallback : n;
}

function bool(v: unknown, fallback: boolean): boolean {
	if (v === undefined) return fallback;
	if (typeof v === 'boolean') return v;
	return String(v) === 'true';
}

// ─── Per-resource generators ──────────────────────────────────────────────────

function generateVpcResource(c: StackComponent) {
	return {
		Type: 'ALIYUN::ECS::VPC',
		Properties: {
			VpcName:   str(c.config.vpc_name, 'pfe-vpc'),
			CidrBlock: str(c.config.cidr_block, '10.0.0.0/16')
		}
	};
}

function generateVSwitchResource(c: StackComponent, vpc: StackComponent | undefined) {
	return {
		Type: 'ALIYUN::ECS::VSwitch',
		...(vpc ? { DependsOn: vpc.logicalName } : {}),
		Properties: {
			...(vpc ? { VpcId: ref(vpc.logicalName) } : {}),
			ZoneId:       str(c.config.zone_id, FIXED_ZONE_ID),
			CidrBlock:    str(c.config.cidr_block, '10.0.1.0/24'),
			VSwitchName:  str(c.config.vswitch_name, 'pfe-vswitch')
		}
	};
}

function generateSecurityGroupResource(c: StackComponent, vpc: StackComponent | undefined) {
	return {
		Type: 'ALIYUN::ECS::SecurityGroup',
		...(vpc ? { DependsOn: vpc.logicalName } : {}),
		Properties: {
			...(vpc ? { VpcId: ref(vpc.logicalName) } : {}),
			SecurityGroupName: str(c.config.sg_name, 'pfe-sg'),
			Description:       str(c.config.description, 'Security group managed by InfraCode')
		}
	};
}

function generateEcsResource(
	c: StackComponent,
	allComponents: StackComponent[]
) {
	const dependsOn: string[] = [];
	const model = normalizeEcsConfig(c.config);
	const selectedVpc =
		allComponents.find((item) => item.type === 'VPC' && item.logicalName === model.network.vpcId) ??
		allComponents.find((item) => item.type === 'VPC');
	const selectedVswitch =
		allComponents.find((item) => item.type === 'VSwitch' && item.logicalName === model.network.vswitchId) ??
		allComponents.find((item) => item.type === 'VSwitch');
	const selectedSg =
		allComponents.find((item) => item.type === 'SecurityGroup' && item.logicalName === model.network.securityGroupId) ??
		allComponents.find((item) => item.type === 'SecurityGroup');
	if (selectedVswitch) dependsOn.push(selectedVswitch.logicalName);
	if (selectedSg) dependsOn.push(selectedSg.logicalName);

	const isPrePaid = model.billing.type === 'PrePaid';

	return {
		Type: 'ALIYUN::ECS::Instance',
		...(dependsOn.length === 1
			? { DependsOn: dependsOn[0] }
			: dependsOn.length > 1
			? { DependsOn: dependsOn }
			: {}),
		Properties: {
			InstanceName:       str(c.config.instance_name, 'ecs-instance'),
			HostName:           str(c.config.host_name, 'ecs-host'),
			InstanceChargeType: isPrePaid ? 'PrePaid' : 'PostPaid',
			InstanceType:       model.instance.type,
			ImageId:            model.instance.imageId,
			...(selectedVpc ? { VpcId: ref(selectedVpc.logicalName) } : {}),
			...(selectedVswitch ? { VSwitchId: ref(selectedVswitch.logicalName) } : {}),
			...(selectedSg ? { SecurityGroupId: ref(selectedSg.logicalName) } : {}),
			SystemDiskCategory: model.instance.systemDisk.category,
			SystemDiskSize:     model.instance.systemDisk.size,
			InternetMaxBandwidthOut: model.network.publicIp ? num(c.config.public_bandwidth, 5) : 0,
			...(model.instance.dataDisks.length > 0
				? {
					DataDisk: model.instance.dataDisks.map((disk) => ({
						Category: disk.category,
						Size: disk.size,
						...(disk.iops ? { IOPS: disk.iops } : {})
					}))
				}
				: {}),
			...(isPrePaid ? {
				Period:     num(c.config.period, 1),
				AutoRenew:  bool(c.config.auto_renew, false)
			} : {})
		}
	};
}

// TODO: verify ALIYUN::SLB::LoadBalancer ROS type on Djezzy Cloud
function generateSlbResource(c: StackComponent) {
	return {
		Type: 'ALIYUN::SLB::LoadBalancer', // TODO: verify
		Properties: {
			LoadBalancerName: str(c.config.slb_name, 'pfe-slb'),
			AddressType:      str(c.config.address_type, 'internet'),
			LoadBalancerSpec: str(c.config.slb_spec, 'slb.s1.small')
		}
	};
}

// ALIYUN::VPC::EIP allocates a new public IP automatically.
// No IpAddress property — the IP is assigned by ROS after creation.
// Ref: https://www.alibabacloud.com/help/en/ros/developer-reference/aliyun-vpc-eip
function generateEipResource(c: StackComponent) {
	return {
		Type: 'ALIYUN::VPC::EIP',
		Properties: {
			Name:               str(c.config.eip_name, 'pfe-eip'),
			Bandwidth:          num(c.config.bandwidth, 5),
			InternetChargeType: str(c.config.internet_charge_type, 'PayByBandwidth')
		}
	};
}

// TODO: verify ALIYUN::VPC::NatGateway ROS type on Djezzy Cloud
function generateNatGatewayResource(
	c: StackComponent,
	vpc: StackComponent | undefined,
	vswitch: StackComponent | undefined
) {
	const dependsOn: string[] = [];
	if (vswitch) dependsOn.push(vswitch.logicalName);

	return {
		Type: 'ALIYUN::VPC::NatGateway', // TODO: verify
		...(dependsOn.length ? { DependsOn: dependsOn[0] } : {}),
		Properties: {
			...(vpc     ? { VpcId:      ref(vpc.logicalName)     } : {}),
			...(vswitch ? { VSwitchId:  ref(vswitch.logicalName) } : {}),
			NatGatewayName: str(c.config.nat_gateway_name, 'pfe-nat'),
			Spec:           str(c.config.spec, 'Small')
		}
	};
}

// TODO: verify ALIYUN::NAS::FileSystem ROS type on Djezzy Cloud
function generateNasResource(c: StackComponent) {
	return {
		Type: 'ALIYUN::NAS::FileSystem', // TODO: verify
		Properties: {
			ProtocolType: str(c.config.protocol_type, 'NFS'),
			StorageType:  str(c.config.storage_type, 'Performance')
		}
	};
}

// TODO: verify ALIYUN::RDS::DBInstance ROS type on Djezzy Cloud
function generateRdsResource(
	c: StackComponent,
	vpc: StackComponent | undefined,
	vswitch: StackComponent | undefined
) {
	return {
		Type: 'ALIYUN::RDS::DBInstance', // TODO: verify
		Properties: {
			DBInstanceDescription: str(c.config.db_instance_name, 'pfe-rds'),
			Engine:                str(c.config.engine, 'MySQL'),
			EngineVersion:         str(c.config.engine_version, '8.0'),
			DBInstanceClass:       str(c.config.db_instance_class, 'rds.mysql.s2.large'),
			...(vpc     ? { VpcId:      ref(vpc.logicalName)     } : {}),
			...(vswitch ? { VSwitchId:  ref(vswitch.logicalName) } : {})
		}
	};
}

// ─── Main generator ───────────────────────────────────────────────────────────

/**
 * Generates a single ROS template for the entire stack.
 *
 * Resources are ordered by dependency (VPC → VSwitch → SG → ECS → …).
 * All cross-resource references use { "Ref": "LogicalName" } so the template
 * is self-contained and can be uploaded directly to Djezzy Cloud ROS.
 */
export function generateStackRosTemplate(stack: ArchitectureStack): Record<string, unknown> {
	const sorted  = getSortedComponents(stack);
	const vpc     = sorted.find((c) => c.type === 'VPC');
	const vswitch = sorted.find((c) => c.type === 'VSwitch');

	const resources: Record<string, unknown>         = {};
	const outputs:   Record<string, unknown>         = {};

	for (const comp of sorted) {
		let resource: Record<string, unknown> | null = null;

		switch (comp.type) {
			case 'VPC':
				resource = generateVpcResource(comp);
				outputs[`${comp.logicalName}Id`] = { Value: ref(comp.logicalName) };
				break;

			case 'VSwitch':
				resource = generateVSwitchResource(comp, vpc);
				outputs[`${comp.logicalName}Id`] = { Value: ref(comp.logicalName) };
				break;

			case 'SecurityGroup':
				resource = generateSecurityGroupResource(comp, vpc);
				outputs[`${comp.logicalName}Id`] = { Value: ref(comp.logicalName) };
				break;

			case 'ECS':
				resource = generateEcsResource(comp, sorted);
				outputs[`${comp.logicalName}Id`]        = { Value: ref(comp.logicalName) };
				outputs[`${comp.logicalName}PrivateIp`] = { Value: getAttr(comp.logicalName, 'PrivateIp') };
				break;

			case 'SLB':
				resource = generateSlbResource(comp);
				outputs[`${comp.logicalName}Id`] = { Value: ref(comp.logicalName) };
				break;

			case 'EIP':
				resource = generateEipResource(comp);
				// AllocationId is needed to associate the EIP with NAT Gateway or SLB
				outputs[`${comp.logicalName}AllocationId`] = { Value: getAttr(comp.logicalName, 'AllocationId') };
				// EipAddress is the auto-assigned public IP — never user-provided
				outputs[`${comp.logicalName}Address`]      = { Value: getAttr(comp.logicalName, 'EipAddress') };
				break;

			case 'NATGateway':
				resource = generateNatGatewayResource(comp, vpc, vswitch);
				outputs[`${comp.logicalName}Id`] = { Value: ref(comp.logicalName) };
				break;

			case 'NAS':
				resource = generateNasResource(comp);
				outputs[`${comp.logicalName}Id`] = { Value: ref(comp.logicalName) };
				break;

			case 'RDS':
				resource = generateRdsResource(comp, vpc, vswitch);
				outputs[`${comp.logicalName}Id`] = { Value: ref(comp.logicalName) };
				break;

			default: {
				// No verified ROS generator for this type — include a TODO placeholder
				const safeProps = Object.fromEntries(
					Object.entries(comp.config).filter(([k]) => k !== '_ros_todo')
				);
				resource = {
					Type: `TODO::${comp.type}::Resource`,
					Properties: safeProps
				};
				break;
			}
		}

		if (resource) {
			resources[comp.logicalName] = resource;
		}
	}

	// Safety invariant: no generated resource type should contain "Compute::Resource"
	const serialized = JSON.stringify(resources);
	if (serialized.includes('::Resource"') && !serialized.includes('TODO::')) {
		throw new Error('FATAL: stack generator produced a forbidden resource type pattern.');
	}

	let ecsRiskLevel = 0;
	for (const comp of sorted) {
		if (comp.type !== 'ECS') continue;
		const t = normalizeEcsConfig(comp.config).instance.type;
		if (isDjezzyVeryHighRiskInstanceType(t)) ecsRiskLevel = Math.max(ecsRiskLevel, 2);
		else if (isDjezzyHighRiskInstanceType(t)) ecsRiskLevel = Math.max(ecsRiskLevel, 1);
	}

	let description = `${stack.name} — generated by InfraCode Stack Builder (${FIXED_REGION_ID})`;
	if (ecsRiskLevel === 2) {
		description +=
			' Availability: stack includes ECS ≥12xlarge — scarce capacity on Djezzy APSARA Stack; prefer smaller shapes if deployment fails.';
	} else if (ecsRiskLevel === 1) {
		description +=
			' Availability: stack includes ECS ≥8xlarge — capacity is not guaranteed on Djezzy APSARA Stack.';
	}

	return {
		ROSTemplateFormatVersion: '2015-09-01',
		Description: description,
		Parameters: {
			ResourceSet: {
				Type: 'String',
				Default: 'ResourceSet(Cloud Solution test)'
			},
			StackName: {
				Type: 'String',
				Default: suggestPfeStackNameFromArchitectureStack(stack)
			}
		},
		Resources: resources,
		Outputs: outputs
	};
}

/** Pretty-printed JSON string of the stack ROS template. */
export function generateStackRosJson(stack: ArchitectureStack): string {
	return JSON.stringify(generateStackRosTemplate(stack), null, 2);
}
