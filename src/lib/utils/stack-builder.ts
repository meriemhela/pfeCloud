import type { ServiceType } from '$lib/config/serviceDependencies.js';
import { SERVICE_DEPENDENCIES, sortComponentsByDependencies } from '$lib/config/serviceDependencies.js';
import type { ArchitecturePreset } from '$lib/config/architecturePresets.js';
import { DEFAULT_CONFIGS } from '$lib/config/architecturePresets.js';
import { normalizeEcsConfig, isStrongPassword } from '$lib/utils/ecs-config-model.js';

// ─── Types ────────────────────────────────────────────────────────────────────

export type { ServiceType };

export interface StackComponent {
	/** UUID unique within this stack instance. */
	id: string;
	type: ServiceType;
	/** ROS logical name — must be unique, no spaces, start with a letter. */
	logicalName: string;
	/** Human-readable label shown in the UI. */
	displayName: string;
	/** Merged configuration values (defaultConfig + user edits). */
	config: Record<string, unknown>;
	/** Cannot be removed. */
	required: boolean;
	/** Counter for multi-instance types (ECS 1, ECS 2, …). */
	countIndex?: number;
	/** True once the user has explicitly saved config for this component. */
	configured: boolean;
}

export interface ArchitectureStack {
	presetId: string;
	name: string;
	description: string;
	components: StackComponent[];
}

export interface ValidationError {
	severity: 'error' | 'warning';
	message: string;
	componentId?: string;
}

// ─── ID generation ─────────────────────────────────────────────────────────

let _idCounter = 0;
function nextId(): string {
	return `sc-${Date.now()}-${++_idCounter}`;
}

// ─── Preset instantiation ──────────────────────────────────────────────────

/** Creates a mutable stack from an ArchitecturePreset. */
export function instantiatePreset(preset: ArchitecturePreset): ArchitectureStack {
	return {
		presetId:    preset.id,
		name:        preset.name,
		description: preset.description,
		components:  preset.components.map((pc) => ({
			id:          nextId(),
			type:        pc.type,
			logicalName: pc.logicalName,
			displayName: pc.displayName,
			config:      { ...pc.defaultConfig },
			required:    pc.required,
			countIndex:  pc.countIndex,
			configured:  false
		}))
	};
}

// ─── Dependency helpers ────────────────────────────────────────────────────

/** Returns service types that directly depend on `type`. */
function getDependents(type: ServiceType): ServiceType[] {
	return (Object.entries(SERVICE_DEPENDENCIES) as [ServiceType, ServiceType[]][])
		.filter(([, deps]) => deps.includes(type))
		.map(([t]) => t);
}

/** Returns the logical names of components that would break if `type` is removed. */
function findBlockingDependents(stack: ArchitectureStack, type: ServiceType): string[] {
	const dependents = getDependents(type);
	return stack.components
		.filter((c) => c.id !== undefined && dependents.includes(c.type))
		.map((c) => c.displayName);
}

// ─── Stack operations ──────────────────────────────────────────────────────

/** Returns true if removing the component is allowed. */
export function canRemoveComponent(
	stack: ArchitectureStack,
	id: string
): { allowed: boolean; reason?: string } {
	const comp = stack.components.find((c) => c.id === id);
	if (!comp) return { allowed: false, reason: 'Component not found.' };
	if (comp.required) return { allowed: false, reason: `${comp.displayName} is required.` };

	// If siblings of the same type exist, dependents are still satisfied after removal
	const siblingCount = stack.components.filter((c) => c.type === comp.type && c.id !== id).length;
	if (siblingCount > 0) return { allowed: true };

	// This is the last of its type — block only if dependents exist in the stack
	const blockers = findBlockingDependents(stack, comp.type);
	if (blockers.length > 0) {
		return {
			allowed: false,
			reason: `Cannot remove ${comp.displayName} — ${blockers.join(', ')} depends on it.`
		};
	}
	return { allowed: true };
}

/** Removes a component. Returns the updated stack or the original + error message. */
export function removeComponent(
	stack: ArchitectureStack,
	id: string
): { stack: ArchitectureStack; error?: string } {
	const check = canRemoveComponent(stack, id);
	if (!check.allowed) return { stack, error: check.reason };
	return {
		stack: { ...stack, components: stack.components.filter((c) => c.id !== id) }
	};
}

