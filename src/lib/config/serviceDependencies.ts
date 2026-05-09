// ─── Service type registry ─────────────────────────────────────────────────────

export type ServiceType =
	| 'VPC'
	| 'VSwitch'
	| 'SecurityGroup'
	| 'ECS'
	| 'EIP'
	| 'NATGateway'
	| 'SLB'
	| 'NAS'
	| 'RDS'
	| 'AutoScaling'
	| 'Kubernetes'
	| 'ContainerRegistry'
	| 'VPNGateway'
	| 'SSLServer'
	| 'SSLClient'
	| 'OSS'
	| 'BlockStorage'
	| 'AntiDDoS'
	| 'WAF'
	| 'ServerGuard'
	| 'CloudMonitor'
	| 'LogService';

// Human-readable labels for each service
export const SERVICE_LABELS: Record<ServiceType, string> = {
	VPC:              'Virtual Private Cloud (VPC)',
	VSwitch:          'VSwitch',
	SecurityGroup:    'Security Group',
	ECS:              'Elastic Compute Service (ECS)',
	EIP:              'Elastic IP Address (EIP)',
	NATGateway:       'NAT Gateway',
	SLB:              'Server Load Balancer (SLB)',
	NAS:              'Network File System (NAS)',
	RDS:              'Relational Database Service (RDS)',
	AutoScaling:      'Auto Scaling (ESS)',
	Kubernetes:       'Container Service for Kubernetes (ACK)',
	ContainerRegistry:'Container Registry (ACR)',
	VPNGateway:       'VPN Gateway',
	SSLServer:        'SSL VPN Server',
	SSLClient:        'SSL VPN Client',
	OSS:              'Object Storage Service (OSS)',
	BlockStorage:     'Block Storage',
	AntiDDoS:         'Anti-DDoS',
	WAF:              'Web Application Firewall (WAF)',
	ServerGuard:      'Server Guard',
	CloudMonitor:     'CloudMonitor',
	LogService:       'Log Service (SLS)'
};

// Link to the create page for each service
export const SERVICE_CREATE_HREFS: Record<ServiceType, string> = {
	VPC:              '/templates/network/create?template=VPC',
	VSwitch:          '/templates/network/create?template=VSwitch',
	SecurityGroup:    '/templates/security/create?template=Security+Group',
	ECS:              '/templates/compute/create?template=Elastic+Compute+Service',
	EIP:              '/templates/network/create?template=Elastic+IP',
	NATGateway:       '/templates/network/create?template=NAT+Gateway',
	SLB:              '/templates/network/create?template=Load+Balancer+(SLB)',
	NAS:              '/templates/storage/create?template=Network+File+System',
	RDS:              '/templates/storage/create?template=RDS',
	AutoScaling:      '/templates/compute/create?template=Auto+Scaling',
	Kubernetes:       '/templates/compute/create?template=Container+Service+for+K8s',
	ContainerRegistry:'/templates/compute/create?template=Container+Registry',
	VPNGateway:       '/templates/network/create?template=VPN+Gateway',
	SSLServer:        '/templates/network/create?template=SSL+VPN+Server',
	SSLClient:        '/templates/network/create?template=SSL+VPN+Client',
	OSS:              '/templates/storage/create?template=OSS',
	BlockStorage:     '/templates/storage/create?template=Block+Storage',
	AntiDDoS:         '/templates/security/create?template=Anti-DDoS',
	WAF:              '/templates/security/create?template=WAF',
	ServerGuard:      '/templates/security/create?template=Server+Guard',
	CloudMonitor:     '/templates/compute/create?template=CloudMonitor',
	LogService:       '/templates/compute/create?template=Log+Service'
};

// Required dependencies per service — what must already exist as a saved template
export const SERVICE_DEPENDENCIES: Record<ServiceType, ServiceType[]> = {
	VPC:              [],
	VSwitch:          ['VPC'],
	SecurityGroup:    ['VPC'],
	ECS:              ['VPC', 'SecurityGroup'],
	EIP:              [],
	NATGateway:       ['VPC', 'VSwitch', 'EIP'],
	SLB:              ['VPC', 'VSwitch'],
	NAS:              ['VPC', 'VSwitch'],
	RDS:              ['VPC', 'VSwitch'],
	AutoScaling:      ['VPC', 'VSwitch'],
	Kubernetes:       ['VPC', 'VSwitch'],
	ContainerRegistry:[],
	VPNGateway:       ['VPC', 'VSwitch'],
	SSLServer:        ['VPNGateway'],
	SSLClient:        ['VPNGateway', 'SSLServer'],
	OSS:              [],
	BlockStorage:     ['ECS'],
	AntiDDoS:         ['EIP'],
	WAF:              ['SLB'],
	ServerGuard:      ['ECS'],
	CloudMonitor:     [],
	LogService:       []
};

// When false, missing deps show a warning but the form is still submittable.
// ECS uses false because it can embed VPC/VSwitch in "complete architecture" mode.
export const SERVICE_HARD_BLOCK: Record<ServiceType, boolean> = {
	VPC:              false,
	VSwitch:          true,
	SecurityGroup:    true,
	ECS:              true,
	EIP:              false,
	NATGateway:       true,
	SLB:              true,
	NAS:              true,
	RDS:              true,
	AutoScaling:      true,
	Kubernetes:       true,
	ContainerRegistry:false,
	VPNGateway:       true,
	SSLServer:        true,
	SSLClient:        true,
	OSS:              false,
	BlockStorage:     true,
	AntiDDoS:         true,
	WAF:              true,
	ServerGuard:      true,
	CloudMonitor:     false,
	LogService:       false
};

// ─── Canonical ordering for ROS template generation ───────────────────────────
// Resources must be created in this order to satisfy DependsOn requirements.

