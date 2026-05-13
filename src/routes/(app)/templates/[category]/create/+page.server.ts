import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getCategoryBySlug } from '$lib/server/db/queries/categories';
import {
	createTemplate,
	getVpcTemplatesByUser,
	getVSwitchTemplatesByUser,
	getUserServiceTypes,
	getSecurityGroupTemplatesByUser
} from '$lib/server/db/queries/templates';
import { CATEGORY_FIELDS } from '$lib/utils/constants';
import { generateEcsTemplate, sanitizeLogicalName, validateEcsVncAdminFields, validateDjezzyInstancePasswordPolicy } from '$lib/utils/ecs-template.js';
import type { EcsFormState } from '$lib/utils/ecs-template.js';
import { mergeEcsOsIntoState } from '$lib/utils/djezzy-operating-systems.js';
import { generateVpcTemplate, sanitizeVpcLogicalName, isValidCidr, isCidrContained } from '$lib/utils/vpc-template.js';
import type { VpcFormState, VpcTemplateRef } from '$lib/utils/vpc-template.js';
import { generateEipTemplate } from '$lib/utils/eip-template.js';
import type { EipFormState } from '$lib/utils/eip-template.js';
import { generateSecurityGroupTemplate, sanitizeSecurityGroupLogicalName } from '$lib/utils/security-group-template.js';
import type { SecurityGroupFormState, SecurityGroupVpcRef, SecurityGroupTemplateRef } from '$lib/utils/security-group-template.js';
import { generateVSwitchTemplate, sanitizeVSwitchLogicalName } from '$lib/utils/vswitch-template.js';
import type { VSwitchFormState, VSwitchVpcRef, VSwitchTemplateRef } from '$lib/utils/vswitch-template.js';
import { generateSshKeyPair } from '$lib/server/ssh-keys.js';
import { normalizeServiceType, checkServiceDependencies } from '$lib/config/serviceDependencies.js';
import type { DependencyCheckResult } from '$lib/config/serviceDependencies.js';
import { FIXED_REGION_ID, FIXED_ZONE_ID } from '$lib/utils/cloud-region.js';

export const load: PageServerLoad = async ({ params, url, locals }) => {
	const category = await getCategoryBySlug(params.category);
	if (!category) error(404, 'Category not found');

	const templateName = url.searchParams.get('template') ?? category.name;
	const fields = CATEGORY_FIELDS[params.category] ?? [];

	// VPC templates are needed by ECS, Security Group, and VSwitch forms
	const vpcTemplates = (params.category === 'compute' || params.category === 'security' || params.category === 'network')
		? await getVpcTemplatesByUser(locals.user!.id)
		: [];
	const sgTemplates = params.category === 'compute'
		? await getSecurityGroupTemplatesByUser(locals.user!.id)
		: [];
	const vSwitchTemplates = params.category === 'compute'
		? await getVSwitchTemplatesByUser(locals.user!.id)
		: [];

	// Resolve which dedicated form to render for this template
	type FormType = 'ecs' | 'vpc' | 'vswitch' | 'eip' | 'sg' | 'generic';
	let formType: FormType = 'generic';
	if (params.category === 'compute') {
		formType = 'ecs';
	} else if (params.category === 'network') {
		const nameLower = templateName.toLowerCase();
		if (nameLower.includes('elastic ip') || nameLower === 'eip') formType = 'eip';
		else if (nameLower.includes('vswitch')) formType = 'vswitch';
		else formType = 'vpc';
	} else if (params.category === 'security') {
		const nameLower = templateName.toLowerCase();
		if (nameLower.includes('security group')) formType = 'sg';
	}

	// Compute dependency check for this template type
	const serviceType  = normalizeServiceType(templateName);
	const existingTypes = await getUserServiceTypes(locals.user!.id);
	const resources = existingTypes.map((t) => ({ template_type: t }));
	const dependencyCheck: DependencyCheckResult = serviceType
		? checkServiceDependencies(serviceType, resources)
		: { canCreate: true, missingDependencies: [], existingDependencies: [], hardBlock: false };

	const from = url.searchParams.get('from') ?? '';
	const returnTo = sanitizeReturnTo(url.searchParams.get('returnTo'));

	return { category, templateName, fields, vpcTemplates, sgTemplates, vSwitchTemplates, dependencyCheck, formType, from, returnTo };
};

