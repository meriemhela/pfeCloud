import type { ServiceType } from './serviceDependencies.js';
import { FIXED_REGION_ID, FIXED_ZONE_ID } from '../utils/cloud-region.js';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PresetComponent {
	type: ServiceType;
	logicalName: string;
	displayName: string;
	required: boolean;
	defaultConfig: Record<string, unknown>;
	countIndex?: number;
}

export interface ArchitecturePreset {
	id: string;
	name: string;
	description: string;
	category: string;
	icon: string;
	features: string[];
	components: PresetComponent[];
	/** Component types the user can scale (add/remove multiples). */
	scalableTypes: ServiceType[];
	/** Optional component types the user can add to the stack. */
	optionalTypes: ServiceType[];
}

// ─── Default configs per service type ─────────────────────────────────────────

export const DEFAULT_CONFIGS: Record<ServiceType, Record<string, unknown>> = {
	VPC: {
		vpc_name:   'pfe-vpc',
		cidr_block: '10.0.0.0/16',
		region:     FIXED_REGION_ID
	},
	VSwitch: {
		vswitch_name: 'pfe-vswitch',
		cidr_block:   '10.0.1.0/24',
		zone_id:      FIXED_ZONE_ID
	},
	SecurityGroup: {
		sg_name:     'pfe-sg',
		description: 'Security group managed by InfraCode'
	},
	ECS: {
		region:               FIXED_REGION_ID,
		instance_name:        'pfe-ecs-instance',
		host_name:            'pfe-host',
		billing_method:       'PostPaid',
		period:               1,
		auto_renew:           false,
		instance_type:        'ecs.s7-k-c1m2.large#2x4',
		os_family:            'CentOS',
		os_version:           '7.9',
		image_id:             'centos_7_9_x86_64_20G_alibase_20240802.vhd',
		system_disk_category: 'cloud_sperf',
		system_disk_size:     40,
		data_disks:           [],
		vpc_logical_name:     'Vpc',
		vswitch_logical_name: 'WebVSwitch',
		security_group_logical_name: 'WebSecurityGroup',
		login_method:         'Password',
		key_pair_name:        '',
		deployment_set_id:    '',
		security_hardening:   false,
		allocate_public_ip:   false
	},
	SLB: {
		slb_name:     'pfe-slb',
		address_type: 'internet',
		// TODO: verify ROS type ALIYUN::SLB::LoadBalancer for Djezzy Cloud
		_ros_todo:    true
	},
	EIP: {
		eip_name:             'pfe-eip',
		bandwidth:            5,
		internet_charge_type: 'PayByBandwidth'
	},
	NATGateway: {
		nat_gateway_name: 'pfe-nat',
		spec:             'Small',
		// TODO: verify ROS type ALIYUN::VPC::NatGateway for Djezzy Cloud
		_ros_todo: true
	},
	NAS: {
		file_system_name:    'pfe-nas',
		storage_type:        'Performance',
		protocol_type:       'NFS',
		// TODO: verify ROS type ALIYUN::NAS::FileSystem for Djezzy Cloud
		_ros_todo: true
	},
	RDS: {
		db_instance_name:  'pfe-rds',
		engine:            'MySQL',
		engine_version:    '8.0',
		db_instance_class: 'rds.mysql.s2.large',
		// TODO: verify ROS type ALIYUN::RDS::DBInstance for Djezzy Cloud
		_ros_todo: true
	},
	AutoScaling: {
		scaling_group_name: 'pfe-ess',
		min_size:           1,
		max_size:           5,
		// TODO: verify ROS type ALIYUN::ESS::ScalingGroup for Djezzy Cloud
		_ros_todo: true
	},
	Kubernetes: {
		cluster_name: 'pfe-ack',
		// TODO: verify ROS type ALIYUN::CS::ManagedKubernetes for Djezzy Cloud
		_ros_todo: true
	},
	ContainerRegistry: {
		registry_name: 'pfe-acr',
		// TODO: verify ROS type for Container Registry on Djezzy Cloud
		_ros_todo: true
	},
	VPNGateway: {
		vpn_gateway_name: 'pfe-vpn',
		bandwidth:        5,
		// TODO: verify ROS type ALIYUN::VPN::VpnGateway for Djezzy Cloud
		_ros_todo: true
	},
	SSLServer: {
		ssl_server_name: 'pfe-ssl-server',
		// TODO: verify ROS type for SSL VPN Server on Djezzy Cloud
		_ros_todo: true
	},
	SSLClient: {
		ssl_client_name: 'pfe-ssl-client',
		_ros_todo: true
	},
	OSS: {
		bucket_name:   'pfe-oss',
		storage_class: 'Standard',
		acl:           'private',
		_ros_todo: true
	},
	BlockStorage: {
		disk_name:     'pfe-disk',
		disk_category: 'cloud_sperf',
		size:          100,
		_ros_todo: true
	},
	AntiDDoS: {
		_ros_todo: true
	},
	WAF: {
		_ros_todo: true
	},
	ServerGuard: {
		_ros_todo: true
	},
	CloudMonitor: {
		_ros_todo: true
	},
	LogService: {
		project_name: 'pfe-logs',
		_ros_todo: true
	}
};