/** Builds the default logical name for a new component of the given type. */
function defaultLogicalName(stack: ArchitectureStack, type: ServiceType, index: number): string {
	const prefixes: Record<ServiceType, string> = {
		VPC:              'Vpc',
		VSwitch:          'VSwitch',
		SecurityGroup:    'SecurityGroup',
		ECS:              'WebServer',
		SLB:              'LoadBalancer',
		EIP:              'Eip',
		NATGateway:       'NatGateway',
		NAS:              'NasFileSystem',
		RDS:              'RdsInstance',
		AutoScaling:      'ScalingGroup',
		Kubernetes:       'K8sCluster',
		ContainerRegistry:'ContainerRegistry',
		VPNGateway:       'VpnGateway',
		SSLServer:        'SslServer',
		SSLClient:        'SslClient',
		OSS:              'OssBucket',
		BlockStorage:     'BlockDisk',
		AntiDDoS:         'AntiDDoS',
		WAF:              'Waf',
		ServerGuard:      'ServerGuard',
		CloudMonitor:     'CloudMonitor',
		LogService:       'LogProject'
	};
	const prefix = prefixes[type] ?? type;
	const existing = stack.components.filter((c) => c.type === type).length;
	return `${prefix}${index ?? existing + 1}`;
}

/** Builds the default display name for a new component. */
function defaultDisplayName(type: ServiceType, countIndex: number): string {
	const labels: Partial<Record<ServiceType, string>> = {
		ECS:     `ECS ${countIndex}`,
		VSwitch: `VSwitch ${countIndex}`
	};
	return labels[type] ?? type;
}

/**
 * Adds a new component of `type` to the stack.
 * For types like ECS and VSwitch, auto-increments the index.
 */
export function addComponent(stack: ArchitectureStack, type: ServiceType): ArchitectureStack {
	const siblings     = stack.components.filter((c) => c.type === type);
	const countIndex   = siblings.length + 1;
	const logicalName  = defaultLogicalName(stack, type, countIndex);
	const displayName  = defaultDisplayName(type, countIndex);

	const defaults = DEFAULT_CONFIGS[type] ?? {};
	// Derive a sensible instance_name from the logical name for ECS
	const extra: Record<string, unknown> = {};
	if (type === 'ECS') {
		const idx  = String(countIndex).padStart(2, '0');
		extra.instance_name = `ecs-instance-${idx}`;
		extra.host_name     = `ecs-host-${idx}`;
	}
	if (type === 'VSwitch') {
		// Shift the CIDR base to avoid overlap with existing VSwitches
		extra.vswitch_name = `vswitch-${countIndex}`;
		extra.cidr_block   = `10.0.${countIndex}.0/24`;
	}

	const newComponent: StackComponent = {
		id:          nextId(),
		type,
		logicalName,
		displayName,
		config:      { ...defaults, ...extra },
		required:    false,
		countIndex,
		configured:  false
	};

	return { ...stack, components: [...stack.components, newComponent] };
}

/**
 * Scales a scalable type to `targetCount`.
 * Adds or removes from the end (never removes required components).
 */
export function updateComponentCount(
	stack: ArchitectureStack,
	type: ServiceType,
	targetCount: number
): ArchitectureStack {
	if (targetCount < 1) return stack;

	const existing    = stack.components.filter((c) => c.type === type);
	const requiredCnt = existing.filter((c) => c.required).length;
	const safeTarget  = Math.max(targetCount, requiredCnt);

	let s = stack;
	if (safeTarget > existing.length) {
		for (let i = existing.length; i < safeTarget; i++) s = addComponent(s, type);
	} else if (safeTarget < existing.length) {
		const removable = [...s.components]
			.filter((c) => c.type === type && !c.required)
			.reverse();
		const toRemove = removable.slice(0, existing.length - safeTarget);
		for (const c of toRemove) {
			const res = removeComponent(s, c.id);
			if (!res.error) s = res.stack;
		}
	}
	return s;
}

/** Merges `patch` into the component's config and marks it as configured. */
export function updateComponentConfig(
	stack: ArchitectureStack,
	id: string,
	patch: Record<string, unknown>
): ArchitectureStack {
	return {
		...stack,
		components: stack.components.map((c) =>
			c.id === id ? { ...c, config: { ...c.config, ...patch }, configured: true } : c
		)
	};
}

/** Updates the logical name of a component (must remain unique and ROS-valid). */
export function updateLogicalName(
	stack: ArchitectureStack,
	id: string,
	newName: string
): { stack: ArchitectureStack; error?: string } {
	if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(newName)) {
		return { stack, error: 'Logical name must start with a letter and contain only letters, digits and underscores.' };
	}
	const duplicate = stack.components.some((c) => c.id !== id && c.logicalName === newName);
	if (duplicate) {
		return { stack, error: `Logical name "${newName}" is already used by another component.` };
	}
	return {
		stack: {
			...stack,
			components: stack.components.map((c) =>
				c.id === id ? { ...c, logicalName: newName } : c
			)
		}
	};
}

// ─── Validation ────────────────────────────────────────────────────────────

function isValidCidr(cidr: string): boolean {
	const re = /^(\d{1,3}\.){3}\d{1,3}\/([89]|[12]\d|30)$/;
	return re.test(cidr);
}