export const CANONICAL_DEPENDENCY_ORDER: ServiceType[] = [
	'VPC',
	'EIP',
	'VSwitch',
	'SecurityGroup',
	'NATGateway',
	'NAS',
	'RDS',
	'ECS',
	'SLB',
	'AutoScaling',
	'Kubernetes',
	'ContainerRegistry',
	'VPNGateway',
	'SSLServer',
	'SSLClient',
	'OSS',
	'BlockStorage',
	'AntiDDoS',
	'WAF',
	'ServerGuard',
	'CloudMonitor',
	'LogService'
];

/** Sorts components so dependencies come before dependents (stable topological sort). */
export function sortComponentsByDependencies<T extends { type: ServiceType }>(
	components: T[]
): T[] {
	return [...components].sort((a, b) => {
		const ia = CANONICAL_DEPENDENCY_ORDER.indexOf(a.type);
		const ib = CANONICAL_DEPENDENCY_ORDER.indexOf(b.type);
		return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
	});
}

// ─── Normalization helpers ─────────────────────────────────────────────────────

// Maps template_type stored in DB content_json (e.g. 'vpc') → ServiceType
const TEMPLATE_TYPE_MAP: Record<string, ServiceType> = {
	'vpc':               'VPC',
	'vswitch':           'VSwitch',
	'security-group':    'SecurityGroup',
	'ecs':               'ECS',
	'eip':               'EIP',
	'nat-gateway':       'NATGateway',
	'slb':               'SLB',
	'nas':               'NAS',
	'rds':               'RDS',
	'auto-scaling':      'AutoScaling',
	'kubernetes':        'Kubernetes',
	'container-registry':'ContainerRegistry',
	'vpn-gateway':       'VPNGateway',
	'ssl-server':        'SSLServer',
	'ssl-client':        'SSLClient',
	'oss':               'OSS',
	'block-storage':     'BlockStorage',
	'anti-ddos':         'AntiDDoS',
	'waf':               'WAF',
	'server-guard':      'ServerGuard',
	'cloud-monitor':     'CloudMonitor',
	'log-service':       'LogService'
};

// Maps display template names (from CATEGORY_TEMPLATES) → ServiceType
const DISPLAY_NAME_MAP: Record<string, ServiceType> = {
	'Elastic Compute Service':    'ECS',
	'Virtual Private Cloud':      'VPC',
	'VPC':                        'VPC',
	'VSwitch':                    'VSwitch',
	'Security Group':             'SecurityGroup',
	'Elastic IP':                 'EIP',
	'NAT Gateway':                'NATGateway',
	'Load Balancer (SLB)':        'SLB',
	'Server Load Balancer':       'SLB',
	'Network File System':        'NAS',
	'RDS':                        'RDS',
	'Auto Scaling':               'AutoScaling',
	'Container Service for K8s':  'Kubernetes',
	'Container Registry':         'ContainerRegistry',
	'VPN Gateway':                'VPNGateway',
	'SSL VPN Server':             'SSLServer',
	'SSL VPN Client':             'SSLClient',
	'Object Storage Service':     'OSS',
	'Block Storage':              'BlockStorage',
	'Anti-DDoS':                  'AntiDDoS',
	'WAF':                        'WAF',
	'Web Application Firewall':   'WAF',
	'Server Guard':               'ServerGuard',
	'CloudMonitor':               'CloudMonitor',
	'Log Service':                'LogService'
};

/** Converts a template_type string or display name to a ServiceType, or null if unknown. */
export function normalizeServiceType(value: string): ServiceType | null {
	return TEMPLATE_TYPE_MAP[value] ?? DISPLAY_NAME_MAP[value] ?? null;
}

// ─── Dependency check ─────────────────────────────────────────────────────────

export interface DependencyCheckResult {
	/** True when all required dependencies are satisfied. */
	canCreate: boolean;
	/** Dependencies that are missing from the user's saved templates. */
	missingDependencies: ServiceType[];
	/** Dependencies that are already satisfied. */
	existingDependencies: ServiceType[];
	/**
	 * When true, the UI should disable the submit button (hard block).
	 * When false, the UI shows a warning but keeps the button enabled.
	 */
	hardBlock: boolean;
}

export interface ResourceSummary {
	/** The template_type field from content_json (e.g. 'vpc', 'ecs'). */
	template_type: string;
}

/**
 * Checks whether `serviceType` can be created given the user's existing templates/resources.
 *
 * @param serviceType  The service being created.
 * @param resources    Existing resources — only `template_type` is inspected.
 * @param options      `requireDeployed` is reserved for future use (deployed stacks check).
 */
export function checkServiceDependencies(
	serviceType: ServiceType,
	resources: ResourceSummary[],
	_options: { requireDeployed?: boolean } = {}
): DependencyCheckResult {
	const required = SERVICE_DEPENDENCIES[serviceType] ?? [];

	if (required.length === 0) {
		return { canCreate: true, missingDependencies: [], existingDependencies: [], hardBlock: false };
	}

	// Build the set of service types the user already has templates for
	const available = new Set<ServiceType>();
	for (const r of resources) {
		const t = normalizeServiceType(r.template_type);
		if (t) available.add(t);
	}

	const missingDependencies: ServiceType[] = [];
	const existingDependencies: ServiceType[] = [];

	for (const dep of required) {
		if (available.has(dep)) {
			existingDependencies.push(dep);
		} else {
			missingDependencies.push(dep);
		}
	}

	const hasMissing = missingDependencies.length > 0;
	const hardBlock  = hasMissing && (SERVICE_HARD_BLOCK[serviceType] ?? true);

	return {
		canCreate:            !hasMissing,
		missingDependencies,
		existingDependencies,
		hardBlock
	};
}