// ─── Presets ──────────────────────────────────────────────────────────────────

export const ARCHITECTURE_PRESETS: ArchitecturePreset[] = [
	// ── 1. High-availability web application ──────────────────────────────────
	{
		id:          'ha-web-app',
		name:        'High-availability web application',
		description: 'Multi-ECS instances with SLB load balancing, VPC isolation and Security Group firewall rules.',
		category:    'Web',
		icon:        'globe',
		features: [
			'Automated deployment via ROS templates',
			'Multi-ECS instances for high availability',
			'SLB load balancing across web servers',
			'VPC security groups and firewall rules'
		],
		components: [
			{
				type: 'VPC', logicalName: 'Vpc', displayName: 'VPC', required: true,
				defaultConfig: { vpc_name: 'ha-vpc', cidr_block: '10.0.0.0/16', region: FIXED_REGION_ID }
			},
			{
				type: 'VSwitch', logicalName: 'WebVSwitch', displayName: 'VSwitch', required: true,
				defaultConfig: { vswitch_name: 'web-vswitch', cidr_block: '10.0.1.0/24', zone_id: FIXED_ZONE_ID }
			},
			{
				type: 'SecurityGroup', logicalName: 'WebSecurityGroup', displayName: 'Security Group', required: true,
				defaultConfig: { sg_name: 'web-sg', description: 'Security group for web servers' }
			},
			{
				type: 'SLB', logicalName: 'WebLoadBalancer', displayName: 'Load Balancer (SLB)', required: true,
				defaultConfig: { slb_name: 'web-slb', address_type: 'internet' }
			},
			{
				type: 'ECS', logicalName: 'WebServer1', displayName: 'ECS 1', required: true, countIndex: 1,
				defaultConfig: { instance_name: 'web-server-01', host_name: 'web-server-01', billing_method: 'PostPaid', instance_type: 'ecs.s7-k-c1m1.small#2x2', image_id: 'centos_7_9_x86_64_20G_alibase_20240802.vhd', system_disk_category: 'cloud_sperf', system_disk_size: 40, allocate_public_ip: false }
			},
			{
				type: 'ECS', logicalName: 'WebServer2', displayName: 'ECS 2', required: false, countIndex: 2,
				defaultConfig: { instance_name: 'web-server-02', host_name: 'web-server-02', billing_method: 'PostPaid', instance_type: 'ecs.s7-k-c1m1.small#2x2', image_id: 'centos_7_9_x86_64_20G_alibase_20240802.vhd', system_disk_category: 'cloud_sperf', system_disk_size: 40, allocate_public_ip: false }
			},
			{
				type: 'ECS', logicalName: 'WebServer3', displayName: 'ECS 3', required: false, countIndex: 3,
				defaultConfig: { instance_name: 'web-server-03', host_name: 'web-server-03', billing_method: 'PostPaid', instance_type: 'ecs.s7-k-c1m1.small#2x2', image_id: 'centos_7_9_x86_64_20G_alibase_20240802.vhd', system_disk_category: 'cloud_sperf', system_disk_size: 40, allocate_public_ip: false }
			}
		],
		scalableTypes: ['ECS', 'VSwitch'],
		optionalTypes: ['NATGateway', 'EIP', 'NAS', 'RDS']
	},

	// ── 2. Secure Architecture ────────────────────────────────────────────────
	{
		id:          'secure-arch',
		name:        'Secure Architecture (Security-first)',
		description: 'VPC with private subnets, Security Group whitelisting and two ECS instances.',
		category:    'Security',
		icon:        'shield',
		features: [
			'Network segmentation with private subnets',
			'Security group whitelisting',
			'Encrypted storage volumes',
			'Multi-zone ECS instances'
		],
		components: [
			{
				type: 'VPC', logicalName: 'Vpc', displayName: 'VPC', required: true,
				defaultConfig: { vpc_name: 'secure-vpc', cidr_block: '192.168.0.0/16', region: FIXED_REGION_ID }
			},
			{
				type: 'VSwitch', logicalName: 'PrivateVSwitch', displayName: 'Private VSwitch', required: true,
				defaultConfig: { vswitch_name: 'private-vswitch', cidr_block: '192.168.1.0/24', zone_id: FIXED_ZONE_ID }
			},
			{
				type: 'SecurityGroup', logicalName: 'AppSecurityGroup', displayName: 'App Security Group', required: true,
				defaultConfig: { sg_name: 'app-sg', description: 'Strict security group — whitelist only' }
			},
			{
				type: 'ECS', logicalName: 'AppServer1', displayName: 'ECS 1', required: true, countIndex: 1,
				defaultConfig: { instance_name: 'app-server-01', host_name: 'app-server-01', billing_method: 'PostPaid', instance_type: 'ecs.s7-k-c1m2.large#2x4', image_id: 'centos_7_9_x86_64_20G_alibase_20240802.vhd', system_disk_category: 'cloud_sperf', system_disk_size: 40, allocate_public_ip: false }
			},
			{
				type: 'ECS', logicalName: 'AppServer2', displayName: 'ECS 2', required: false, countIndex: 2,
				defaultConfig: { instance_name: 'app-server-02', host_name: 'app-server-02', billing_method: 'PostPaid', instance_type: 'ecs.s7-k-c1m2.large#2x4', image_id: 'centos_7_9_x86_64_20G_alibase_20240802.vhd', system_disk_category: 'cloud_sperf', system_disk_size: 40, allocate_public_ip: false }
			}
		],
		scalableTypes: ['ECS'],
		optionalTypes: ['EIP', 'NATGateway', 'NAS']
	},

	// ── 3. Auto-Scaling Architecture ──────────────────────────────────────────
	{
		id:          'auto-scaling',
		name:        'Auto-Scaling Architecture',
		description: 'VPC with VSwitch, SLB and a base ECS — designed to add Auto Scaling rules.',
		category:    'Scaling',
		icon:        'trending-up',
		features: [
			'SLB load balancing',
			'Base ECS with cloud-init support',
			'Ready for Auto Scaling (ESS) rules',
			'VPC isolation'
		],
		components: [
			{
				type: 'VPC', logicalName: 'Vpc', displayName: 'VPC', required: true,
				defaultConfig: { vpc_name: 'scale-vpc', cidr_block: '10.10.0.0/16', region: FIXED_REGION_ID }
			},
			{
				type: 'VSwitch', logicalName: 'ScaleVSwitch', displayName: 'VSwitch', required: true,
				defaultConfig: { vswitch_name: 'scale-vswitch', cidr_block: '10.10.1.0/24', zone_id: FIXED_ZONE_ID }
			},
			{
				type: 'SecurityGroup', logicalName: 'ScaleSecurityGroup', displayName: 'Security Group', required: true,
				defaultConfig: { sg_name: 'scale-sg', description: 'Security group for scalable cluster' }
			},
			{
				type: 'SLB', logicalName: 'ScaleLoadBalancer', displayName: 'Load Balancer (SLB)', required: true,
				defaultConfig: { slb_name: 'scale-slb', address_type: 'internet' }
			},
			{
				type: 'ECS', logicalName: 'BaseServer1', displayName: 'ECS 1', required: true, countIndex: 1,
				defaultConfig: { instance_name: 'base-server-01', host_name: 'base-server-01', billing_method: 'PostPaid', instance_type: 'ecs.s7-k-c1m2.large#2x4', image_id: 'centos_7_9_x86_64_20G_alibase_20240802.vhd', system_disk_category: 'cloud_sperf', system_disk_size: 40, allocate_public_ip: false }
			}
		],
		scalableTypes: ['ECS'],
		optionalTypes: ['NATGateway', 'EIP', 'NAS', 'RDS']
	},

	// ── 4. Private ECS with NAT Gateway ──────────────────────────────────────
	{
		id:          'private-nat',
		name:        'Private ECS with NAT Gateway',
		description: 'Private ECS instances with outbound internet via NAT Gateway and EIP.',
		category:    'Network',
		icon:        'arrow-right-left',
		features: [
			'Private ECS instances — no public IP',
			'NAT Gateway for outbound traffic',
			'EIP attached to NAT Gateway',
			'VPC isolation with Security Group'
		],
		components: [
			{
				type: 'VPC', logicalName: 'Vpc', displayName: 'VPC', required: true,
				defaultConfig: { vpc_name: 'nat-vpc', cidr_block: '10.20.0.0/16', region: FIXED_REGION_ID }
			},
			{
				type: 'VSwitch', logicalName: 'PrivateVSwitch', displayName: 'VSwitch', required: true,
				defaultConfig: { vswitch_name: 'private-vswitch', cidr_block: '10.20.1.0/24', zone_id: FIXED_ZONE_ID }
			},
			{
				type: 'SecurityGroup', logicalName: 'NatSecurityGroup', displayName: 'Security Group', required: true,
				defaultConfig: { sg_name: 'nat-sg', description: 'Security group for private instances' }
			},
			{
				type: 'EIP', logicalName: 'NatEip', displayName: 'Elastic IP (EIP)', required: true,
				defaultConfig: { eip_name: 'nat-eip', bandwidth: 5, internet_charge_type: 'PayByBandwidth' }
			},
			{
				type: 'NATGateway', logicalName: 'NatGateway', displayName: 'NAT Gateway', required: true,
				defaultConfig: { nat_gateway_name: 'nat-gateway', spec: 'Small' }
			},
			{
				type: 'ECS', logicalName: 'PrivateServer1', displayName: 'ECS 1', required: true, countIndex: 1,
				defaultConfig: { instance_name: 'private-server-01', host_name: 'private-server-01', billing_method: 'PostPaid', instance_type: 'ecs.s7-k-c1m1.small#2x2', image_id: 'centos_7_9_x86_64_20G_alibase_20240802.vhd', system_disk_category: 'cloud_sperf', system_disk_size: 40, allocate_public_ip: false }
			}
		],
		scalableTypes: ['ECS'],
		optionalTypes: ['NAS', 'RDS']
	}
];

/** Returns a preset by ID, or null if not found. */
export function getPresetById(id: string): ArchitecturePreset | null {
	return ARCHITECTURE_PRESETS.find((p) => p.id === id) ?? null;
}