/** Returns all validation errors and warnings for the current stack state. */
export function validateStack(stack: ArchitectureStack): ValidationError[] {
	const errors: ValidationError[] = [];
	const presentTypes = new Set(stack.components.map((c) => c.type));

	// Unique logical names
	const names = stack.components.map((c) => c.logicalName);
	const dupes  = names.filter((n, i) => names.indexOf(n) !== i);
	if (dupes.length > 0) {
		errors.push({ severity: 'error', message: `Duplicate logical names: ${[...new Set(dupes)].join(', ')}` });
	}

	for (const comp of stack.components) {
		// Logical name format
		if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(comp.logicalName)) {
			errors.push({ severity: 'error', componentId: comp.id, message: `${comp.displayName}: invalid logical name "${comp.logicalName}"` });
		}

		// Check that required deps are present in the stack
		const deps = SERVICE_DEPENDENCIES[comp.type] ?? [];
		for (const dep of deps) {
			if (!presentTypes.has(dep)) {
				errors.push({ severity: 'error', componentId: comp.id, message: `${comp.displayName} requires ${dep} but it is not in the stack.` });
			}
		}

		// VPC CIDR validation
		if (comp.type === 'VPC' && comp.config.cidr_block && !isValidCidr(comp.config.cidr_block as string)) {
			errors.push({ severity: 'error', componentId: comp.id, message: `VPC "${comp.logicalName}": invalid CIDR "${comp.config.cidr_block}".` });
		}

		// VSwitch CIDR validation
		if (comp.type === 'VSwitch' && comp.config.cidr_block && !isValidCidr(comp.config.cidr_block as string)) {
			errors.push({ severity: 'error', componentId: comp.id, message: `VSwitch "${comp.logicalName}": invalid CIDR "${comp.config.cidr_block}".` });
		}

		// ECS must have instance_type and image_id
		if (comp.type === 'ECS') {
			const ecs = normalizeEcsConfig(comp.config);
			if (!comp.config.instance_type) {
				errors.push({ severity: 'error', componentId: comp.id, message: `${comp.displayName}: instance type is required.` });
			}
			if (!comp.config.image_id) {
				errors.push({ severity: 'error', componentId: comp.id, message: `${comp.displayName}: image ID is required.` });
			}
			if ((comp.config.system_disk_size as number) < 40) {
				errors.push({ severity: 'error', componentId: comp.id, message: `${comp.displayName}: system disk must be at least 40 GB.` });
			}
			if (!ecs.network.vpcId || !ecs.network.vswitchId || !ecs.network.securityGroupId) {
				errors.push({
					severity: 'error',
					componentId: comp.id,
					message: `${comp.displayName}: you must select VPC, VSwitch and Security Group before deployment.`
				});
			}
			if (ecs.security.loginType === 'password' && ecs.security.password && !isStrongPassword(ecs.security.password)) {
				errors.push({
					severity: 'error',
					componentId: comp.id,
					message: `${comp.displayName}: password must be at least 8 chars with upper/lowercase letters and a number.`
				});
			}
			if (ecs.instance.dataDisks.length === 0) {
				errors.push({ severity: 'warning', componentId: comp.id, message: `${comp.displayName}: no data disk selected.` });
			}
			if (!ecs.network.publicIp) {
				errors.push({ severity: 'warning', componentId: comp.id, message: `${comp.displayName}: no public IP selected.` });
			}
		}

		// Warn about unconfigured components (only non-required ones)
		if (!comp.configured && !comp.required) {
			errors.push({ severity: 'warning', componentId: comp.id, message: `${comp.displayName} is using default configuration.` });
		}
	}

	// Stack must have at least a VPC
	if (!presentTypes.has('VPC')) {
		errors.push({ severity: 'error', message: 'Stack must include at least one VPC.' });
	}

	return errors;
}

/** Returns components sorted in ROS-safe dependency order. */
export function getSortedComponents(stack: ArchitectureStack): StackComponent[] {
	return sortComponentsByDependencies(stack.components);
}

/** Returns the count of components of a given type. */
export function countByType(stack: ArchitectureStack, type: ServiceType): number {
	return stack.components.filter((c) => c.type === type).length;
}

/** Checks whether a service type can be added to the stack given its current components. */
export function checkServiceDependenciesForStack(
	type: ServiceType,
	stack: ArchitectureStack
): { canAdd: boolean; missingDependencies: ServiceType[]; existingDependencies: ServiceType[] } {
	const deps = SERVICE_DEPENDENCIES[type] ?? [];
	const presentTypes = new Set(stack.components.map((c) => c.type));
	const missingDependencies = deps.filter((d) => !presentTypes.has(d));
	const existingDependencies = deps.filter((d) => presentTypes.has(d));
	return {
		canAdd: missingDependencies.length === 0,
		missingDependencies,
		existingDependencies
	};
}
