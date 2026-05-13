import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	getTemplateById,
	updateTemplate,
	getVpcTemplatesByUser,
	getSecurityGroupTemplatesByUser
} from '$lib/server/db/queries/templates';
import { CATEGORY_FIELDS } from '$lib/utils/constants';
import {
	generateEcsTemplate,
	sanitizeLogicalName,
	validateEcsVncAdminFields,
	validateDjezzyInstancePasswordPolicy
} from '$lib/utils/ecs-template.js';
import type { EcsFormState } from '$lib/utils/ecs-template.js';
import { mergeEcsOsIntoState } from '$lib/utils/djezzy-operating-systems.js';
import { generateVpcTemplate, sanitizeVpcLogicalName, isValidCidr } from '$lib/utils/vpc-template.js';
import type { VpcFormState, VpcTemplateRef } from '$lib/utils/vpc-template.js';
import type { SecurityGroupTemplateRef } from '$lib/utils/security-group-template.js';
import type { VSwitchTemplateRef } from '$lib/utils/vswitch-template.js';
import { FIXED_REGION_ID, FIXED_ZONE_ID } from '$lib/utils/cloud-region.js';

export const load: PageServerLoad = async ({ params, locals }) => {
	const template = await getTemplateById(params.id, locals.user!.id);
	if (!template) error(404, 'Template not found');
	if (template.user_id !== locals.user!.id) error(403, 'Forbidden');

	const fields = CATEGORY_FIELDS[template.category_slug] ?? [];

	const vpcTemplates = template.category_slug === 'compute'
		? await getVpcTemplatesByUser(locals.user!.id)
		: [];
	const sgTemplates = template.category_slug === 'compute'
		? await getSecurityGroupTemplatesByUser(locals.user!.id)
		: [];

	return { template, fields, vpcTemplates, sgTemplates };
};

export const actions: Actions = {
	default: async ({ request, params, locals }) => {
		const fd = await request.formData();
		const name        = String(fd.get('name') ?? '').trim();
		const description = String(fd.get('description') ?? '').trim();
		const is_public   = fd.get('is_public') === 'on';

		if (!name || name.length < 2) {
			return fail(422, { errors: { name: 'Template name must be at least 2 characters.' } });
		}

		const existing = await getTemplateById(params.id, locals.user!.id);
		if (!existing) error(404, 'Template not found');

		const templateType = (existing.content_json as any)?.template_type;

		// ── ECS path ──────────────────────────────────────────────────────────────
		if (templateType === 'ecs' || existing.category_slug === 'compute') {
			const ecs = parseEcsFormData(fd);

			const errors: Record<string, string> = {};
			if (!ecs.instance_type)   errors.instance_type   = 'Instance type is required.';
			if (!ecs.image_id)        errors.image_id        = 'Image ID is required.';
			if (ecs.system_disk_size < 40) errors.system_disk_size = 'System disk must be at least 40 GB.';
			if (ecs.quantity < 1)     errors.quantity        = 'Quantity must be at least 1.';
			if (ecs.allocate_public_ip && ecs.public_bandwidth < 1)
				errors.public_bandwidth = 'Bandwidth must be at least 1 Mbps.';
			if (ecs.resource_logical_name && !/^[A-Za-z][A-Za-z0-9_]*$/.test(ecs.resource_logical_name))
				errors.resource_logical_name = 'Must start with a letter; only letters, digits and _ allowed.';
			if (ecs.network_mode === 'vpc_template' && !ecs.vpc_ref)
				errors.network_mode = 'Select a VPC template before saving.';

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

			const rosTemplate = generateEcsTemplate(ecs);
			const {
				password: _pw,
				confirm_password: _cpw,
				vnc_password: _vnc,
				admin_password: _adm,
				...safeParams
			} = ecs;

			const existingContent = existing.content_json as any;
			const updatedContent = {
				ros_template:    rosTemplate,
				template_type:   'ecs',
				ecs_parameters:  safeParams,
				ssh_private_key: existingContent?.ssh_private_key,
				ssh_public_key:  existingContent?.ssh_public_key
			};

			const updated = await updateTemplate(params.id, locals.user!.id, {
				name,
				description: description || undefined,
				contentJson: updatedContent,
				previewText: JSON.stringify(rosTemplate, null, 2).slice(0, 500),
				isPublic:    is_public
			});
			if (!updated) error(404, 'Template not found');
			redirect(302, `/my-templates/${params.id}`);
		}

		// ── VPC path ──────────────────────────────────────────────────────────────
		if (templateType === 'vpc' || existing.category_slug === 'network') {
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
			const updatedContent = {
				ros_template:   rosTemplate,
				template_type:  'vpc',
				vpc_parameters: vpc
			};

			const updated = await updateTemplate(params.id, locals.user!.id, {
				name,
				description: description || undefined,
				contentJson: updatedContent,
				previewText: JSON.stringify(rosTemplate, null, 2).slice(0, 500),
				isPublic:    is_public
			});
			if (!updated) error(404, 'Template not found');
			redirect(302, `/my-templates/${params.id}`);
		}

		// ── Generic path (all other categories) ──────────────────────────────────
		const fields = CATEGORY_FIELDS[existing.category_slug] ?? [];
		const parameters: Record<string, string> = {};

		for (const field of fields) {
			const val = fd.get(field.name);
			if (val !== null && String(val).trim() !== '') {
				parameters[field.name] = String(val).trim();
			}
		}

		const rosType = `ALIYUN::${toPascalCase(existing.category_slug)}::Resource`;
		if (rosType.includes('Compute')) {
			error(400, `Refusing to save invalid resource type: ${rosType}`);
		}

		const contentJson = {
			ROSTemplateFormatVersion: '2015-09-01',
			Description: description || `${name} — generated by InfraCode`,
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

		const updated = await updateTemplate(params.id, locals.user!.id, {
			name,
			description: description || undefined,
			contentJson,
			previewText: JSON.stringify(contentJson, null, 2).slice(0, 500),
			isPublic: is_public
		});

		if (!updated) error(404, 'Template not found');

		redirect(302, `/my-templates/${params.id}`);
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
		network_mode:          sel('network_mode', 'vpc_template'),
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

function parseVpcFormData(fd: FormData): VpcFormState {
	const str  = (key: string, fallback = '') => String(fd.get(key) ?? fallback).trim();
	const bool = (key: string, fallback = false) => {
		const v = fd.get(key);
		if (v === null) return fallback;
		return v === 'true' || v === 'on';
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
		region:                FIXED_REGION_ID,
		cidr_mode:             sel('cidr_mode',             'recommended'),
		vpc_cidr_block:        str('vpc_cidr_block'),
		enable_ipv6:           bool('enable_ipv6'),
		vpc_description:       str('vpc_description'),
		create_vswitch:        bool('create_vswitch',       true),
		vswitch_logical_name:  sanitizeVpcLogicalName(str('vswitch_logical_name', 'VSwitch')) || 'VSwitch',
		vswitch_name:          str('vswitch_name',          'pfe-vswitch-test'),
		zone_id:               str('zone_id',               FIXED_ZONE_ID),
		vswitch_cidr_block:    str('vswitch_cidr_block'),
		tags
	};
}

function toPascalCase(str: string): string {
	return str.replace(/[-_](\w)/g, (_, c) => c.toUpperCase()).replace(/^\w/, (c) => c.toUpperCase());
}