export const actions: Actions = {
	default: async ({ request, locals, params }) => {
		const fd = await request.formData();
		const requestUrl = new URL(request.url);
		const returnTo = sanitizeReturnTo(requestUrl.searchParams.get('returnTo'));

		const name        = String(fd.get('name') ?? '').trim();
		const description = String(fd.get('description') ?? '').trim();
		const is_public   = fd.get('is_public') === 'on';
		const templateType = String(fd.get('_template_type') ?? '');
		const normalizedServiceType = normalizeServiceType(name);

		if (!name || name.length < 2) {
			return fail(422, { errors: { name: 'Template name must be at least 2 characters.' } });
		}

		const category = await getCategoryBySlug(params.category);
		if (!category) error(404, 'Category not found');

		// ── ECS path ──────────────────────────────────────────────────────────────
		if (templateType === 'ecs') {
			const ecs = parseEcsFormData(fd);

			// Server-side validation
			const errors: Record<string, string> = {};
			if (!ecs.instance_type)    errors.instance_type    = 'Instance type is required.';
			if (!ecs.image_id)         errors.image_id         = 'Image ID is required.';
			if (ecs.system_disk_size < 40)  errors.system_disk_size = 'System disk must be at least 40 GB.';
			if (ecs.quantity < 1)      errors.quantity         = 'Quantity must be at least 1.';
			if (ecs.allocate_public_ip && ecs.public_bandwidth < 1)
				errors.public_bandwidth = 'Bandwidth must be at least 1 Mbps.';
			if (ecs.resource_logical_name && !/^[A-Za-z][A-Za-z0-9_]*$/.test(ecs.resource_logical_name))
				errors.resource_logical_name = 'Must start with a letter; only letters, digits and _ allowed.';
			const vncAdmin = validateEcsVncAdminFields(ecs);
			if (vncAdmin.vnc_password) errors.vnc_password = vncAdmin.vnc_password;
			if (vncAdmin.admin_user) errors.admin_user = vncAdmin.admin_user;
			if (vncAdmin.admin_password) errors.admin_password = vncAdmin.admin_password;
			if (ecs.login_method === 'Password') {
				const pw = (ecs.password ?? '').trim();
				if (!pw) errors.password = 'Password is required.';
				else {
					const pe = validateDjezzyInstancePasswordPolicy(ecs.password ?? '');
					if (pe) errors.password = pe;
				}
			}
			if (Object.keys(errors).length > 0) return fail(422, { errors });

			// Generate valid ROS JSON object + SSH key pair
			const rosTemplate = generateEcsTemplate(ecs);
			const sshKeys     = generateSshKeyPair();

			// Exclude password-like fields from stored parameters
			const {
				password: _pw,
				confirm_password: _cpw,
				vnc_password: _vnc,
				admin_password: _adm,
				...safeParams
			} = ecs;

			const contentJson = {
				ros_template:    rosTemplate,   // full ROS JSON object stored in JSONB
				template_type:   'ecs',
				ecs_parameters:  safeParams,
				ssh_private_key: sshKeys.privateKey,
				ssh_public_key:  sshKeys.publicKey
			};

			await createTemplate({
				userId:         locals.user!.id,
				categoryId:     category.id,
				name,
				description:    description || undefined,
				templateFormat: 'json',
				contentJson,
				previewText:    JSON.stringify(rosTemplate, null, 2).slice(0, 500),
				isPublic:       is_public
			});

			redirect(302, returnTo ?? '/my-templates');
		}

		// ── VPC path ──────────────────────────────────────────────────────────────
		if (templateType === 'vpc') {
			const vpc = parseVpcFormData(fd);

			const errors: Record<string, string> = {};
			if (!vpc.vpc_name)                                    errors.vpc_name        = 'VPC name is required.';
			if (!isValidCidr(vpc.vpc_cidr_block))                 errors.vpc_cidr_block  = 'Enter a valid IPv4 CIDR (e.g. 10.17.0.0/16).';
			if (vpc.create_vswitch && !isValidCidr(vpc.vswitch_cidr_block))
				errors.vswitch_cidr_block = 'Enter a valid VSwitch CIDR (e.g. 10.17.1.0/24).';
			if (vpc.resource_logical_name && !/^[A-Za-z][A-Za-z0-9_]*$/.test(vpc.resource_logical_name))
				errors.resource_logical_name = 'Must start with a letter; only letters, digits and _ allowed.';

			if (Object.keys(errors).length > 0) return fail(422, { errors });

			const rosTemplate = generateVpcTemplate(vpc);

			const contentJson = {
				ros_template:    rosTemplate,
				template_type:   'vpc',
				vpc_parameters:  vpc
			};

			const created = await createTemplate({
				userId:         locals.user!.id,
				categoryId:     category.id,
				name,
				description:    description || undefined,
				templateFormat: 'json',
				contentJson,
				previewText:    JSON.stringify(rosTemplate, null, 2).slice(0, 500),
				isPublic:       is_public
			});

			redirect(302, (returnTo ? appendQueryParam(returnTo, 'prefillVpcTemplateId', created.id) : null) ?? '/my-templates');
		}

		// ── VSwitch path ───────────────────────────────────────────────────────────
		if (templateType === 'vswitch') {
			const vsw = parseVSwitchFormData(fd);
			const errors: Record<string, string> = {};
			if (!vsw.vswitch_name) errors.vswitch_name = 'VSwitch name is required.';
			if (!vsw.vpc_ref?.vpc_logical_name) errors.vpc_template_id = 'Valid VPC template is required.';
			if (!isValidCidr(vsw.vswitch_cidr_block)) errors.vswitch_cidr_block = 'Enter a valid VSwitch CIDR (e.g. 10.17.1.0/24).';
			if (
				vsw.vpc_ref?.vpc_cidr_block &&
				isValidCidr(vsw.vpc_ref.vpc_cidr_block) &&
				isValidCidr(vsw.vswitch_cidr_block) &&
				!isCidrContained(vsw.vswitch_cidr_block, vsw.vpc_ref.vpc_cidr_block)
			) {
				errors.vswitch_cidr_block = 'VSwitch CIDR must be contained within the selected VPC CIDR block.';
			}
			if (vsw.vswitch_logical_name && !/^[A-Za-z][A-Za-z0-9_]*$/.test(vsw.vswitch_logical_name))
				errors.vswitch_logical_name = 'Must start with a letter; only letters, digits and _ allowed.';
			if (Object.keys(errors).length > 0) return fail(422, { errors });

			const rosTemplate = generateVSwitchTemplate(vsw);
			const contentJson = {
				ros_template:        rosTemplate,
				template_type:       'vswitch',
				vswitch_parameters:  vsw
			};

			const created = await createTemplate({
				userId:         locals.user!.id,
				categoryId:     category.id,
				name,
				description:    description || undefined,
				templateFormat: 'json',
				contentJson,
				previewText:    JSON.stringify(rosTemplate, null, 2).slice(0, 500),
				isPublic:       is_public
			});

			redirect(302, (returnTo ? appendQueryParam(returnTo, 'prefillVSwitchTemplateId', created.id) : null) ?? '/my-templates');
		}

		if (templateType === 'security-group') {
			const sg = parseSecurityGroupFormData(fd);
			const errors: Record<string, string> = {};
			if (!sg.sg_name) errors.sg_name = 'Security group name is required.';
			if (!sg.vpc_ref?.vpc_logical_name) errors.vpc_template_id = 'Valid VPC template is required.';
			if (sg.sg_logical_name && !/^[A-Za-z][A-Za-z0-9_]*$/.test(sg.sg_logical_name))
				errors.sg_logical_name = 'Must start with a letter; only letters, digits and _ allowed.';
			if (Object.keys(errors).length > 0) return fail(422, { errors });

			const rosTemplate = generateSecurityGroupTemplate(sg);
			const contentJson = {
				ros_template: rosTemplate,
				template_type: 'security-group',
				sg_parameters: sg
			};

			const created = await createTemplate({
				userId: locals.user!.id,
				categoryId: category.id,
				name,
				description: description || undefined,
				templateFormat: 'json',
				contentJson,
				previewText: JSON.stringify(rosTemplate, null, 2).slice(0, 500),
				isPublic: is_public
			});

			redirect(302, (returnTo ? appendQueryParam(returnTo, 'prefillSecurityGroupTemplateId', created.id) : null) ?? '/my-templates');
		}

		// ── EIP path ──────────────────────────────────────────────────────────────
		if (templateType === 'eip') {
			const eip = parseEipFormData(fd);

			const errors: Record<string, string> = {};
			if (!eip.eip_name)                              errors.eip_name    = 'EIP name is required.';
			if (eip.bandwidth < 1 || eip.bandwidth > 1000)  errors.bandwidth   = 'Bandwidth must be 1–1000 Mbps.';
			if (eip.quantity  < 1 || eip.quantity  > 10)    errors.quantity    = 'Quantity must be 1–10.';
			if (eip.resource_logical_name && !/^[A-Za-z][A-Za-z0-9_]*$/.test(eip.resource_logical_name))
				errors.resource_logical_name = 'Must start with a letter; only letters, digits and _ allowed.';

			if (Object.keys(errors).length > 0) return fail(422, { errors });

			const rosTemplate = generateEipTemplate(eip);

			const contentJson = {
				ros_template:   rosTemplate,
				template_type:  'eip',
				eip_parameters: eip
			};

			await createTemplate({
				userId:         locals.user!.id,
				categoryId:     category.id,
				name,
				description:    description || undefined,
				templateFormat: 'json',
				contentJson,
				previewText:    JSON.stringify(rosTemplate, null, 2).slice(0, 500),
				isPublic:       is_public
			});

			redirect(302, '/my-templates');
		}

		// ── Generic path (all other categories / templates) ───────────────────────
		// Compute / network categories must use their dedicated forms.
		if (params.category === 'compute') {
			error(400, 'Compute templates must be submitted via the ECS form.');
		}
		if (params.category === 'network') {
			error(400, 'Network templates must be submitted via the VPC or EIP form.');
		}

		const fields = CATEGORY_FIELDS[params.category] ?? [];
		const parameters: Record<string, string> = {};

		for (const field of fields) {
			const val = fd.get(field.name);
			if (val !== null && String(val).trim() !== '') {
				parameters[field.name] = String(val).trim();
			}
		}

		const rosType = `ALIYUN::${toPascalCase(params.category)}::Resource`;
		if (rosType.includes('Compute')) {
			error(400, `Invalid resource type generated: ${rosType}. Use the ECS form for compute resources.`);
		}

		const contentJson = {
			ROSTemplateFormatVersion: '2015-09-01',
			Description: description || `${name} — generated by InfraCode`,
			...(normalizedServiceType ? { template_type: toTemplateType(normalizedServiceType) } : {}),
			Parameters: Object.fromEntries(
				Object.entries(parameters).map(([k, v]) => [k, { Type: 'String', Default: v }])
			),
			Resources: {
				[name.replace(/\s+/g, '')]: {
					Type: rosType,
					Properties: parameters
				}
			},
			Outputs: {}
		};

		await createTemplate({
			userId:         locals.user!.id,
			categoryId:     category.id,
			name,
			description:    description || undefined,
			templateFormat: 'json',
			contentJson,
			previewText:    JSON.stringify(contentJson, null, 2).slice(0, 500),
			isPublic:       is_public
		});

		redirect(302, returnTo ?? '/my-templates');
	}
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function parseEcsFormData(fd: FormData): EcsFormState {
	const int  = (key: string, fallback: number) => parseInt(String(fd.get(key) ?? fallback), 10) || fallback;
	const str  = (key: string, fallback = '')    => String(fd.get(key) ?? fallback).trim();
	const bool = (key: string)                   => fd.get(key) === 'on';
	const sel  = <T extends string>(key: string, fallback: T) => (str(key) || fallback) as T;

	let data_disks: Array<{ category: string; size: number }> = [];
	let tags: Array<{ key: string; value: string }> = [];
	let vpc_ref: VpcTemplateRef | null = null;
	let vswitch_ref: VSwitchTemplateRef | null = null;
	let security_group_ref: SecurityGroupTemplateRef | null = null;

	try { data_disks = JSON.parse(str('data_disks_json', '[]')); } catch { data_disks = []; }
	try { tags       = JSON.parse(str('tags_json', '[]'));        } catch { tags = [];       }
	try {
		const raw = str('vpc_ref_json', '');
		if (raw && raw !== 'null') vpc_ref = JSON.parse(raw) as VpcTemplateRef;
	} catch { vpc_ref = null; }
	try {
		const raw = str('vswitch_ref_json', '');
		if (raw && raw !== 'null') vswitch_ref = JSON.parse(raw) as VSwitchTemplateRef;
	} catch { vswitch_ref = null; }
	try {
		const raw = str('sg_ref_json', '');
		if (raw && raw !== 'null') security_group_ref = JSON.parse(raw) as SecurityGroupTemplateRef;
	} catch { security_group_ref = null; }

	const os_type_raw = String(fd.get('os_type') ?? '').trim();
	return mergeEcsOsIntoState({
		template_name:         str('name', 'Elastic Compute Service'),
		template_description:  str('description'),
		resource_logical_name: sanitizeLogicalName(str('resource_logical_name', 'ECSInstance')) || 'ECSInstance',
		instance_name:         str('instance_name'),
		host_name:             str('host_name'),
		billing_method:        sel('billing_method', 'PayAsYouGo'),
		organization:          str('organization'),
		project:               str('project'),
		period_unit:           sel('period_unit', 'Month'),
		period:                int('period', 1),
		auto_renew:            bool('auto_renew'),
		instance_family:       str('instance_family', 's7-k'),
		instance_type:         str('instance_type'),
		quantity:              int('quantity', 1),
		image_type:            sel('image_type', 'PublicImage'),
		os_family:             str('os_family', ''),
		os_version:            str('os_version'),
		image_id:              str('image_id'),
		security_hardening:    bool('security_hardening'),
		system_disk_category:  str('system_disk_category', 'cloud_sperf'),
		system_disk_size:      int('system_disk_size', 40),
		data_disks,
		network_mode:          sel('network_mode', 'manual'),
		vpc_ref,
		vswitch_ref,
		vpc_id:                str('vpc_id'),
		vswitch_id:            str('vswitch_id'),
		private_ip_mode:       sel('private_ip_mode', 'auto'),
		private_ip_address:    str('private_ip_address'),
		allocate_public_ip:    str('allocate_public_ip') === 'true',
		public_bandwidth:      int('public_bandwidth', 5),
		security_group_id:     str('security_group_id'),
		security_group_ref,
		login_method:          sel('login_method', 'Password'),
		password:              String(fd.get('ecs_password') ?? '').trim(),
		confirm_password:      String(fd.get('ecs_confirm_password') ?? fd.get('ecs_password') ?? '').trim(),
		key_pair_name:         str('key_pair_name'),
		vnc_password:          String(fd.get('vnc_password') ?? '').trim(),
		admin_user:            str('admin_user', 'djezzy-admin'),
		admin_password:        String(fd.get('admin_password') ?? ''),
		user_data_enabled:     bool('user_data_enabled'),
		user_data:             str('user_data'),
		tags,
		...(os_type_raw ? { os_type: sel('os_type', 'Linux') } : {})
	}) as EcsFormState;
}

function parseEipFormData(fd: FormData): EipFormState {
	const str = (key: string, fallback = '') => String(fd.get(key) ?? fallback).trim();
	const int = (key: string, fallback: number) => Math.max(1, parseInt(String(fd.get(key) ?? fallback), 10) || fallback);
	const sel = <T extends string>(key: string, fallback: T) => (str(key) || fallback) as T;

	return {
		template_name:         str('name', 'Elastic IP Address'),
		template_description:  str('description'),
		resource_logical_name: str('resource_logical_name', 'Eip'),
		eip_name:              str('eip_name', 'pfe-eip'),
		organization:          str('organization'),
		resource_set:          str('resource_set'),
		region:                FIXED_REGION_ID,
		bandwidth:             int('bandwidth', 5),
		internet_charge_type:  sel('internet_charge_type', 'PayByBandwidth'),
		quantity:              int('quantity', 1)
	};
}

function toPascalCase(str: string): string {
	return str.replace(/[-_](\w)/g, (_, c) => c.toUpperCase()).replace(/^\w/, (c) => c.toUpperCase());
}

function toTemplateType(serviceType: string): string {
	const map: Record<string, string> = {
		VPC: 'vpc',
		VSwitch: 'vswitch',
		SecurityGroup: 'security-group',
		ECS: 'ecs',
		EIP: 'eip',
		NATGateway: 'nat-gateway',
		SLB: 'slb',
		NAS: 'nas',
		RDS: 'rds',
		AutoScaling: 'auto-scaling',
		Kubernetes: 'kubernetes',
		ContainerRegistry: 'container-registry',
		VPNGateway: 'vpn-gateway',
		SSLServer: 'ssl-server',
		SSLClient: 'ssl-client',
		OSS: 'oss',
		BlockStorage: 'block-storage',
		AntiDDoS: 'anti-ddos',
		WAF: 'waf',
		ServerGuard: 'server-guard',
		CloudMonitor: 'cloud-monitor',
		LogService: 'log-service'
	};
	return map[serviceType] ?? '';
}

function parseSecurityGroupFormData(fd: FormData): SecurityGroupFormState {
	const str = (key: string, fallback = '') => String(fd.get(key) ?? fallback).trim();
	let vpc_ref: SecurityGroupVpcRef | null = null;
	let inbound_rules: SecurityGroupFormState['inbound_rules'] = [];
	try {
		const raw = str('vpc_ref_json', '');
		if (raw && raw !== 'null') vpc_ref = JSON.parse(raw) as SecurityGroupVpcRef;
	} catch {
		vpc_ref = null;
	}
	try {
		inbound_rules = JSON.parse(str('inbound_rules_json', '[]'));
	} catch {
		inbound_rules = [];
	}

	return {
		template_name: str('name', 'Security Group'),
		template_description: str('description'),
		sg_logical_name: sanitizeSecurityGroupLogicalName(str('sg_logical_name', 'SecurityGroup')) || 'SecurityGroup',
		sg_name: str('sg_name'),
		description: str('sg_description'),
		organization: str('organization'),
		resource_set: str('resource_set'),
		region: FIXED_REGION_ID,
		vpc_template_id: str('vpc_template_id'),
		vpc_ref,
		inbound_rules
	};
}

function sanitizeReturnTo(value: string | null): string | null {
	if (!value || !value.startsWith('/')) return null;
	return value.startsWith('//') ? null : value;
}

function appendQueryParam(path: string, key: string, value: string): string {
	const u = new URL(path, 'http://local');
	u.searchParams.set(key, value);
	return u.pathname + (u.search ? u.search : '') + (u.hash ? u.hash : '');
}

function parseVSwitchFormData(fd: FormData): VSwitchFormState {
	const str = (key: string, fallback = '') => String(fd.get(key) ?? fallback).trim();
	let vpc_ref: VSwitchVpcRef | null = null;
	try {
		const raw = str('vpc_ref_json', '');
		if (raw && raw !== 'null') vpc_ref = JSON.parse(raw) as VSwitchVpcRef;
	} catch {
		vpc_ref = null;
	}

	return {
		template_name:         str('name', 'VSwitch'),
		template_description:  str('description'),
		vswitch_logical_name:  sanitizeVSwitchLogicalName(str('vswitch_logical_name', 'VSwitch')) || 'VSwitch',
		vswitch_name:          str('vswitch_name'),
		zone_id:               str('zone_id', FIXED_ZONE_ID),
		vswitch_cidr_block:    str('vswitch_cidr_block'),
		region:                FIXED_REGION_ID,
		vpc_template_id:       str('vpc_template_id'),
		vpc_ref
	};
}

function parseVpcFormData(fd: FormData): VpcFormState {
	const str  = (key: string, fallback = '') => String(fd.get(key) ?? fallback).trim();
	const bool = (key: string, fallback = false) => {
		const v = fd.get(key);
		if (v === null) return fallback;
		// Backwards compatible: old UI used yes/no in a select.
		return v === 'true' || v === 'on' || v === 'yes';
	};
	const sel = <T extends string>(key: string, fallback: T) => (str(key) || fallback) as T;

	let tags: Array<{ key: string; value: string }> = [];
	try { tags = JSON.parse(str('tags_json', '[]')); } catch { tags = []; }

	return {
		template_name:         str('name',                  'Virtual Private Cloud'),
		template_description:  str('description'),
		resource_logical_name: sanitizeVpcLogicalName(str('resource_logical_name', 'Vpc')) || 'Vpc',
		vpc_name:              str('vpc_name',              'pfe-vpc-test'),
		organization:          str('organization'),
		resource_set:          str('resource_set'),
		// Persist region (not zone). Zone is stored separately in zone_id.
		region:                FIXED_REGION_ID,
		cidr_mode:             sel('cidr_mode',             'recommended'),
		vpc_cidr_block:        str('vpc_cidr_block'),
		enable_ipv6:           bool('enable_ipv6'),
		vpc_description:       str('vpc_description'),
		// Always create the embedded/default VSwitch for a VPC template
		create_vswitch:        true,
		vswitch_logical_name:  sanitizeVpcLogicalName(str('vswitch_logical_name', 'VSwitch')) || 'VSwitch',
		vswitch_name:          str('vswitch_name',          'pfe-vswitch-test'),
		zone_id:               str('zone_id',               FIXED_ZONE_ID),
		vswitch_cidr_block:    str('vswitch_cidr_block'),
		tags
	};
}
