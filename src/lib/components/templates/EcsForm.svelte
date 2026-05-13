<script lang="ts">
	import {
		FileText, CreditCard, Cpu, Monitor, HardDrive,
		Network, Shield, Settings, Plus, Trash2, Eye, EyeOff, Wand2, RefreshCw
	} from 'lucide-svelte';
	import TextField from '$lib/components/ui/TextField.svelte';
	import SelectField from '$lib/components/ui/SelectField.svelte';
	import TextareaField from '$lib/components/ui/TextareaField.svelte';
	import {
		INSTANCE_FAMILIES,
		INSTANCE_TYPES,
		DISK_CATEGORIES,
		defaultEcsForm,
		generateEcsJson,
		sanitizeLogicalName,
		coerceDjezzyInstanceTypeFormValue,
		validateEcsVncAdminFields,
		validateDjezzyInstancePasswordPolicy
	} from '$lib/utils/ecs-template.js';
	import type { EcsFormState } from '$lib/utils/ecs-template.js';
	import {
		OS_FAMILY_KEYS,
		listVersionKeys,
		listImages,
		defaultImageIdFor,
		familyLabel,
		mergeEcsOsIntoState
	} from '$lib/utils/djezzy-operating-systems.js';
	import type { VpcTemplateSummary, VpcTemplateRef } from '$lib/utils/vpc-template.js';
	import type { SecurityGroupTemplateSummary, SecurityGroupTemplateRef } from '$lib/utils/security-group-template.js';
	import type { VSwitchTemplateSummary, VSwitchTemplateRef } from '$lib/utils/vswitch-template.js';
	import { FIXED_REGION_ID, matchesDjezzyCloudRegion } from '$lib/utils/cloud-region.js';
	import { browser } from '$app/environment';
	import { page } from '$app/stores';

	let {
		yaml = $bindable(''),
		hasErrors = $bindable(false),
		form,
		vpcTemplates = [],
		sgTemplates = [],
		vSwitchTemplates = [],
		initialState = null,
		initialPublic = false
	}: {
		yaml?: string;
		hasErrors?: boolean;
		form?: any;
		vpcTemplates?: VpcTemplateSummary[];
		sgTemplates?: SecurityGroupTemplateSummary[];
		vSwitchTemplates?: VSwitchTemplateSummary[];
		initialState?: Partial<EcsFormState> | null;
		initialPublic?: boolean;
	} = $props();

	function buildInitialEcsState(): EcsFormState {
		let merged: Record<string, unknown> = { ...defaultEcsForm(), ...(initialState ?? {}) };
		if (browser && !initialState) {
			const cached = sessionStorage.getItem('infracode:ecs-create-state');
			if (cached) {
				try {
					merged = { ...merged, ...JSON.parse(cached) };
				} catch {
					// Ignore invalid session cache.
				}
			}
		}
		return mergeEcsOsIntoState(merged) as unknown as EcsFormState;
	}

	let s = $state<EcsFormState>(buildInitialEcsState());

	// Live JSON preview — updates on every state change
	$effect(() => {
		yaml = generateEcsJson(s);
		if (browser) {
			sessionStorage.setItem('infracode:ecs-create-state', JSON.stringify(s));
		}
	});

	// ── Derived ──────────────────────────────────────────────────────────────────
	/** Djezzy Cloud only deploys ECS7K shapes — hide Alibaba-only families in the UI. */
	let familiesForUi = $derived(
		matchesDjezzyCloudRegion(FIXED_REGION_ID)
			? INSTANCE_FAMILIES.filter((f) => f.value === 's7-k')
			: INSTANCE_FAMILIES
	);
	let filteredTypes  = $derived(INSTANCE_TYPES.filter((t) => t.family === s.instance_family));
	let instanceInfo   = $derived(INSTANCE_TYPES.find((t) => t.value === s.instance_type));

	$effect(() => {
		if (!matchesDjezzyCloudRegion(FIXED_REGION_ID)) return;
		if (s.instance_family !== 's7-k') {
			s.instance_family = 's7-k';
		}
		const types = INSTANCE_TYPES.filter((t) => t.family === s.instance_family);
		if (types.length > 0 && !types.some((t) => t.value === s.instance_type)) {
			s.instance_type = coerceDjezzyInstanceTypeFormValue(s.instance_type);
		}
	});
	let osVersionKeys = $derived(listVersionKeys(s.os_family));
	let osImages = $derived(listImages(s.os_family, s.os_version));

	// Password must match Djezzy ROS rules (see ensureDjezzyRosInstancePassword / Parameter.Password)
	function ecsLoginPasswordError(pwd: string): string {
		const p = (pwd ?? '').trim();
		if (!p) return 'Password is required.';
		return validateDjezzyInstancePasswordPolicy(pwd);
	}

	let vncAdminFieldErrors = $derived(validateEcsVncAdminFields(s));

	let errors = $derived({
		resource_logical_name:
			s.resource_logical_name && !/^[A-Za-z][A-Za-z0-9_]*$/.test(s.resource_logical_name)
				? 'Start with a letter; only letters, digits and _ allowed'
				: '',
		instance_name:
			s.instance_name && !/^[a-z][a-z0-9-]*$/.test(s.instance_name)
				? 'Lowercase letters, digits and hyphens only'
				: '',
		system_disk_size: s.system_disk_size < 40 ? 'Minimum 40 GB' : '',
		quantity:         s.quantity < 1 ? 'Minimum is 1' : '',
		public_bandwidth: s.allocate_public_ip && s.public_bandwidth < 1 ? 'Minimum 1 Mbps' : '',
		password:         s.login_method === 'Password' ? ecsLoginPasswordError(s.password) : '',
		confirm_password:
			s.login_method === 'Password' && s.password && s.password !== s.confirm_password
				? 'Passwords do not match'
				: '',
		vnc_password: vncAdminFieldErrors.vnc_password,
		admin_user: vncAdminFieldErrors.admin_user,
		admin_password: vncAdminFieldErrors.admin_password
	});

	// Expose form-level error state to parent so it can disable submit
	$effect(() => {
		hasErrors = Object.values(errors).some(Boolean);
	});

	// ── Event handlers ────────────────────────────────────────────────────────────
	function onFamilyChange(e: Event) {
		const family = (e.target as HTMLSelectElement).value;
		s.instance_family = family;
		const types = INSTANCE_TYPES.filter((t) => t.family === family);
		if (types.length > 0) s.instance_type = types[0].value;
	}

	function onOsFamilyChange(e: Event) {
		const family = (e.target as HTMLSelectElement).value;
		s.os_family = family;
		const vkeys = listVersionKeys(family);
		s.os_version = vkeys[0] ?? s.os_version;
		s.image_id = defaultImageIdFor(s.os_family, s.os_version);
	}

	function onOsVersionKeyChange(e: Event) {
		const vk = (e.target as HTMLSelectElement).value;
		s.os_version = vk;
		s.image_id = defaultImageIdFor(s.os_family, vk);
	}

	function onCatalogImageChange(e: Event) {
		s.image_id = (e.target as HTMLSelectElement).value;
	}

	function addDisk()           { s.data_disks.push({ category: 'cloud_sperf', size: 100 }); }
	function removeDisk(i: number) { s.data_disks.splice(i, 1); }
	function addTag()            { s.tags.push({ key: '', value: '' }); }
	function removeTag(i: number)  { s.tags.splice(i, 1); }

	function onNetworkModeChange(mode: 'vpc_template' | 'manual') {
		s.network_mode = mode;
		if (mode === 'manual') { s.vpc_ref = null; s.vswitch_ref = null; }
	}

	function onVpcTemplateSelect(id: string) {
		const t = vpcTemplates.find((v) => v.id === id);
		if (!t) {
			s.vpc_ref = null;
			s.vswitch_ref = null;
			s.network_mode = 'manual';
			return;
		}
		// Selecting a VPC template means we're deploying a complete, self-contained network stack.
		s.network_mode = 'vpc_template';
		s.vpc_ref = {
			template_id:          t.id,
			template_name:        t.name,
			vpc_logical_name:     t.resource_logical_name,
			vpc_name:             t.vpc_name,
			vpc_cidr_block:       t.vpc_cidr_block,
			create_vswitch:       t.create_vswitch,
			vswitch_logical_name: t.vswitch_logical_name,
			vswitch_name:         t.vswitch_name,
			vswitch_cidr_block:   t.vswitch_cidr_block
		} satisfies VpcTemplateRef;
		s.organization = t.organization;
		s.project = t.resource_set;

		// Auto-select the embedded VSwitch when the VPC has one
		if (t.create_vswitch && t.vswitch_logical_name) {
			s.vswitch_ref = {
				template_id:          `vpc:${t.id}`,
				template_name:        `${t.vswitch_name || 'VSwitch'} (embedded in VPC)`,
				vswitch_logical_name: t.vswitch_logical_name,
				vswitch_name:         t.vswitch_name,
				vswitch_cidr_block:   t.vswitch_cidr_block,
				zone_id:              '',
				vpc_ref:              null
			} satisfies VSwitchTemplateRef;
		} else if (s.vswitch_ref?.template_id?.startsWith('vpc:')) {
			s.vswitch_ref = null;
		}
	}

	function onSecurityGroupSelect(id: string) {
		const selected = sgTemplates.find((sg) => sg.id === id);
		if (!selected) {
			s.security_group_ref = null;
			s.security_group_id = '';
			return;
		}
		s.security_group_ref = {
			template_id: selected.id,
			template_name: selected.name,
			sg_logical_name: selected.sg_logical_name,
			sg_name: selected.sg_name,
			vpc_ref: selected.vpc_ref
		} satisfies SecurityGroupTemplateRef;
		s.security_group_id = selected.sg_logical_name;
	}

	// All selectable VSwitch options: embedded one from VPC (if any) + standalone templates
	let allVSwitchOptions = $derived(
		(() => {
			const standalone = s.vpc_ref
				? vSwitchTemplates.filter((vs) => vs.vpc_template_id === s.vpc_ref!.template_id)
				: vSwitchTemplates;
			if (s.vpc_ref?.create_vswitch && s.vpc_ref.vswitch_logical_name) {
				const embedded: VSwitchTemplateSummary = {
					id:                   `vpc:${s.vpc_ref.template_id}`,
					name:                 `${s.vpc_ref.vswitch_name || 'VSwitch'} (embedded in VPC)`,
					vswitch_logical_name: s.vpc_ref.vswitch_logical_name,
					vswitch_name:         s.vpc_ref.vswitch_name,
					vswitch_cidr_block:   s.vpc_ref.vswitch_cidr_block,
					zone_id:              '',
					vpc_ref:              null,
					region:               FIXED_REGION_ID,
					vpc_template_id:      s.vpc_ref.template_id
				};
				return [embedded, ...standalone];
			}
			return standalone;
		})()
	);

	// Link to create a standalone VSwitch linked to the current page (optional shortcut)
	let createVSwitchHref = $derived(
		`/templates/network/create?template=VSwitch&from=ecs&returnTo=${encodeURIComponent($page.url.pathname + $page.url.search)}`
	);

	function onVSwitchTemplateSelect(id: string) {
		if (!id) { s.vswitch_ref = null; return; }

		// Embedded VSwitch (synthetic id like "vpc:<templateId>")
		if (id.startsWith('vpc:') && s.vpc_ref?.create_vswitch) {
			s.vswitch_ref = {
				template_id:          id,
				template_name:        `${s.vpc_ref.vswitch_name || 'VSwitch'} (embedded in VPC)`,
				vswitch_logical_name: s.vpc_ref.vswitch_logical_name,
				vswitch_name:         s.vpc_ref.vswitch_name,
				vswitch_cidr_block:   s.vpc_ref.vswitch_cidr_block,
				zone_id:              '',
				vpc_ref:              null
			} satisfies VSwitchTemplateRef;
			return;
		}

		// Standalone VSwitch template
		const t = vSwitchTemplates.find((vs) => vs.id === id);
		if (!t) { s.vswitch_ref = null; return; }
		s.vswitch_ref = {
			template_id:          t.id,
			template_name:        t.name,
			vswitch_logical_name: t.vswitch_logical_name,
			vswitch_name:         t.vswitch_name,
			vswitch_cidr_block:   t.vswitch_cidr_block,
			zone_id:              t.zone_id,
			vpc_ref:              t.vpc_ref
		} satisfies VSwitchTemplateRef;
	}

	// If we were redirected back after creating a dependency template, auto-select it.
	$effect(() => {
		if (!browser) return;
		const qp = $page.url.searchParams;

		const prefillVpc = qp.get('prefillVpcTemplateId');
		if (prefillVpc && (!s.vpc_ref || s.vpc_ref.template_id !== prefillVpc)) {
			onVpcTemplateSelect(prefillVpc);
		}

		const prefillVSwitch = qp.get('prefillVSwitchTemplateId');
		if (prefillVSwitch && (!s.vswitch_ref || s.vswitch_ref.template_id !== prefillVSwitch)) {
			onVSwitchTemplateSelect(prefillVSwitch);
		}

		const prefillSg = qp.get('prefillSecurityGroupTemplateId');
		if (prefillSg && (!s.security_group_ref || s.security_group_ref.template_id !== prefillSg)) {
			onSecurityGroupSelect(prefillSg);
		}
	});

	// Password show/hide
	let showPwd  = $state(false);
	let showPwd2 = $state(false);
	let showVncPwd = $state(false);
	let showAdminPwd = $state(false);

	// Password strength (0–4 = number of character types present)
	let pwdStrength = $derived(
		s.login_method === 'Password' && s.password
			? [/[A-Z]/, /[a-z]/, /[0-9]/, /[!@$%^&*()\-=+]/]
				.filter((r) => r.test(s.password)).length
			: 0
	);

	// Password suggestion generator
	function generatePassword(): string {
		const u   = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
		const l   = 'abcdefghjkmnpqrstuvwxyz';
		const d   = '23456789';
		const sym = '!@%^&*()-=+';
		const pick = (src: string) => src[Math.floor(Math.random() * src.length)];
		const all = u + l + d + sym;
		const chars = [pick(u), pick(u), pick(l), pick(l), pick(d), pick(d), pick(sym)];
		while (chars.length < 12) chars.push(pick(all));
		return chars.sort(() => Math.random() - 0.5).join('');
	}

	/** 8 alphanumeric chars — safe for VNC / single-quoted shell fragments. */
	function generateVncPassword8(): string {
		const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
		let out = '';
		for (let i = 0; i < 8; i++) {
			out += chars[Math.floor(Math.random() * chars.length)];
		}
		return out;
	}

	let suggestedPasswords = $state<string[]>([]);
	let showSuggestions    = $state(false);

	let suggestedVncPasswords = $state<string[]>([]);
	let showVncSuggestions    = $state(false);

	let suggestedAdminPasswords = $state<string[]>([]);
	let showAdminSuggestions    = $state(false);

	function openSuggestions() {
		suggestedPasswords = [generatePassword(), generatePassword(), generatePassword()];
		showSuggestions = true;
	}

	function openVncSuggestions() {
		suggestedVncPasswords = [generateVncPassword8(), generateVncPassword8(), generateVncPassword8()];
		showVncSuggestions = true;
	}

	function openAdminPasswordSuggestions() {
		suggestedAdminPasswords = [generatePassword(), generatePassword(), generatePassword()];
		showAdminSuggestions = true;
	}

	function applySuggestion(pwd: string) {
		s.password = pwd;
		s.confirm_password = pwd;
		showSuggestions = false;
		showPwd = true;
	}

	function applyVncSuggestion(pwd: string) {
		s.vnc_password = pwd;
		showVncSuggestions = false;
	}

	function applyAdminPasswordSuggestion(pwd: string) {
		s.admin_password = pwd;
		showAdminSuggestions = false;
		showAdminPwd = true;
	}

</script>

<!-- Hidden inputs sent to server -->
<input type="hidden" name="_template_type"  value="ecs" />
<input type="hidden" name="data_disks_json" value={JSON.stringify(s.data_disks)} />
<input type="hidden" name="tags_json"       value={JSON.stringify(s.tags)} />
<input type="hidden" name="network_mode"       value={s.network_mode} />
<input type="hidden" name="vpc_ref_json"       value={JSON.stringify(s.vpc_ref)} />
<input type="hidden" name="vswitch_ref_json"   value={JSON.stringify(s.vswitch_ref)} />
<input type="hidden" name="sg_ref_json"        value={JSON.stringify(s.security_group_ref)} />
<input type="hidden" name="security_group_id" value={s.security_group_id} />

<div class="space-y-4">

	<!-- ── 1. General Information ───────────────────────────────────────────── -->
	<section class="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
		<div class="bg-gray-50 px-4 py-2.5 border-b border-gray-100 flex items-center gap-2">
			<FileText size={13} class="text-indigo-500" />
			<span class="text-xs font-semibold text-gray-500 uppercase tracking-wider">General Information</span>
		</div>
		<div class="p-4 space-y-3">
			<TextField
				name="name"
				label="Template Name"
				placeholder="e.g. My ECS Instance"
				bind:value={s.template_name}
				error={form?.errors?.name as string ?? ''}
				required
			/>
			<TextareaField
				name="description"
				label="Template Description"
				placeholder="Describe what this template deploys…"
				rows={2}
				bind:value={s.template_description}
			/>
			<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
				<TextField
					name="resource_logical_name"
					label="Resource Logical Name"
					placeholder="e.g. ECSInstance"
					bind:value={s.resource_logical_name}
					error={errors.resource_logical_name}
					hint="Identifier used inside the ROS template"
					required
				/>
				<TextField
					name="instance_name"
					label="Instance Name"
					placeholder="e.g. pfe-ecs-web-01"
					bind:value={s.instance_name}
					error={errors.instance_name}
					required
				/>
			</div>
			<TextField
				name="host_name"
				label="Host Name"
				placeholder="e.g. pfe-host-01"
				bind:value={s.host_name}
				hint="Hostname visible inside the OS"
			/>
		</div>
	</section>

	<!-- ── 2. Billing ──────────────────────────────────────────────────────── -->
	<section class="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
		<div class="bg-gray-50 px-4 py-2.5 border-b border-gray-100 flex items-center gap-2">
			<CreditCard size={13} class="text-indigo-500" />
			<span class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Billing</span>
		</div>
		<div class="p-4 space-y-3">
			<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
				<div>
					<label for="billing_method" class="block text-sm font-medium text-gray-700 mb-1.5">
						Billing Method <span class="text-brand">*</span>
					</label>
					<select
						id="billing_method"
						name="billing_method"
						bind:value={s.billing_method}
						class="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
					>
						<option value="PayAsYouGo">Pay-As-You-Go (PostPaid)</option>
						<option value="Subscription">Subscription (PrePaid)</option>
					</select>
				</div>
				<TextField name="organization" label="Organization" placeholder="Resource Group" bind:value={s.organization} disabled={!!s.vpc_ref} />
			</div>
			<TextField name="project" label="Resource Set" placeholder="Project tag" bind:value={s.project} disabled={!!s.vpc_ref} />

			{#if s.billing_method === 'Subscription'}
				<div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 border-t border-dashed border-gray-200">
					<div>
						<label for="period_unit" class="block text-sm font-medium text-gray-700 mb-1.5">Period Unit</label>
						<select
							id="period_unit"
							name="period_unit"
							bind:value={s.period_unit}
							class="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
						>
							<option value="Month">Month</option>
							<option value="Year">Year</option>
						</select>
					</div>
					<TextField
						name="period"
						label="Period"
						type="number"
						placeholder="1"
						bind:value={s.period as unknown as string}
						hint={s.period_unit === 'Month' ? '1–12 months' : '1–5 years'}
					/>
					<div class="flex flex-col justify-end pb-0.5">
						<label class="flex items-center gap-2 cursor-pointer select-none">
							<input
								type="checkbox"
								name="auto_renew"
								bind:checked={s.auto_renew}
								class="w-4 h-4 rounded border-gray-300 text-brand focus:ring-brand/30"
							/>
							<span class="text-sm text-gray-700">Auto Renew</span>
						</label>
					</div>
				</div>
			{/if}
		</div>
	</section>

	<!-- ── 3. Instance & Compute ─────────────────────────────────────────────── -->
	<section class="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
		<div class="bg-gray-50 px-4 py-2.5 border-b border-gray-100 flex items-center gap-2">
			<Cpu size={13} class="text-indigo-500" />
			<span class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Instance & Compute</span>
		</div>
		<div class="p-4 space-y-3">
			<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
				<div>
					<label for="instance_family" class="block text-sm font-medium text-gray-700 mb-1.5">
						Instance Family <span class="text-brand">*</span>
					</label>
					<select
						id="instance_family"
						name="instance_family"
						value={s.instance_family}
						onchange={onFamilyChange}
						class="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
					>
						{#each familiesForUi as fam}
							<option value={fam.value}>{fam.label}</option>
						{/each}
					</select>
				</div>
				<div>
					<label for="instance_type" class="block text-sm font-medium text-gray-700 mb-1.5">
						Instance Type <span class="text-brand">*</span>
					</label>
					<select
						id="instance_type"
						name="instance_type"
						bind:value={s.instance_type}
						class="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
					>
						{#each filteredTypes as t}
							<option value={t.value}>
								{t.rosType} — {t.vcpu} vCPU, {t.memory} GB
								{#if t.priceDaMonth != null}
									(~{t.priceDaMonth.toLocaleString('fr-DZ')} DA/mois)
								{/if}
							</option>
						{/each}
					</select>
				</div>
			</div>

			{#if instanceInfo}
				<div class="flex gap-2">
					<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-medium">
						<Cpu size={11} /> {instanceInfo.vcpu} vCPU
					</span>
					<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-medium">
						{instanceInfo.memory} GB RAM
					</span>
				</div>
			{/if}

			<TextField
				name="quantity"
				label="Quantity"
				type="number"
				placeholder="1"
				bind:value={s.quantity as unknown as string}
				error={errors.quantity}
				hint="Number of identical instances to create"
				required
			/>
		</div>
	</section>

	<!-- ── 4. Image Configuration ───────────────────────────────────────────── -->
	<section class="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
		<div class="bg-gray-50 px-4 py-2.5 border-b border-gray-100 flex items-center gap-2">
			<Monitor size={13} class="text-indigo-500" />
			<span class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Image Configuration</span>
		</div>
		<div class="p-4 space-y-3">
			<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
				<div>
					<label for="image_type" class="block text-sm font-medium text-gray-700 mb-1.5">Image Type</label>
					<select
						id="image_type"
						name="image_type"
						bind:value={s.image_type}
						class="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
					>
						<option value="PublicImage">Public Image</option>
						<option value="CustomImage">Custom Image</option>
						<option value="SharedImage">Shared Custom Image</option>
					</select>
				</div>
				<div>
					<label for="os_family" class="block text-sm font-medium text-gray-700 mb-1.5">OS family</label>
					<select
						id="os_family"
						name="os_family"
						value={s.os_family}
						onchange={onOsFamilyChange}
						class="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
					>
						{#each OS_FAMILY_KEYS as fam}
							<option value={fam}>{familyLabel(fam)}</option>
						{/each}
					</select>
				</div>
			</div>

			<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
				<div>
					<label for="os_version" class="block text-sm font-medium text-gray-700 mb-1.5">OS version</label>
					<select
						id="os_version"
						name="os_version"
						value={s.os_version}
						onchange={onOsVersionKeyChange}
						class="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
					>
						{#each osVersionKeys as vk}
							<option value={vk}>{vk}</option>
						{/each}
					</select>
				</div>
				{#if osImages.length > 1}
					<div>
						<label for="catalog_image" class="block text-sm font-medium text-gray-700 mb-1.5">Catalog image</label>
						<select
							id="catalog_image"
							value={s.image_id}
							onchange={onCatalogImageChange}
							class="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
						>
							{#each osImages as img}
								<option value={img.image_id}>{img.name}</option>
							{/each}
						</select>
					</div>
				{/if}
			</div>

			<TextField
				name="image_id"
				label="Image ID"
				placeholder="e.g. centos_7_9_x86_64_20G_alibase_20240802.vhd"
				bind:value={s.image_id}
				hint="Djezzy public catalog id (see console). Adjust for custom/shared images."
				required
			/>

			<label class="flex items-center gap-2.5 cursor-pointer select-none">
				<input
					type="checkbox"
					name="security_hardening"
					bind:checked={s.security_hardening}
					class="w-4 h-4 rounded border-gray-300 text-brand focus:ring-brand/30"
				/>
				<span class="text-sm text-gray-700">Enable Security Hardening / Server Guard</span>
			</label>
		</div>
	</section>

	<!-- ── 5. Storage Configuration ────────────────────────────────────────── -->
	<section class="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
		<div class="bg-gray-50 px-4 py-2.5 border-b border-gray-100 flex items-center gap-2">
			<HardDrive size={13} class="text-indigo-500" />
			<span class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Storage</span>
		</div>
		<div class="p-4 space-y-3">
			<p class="text-xs font-medium text-gray-500">System Disk</p>
			<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
				<div>
					<label for="system_disk_category" class="block text-sm font-medium text-gray-700 mb-1.5">
						Disk Category <span class="text-brand">*</span>
					</label>
					<select
						id="system_disk_category"
						name="system_disk_category"
						bind:value={s.system_disk_category}
						class="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
					>
						{#each DISK_CATEGORIES as d}
							<option value={d.value}>{d.label}</option>
						{/each}
					</select>
				</div>
				<TextField
					name="system_disk_size"
					label="Size (GB)"
					type="number"
					placeholder="40"
					bind:value={s.system_disk_size as unknown as string}
					error={errors.system_disk_size}
					hint="Minimum 40 GB"
					required
				/>
			</div>

			<!-- Data Disks -->
			<div class="pt-2 border-t border-dashed border-gray-200">
				<div class="flex items-center justify-between mb-2">
					<p class="text-xs font-medium text-gray-600">Data Disks</p>
					<button
						type="button"
						onclick={addDisk}
						class="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 font-medium"
					>
						<Plus size={12} /> Add Disk
					</button>
				</div>
				{#each s.data_disks as disk, i}
					<div class="flex gap-2 items-end mb-2">
						<div class="flex-1">
							<label class="block text-xs text-gray-500 mb-1">Category</label>
							<select
								bind:value={disk.category}
								class="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand/30"
							>
								{#each DISK_CATEGORIES as d}
									<option value={d.value}>{d.label}</option>
								{/each}
							</select>
						</div>
						<div class="w-28">
							<label class="block text-xs text-gray-500 mb-1">Size (GB)</label>
							<input
								type="number"
								bind:value={disk.size}
								min="20"
								class="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
							/>
						</div>
						<button
							type="button"
							onclick={() => removeDisk(i)}
							class="mb-0.5 p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
							title="Remove disk"
						>
							<Trash2 size={14} />
						</button>
					</div>
				{/each}

				{#if s.data_disks.length === 0}
					<p class="text-xs text-gray-400 italic">No data disks added.</p>
				{/if}
			</div>
		</div>
	</section>

	<!-- ── 6. Network Configuration ─────────────────────────────────────────── -->
	<section class="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
		<div class="bg-gray-50 px-4 py-2.5 border-b border-gray-100 flex items-center gap-2">
			<Network size={13} class="text-indigo-500" />
			<span class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Network</span>
		</div>
		<div class="p-4 space-y-3">

			<!-- VPC template selector (helper only) -->
			{#if vpcTemplates.length === 0}
				<div class="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
					<p class="font-semibold">No VPC templates found</p>
					<p class="mt-1">Create a VPC template to reuse its config, or paste an existing VPC ID below.</p>
				</div>
			{:else}
				<div>
					<label for="vpc_template_select" class="block text-sm font-medium text-gray-700 mb-1.5">
						VPC Template (optional)
					</label>
					<select
						id="vpc_template_select"
						value={s.vpc_ref?.template_id ?? ''}
						onchange={(e) => onVpcTemplateSelect((e.target as HTMLSelectElement).value)}
						class="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
					>
						<option value="">— Select a VPC template —</option>
						{#each vpcTemplates as v}
							<option value={v.id}>{v.name} — {v.vpc_cidr_block}</option>
						{/each}
					</select>
				</div>

					{#if s.vpc_ref}
					<div class="rounded-lg bg-indigo-50 border border-indigo-100 px-3 py-2 text-xs text-indigo-700">
						VPC: <span class="font-mono font-medium">{s.vpc_ref.vpc_name}</span>
						— <span class="font-mono">{s.vpc_ref.vpc_cidr_block}</span>
					</div>
				{/if}
			{/if}

			<!-- VSwitch template selector (optional — embedded VSwitch from VPC is auto-selected) -->
			<div>
				<div class="flex items-center justify-between mb-1.5">
					<label for="vswitch_template_select" class="block text-sm font-medium text-gray-700">
						VSwitch Template
					</label>
					<a href={createVSwitchHref} class="flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800">
						<Plus size={11} /> Add VSwitch
					</a>
				</div>
				{#if allVSwitchOptions.length === 0}
					<p class="text-xs text-gray-400 italic">
						No VSwitch options found.
						<a href={createVSwitchHref} class="text-indigo-600 hover:text-indigo-800">Create one</a>
						or select a VPC that includes an embedded VSwitch.
					</p>
				{:else}
					<select
						id="vswitch_template_select"
						value={s.vswitch_ref?.template_id ?? ''}
						onchange={(e) => onVSwitchTemplateSelect((e.target as HTMLSelectElement).value)}
						class="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
					>
						<option value="">— Select a VSwitch —</option>
						{#each allVSwitchOptions as vs}
							<option value={vs.id}>{vs.name} — {vs.vswitch_cidr_block}</option>
						{/each}
					</select>
					{#if s.vswitch_ref}
						<p class="mt-1.5 text-xs text-gray-500">
							CIDR: <span class="font-mono">{s.vswitch_ref.vswitch_cidr_block}</span>
						</p>
					{/if}
				{/if}
			</div>

			<!-- <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-dashed border-gray-200">
				<TextField
					name="vpc_id"
					label="VpcId"
					placeholder="vpc-xxxxxxxx"
					bind:value={s.vpc_id}
					hint="Existing VPC ID (from cloud console or template Outputs)"
					required
				/>
				<TextField
					name="vswitch_id"
					label="VSwitchId"
					placeholder="vsw-xxxxxxxx"
					bind:value={s.vswitch_id}
					hint="Existing VSwitch ID (inside the selected VPC)"
					required
				/>
			</div> -->


			{#if (form as any)?.errors?.network_mode}
				<p class="text-xs text-red-600">{(form as any).errors.network_mode}</p>
			{/if}

			<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
				<div>
					<label for="private_ip_mode" class="block text-sm font-medium text-gray-700 mb-1.5">Private IP Mode</label>
					<select
						id="private_ip_mode"
						name="private_ip_mode"
						bind:value={s.private_ip_mode}
						class="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
					>
						<option value="auto">Auto Assign</option>
						<option value="manual">Manual Assign</option>
					</select>
				</div>
				{#if s.private_ip_mode === 'manual'}
					<TextField
						name="private_ip_address"
						label="Private IP Address"
						placeholder="192.168.x.x"
						bind:value={s.private_ip_address}
					/>
				{/if}
			</div>

			<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
				<div>
					<label for="allocate_public_ip" class="block text-sm font-medium text-gray-700 mb-1.5">Allocate Public IP</label>
					<select
						id="allocate_public_ip"
						name="allocate_public_ip"
						value={String(s.allocate_public_ip)}
						onchange={(e) => { s.allocate_public_ip = (e.target as HTMLSelectElement).value === 'true'; }}
						class="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
					>
						<option value="false">No — Private only</option>
						<option value="true">Yes — Assign Public IP</option>
					</select>
				</div>
				{#if s.allocate_public_ip}
					<TextField
						name="public_bandwidth"
						label="Public Bandwidth (Mbps)"
						type="number"
						placeholder="5"
						bind:value={s.public_bandwidth as unknown as string}
						error={errors.public_bandwidth}
						hint="1–200 Mbps"
					/>
				{/if}
			</div>
		</div>
	</section>

	<!-- ── 7. Security Configuration ────────────────────────────────────────── -->
	<section class="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
		<div class="bg-gray-50 px-4 py-2.5 border-b border-gray-100 flex items-center gap-2">
			<Shield size={13} class="text-indigo-500" />
			<span class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Security</span>
		</div>
		<div class="p-4 space-y-3">
			<div>
				<label for="security_group_select" class="block text-sm font-medium text-gray-700 mb-1.5">
					Security Group Template <span class="text-brand">*</span>
				</label>
				<select
					id="security_group_select"
					value={s.security_group_ref?.template_id ?? ''}
					onchange={(e) => onSecurityGroupSelect((e.target as HTMLSelectElement).value)}
					class="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
				>
					<option value="">— Select a Security Group —</option>
					{#each sgTemplates as sg}
						<option value={sg.id}>{sg.name}</option>
					{/each}
				</select>
				{#if s.security_group_ref}
					<p class="mt-1.5 text-xs text-gray-500">ROS Ref target: <span class="font-mono">{s.security_group_ref.sg_logical_name}</span></p>
				{/if}
			</div>

			<div>
				<label for="login_method" class="block text-sm font-medium text-gray-700 mb-1.5">Login Method</label>
				<select
					id="login_method"
					name="login_method"
					bind:value={s.login_method}
					class="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
				>
					<option value="Password">Password</option>
					<option value="KeyPair">Key Pair</option>
					<option value="Later">Set Later</option>
				</select>
			</div>

			{#if s.login_method === 'Password'}
				<div class="space-y-3 p-3 bg-amber-50 rounded-lg border border-amber-100">
					<p class="text-xs text-amber-700 font-medium">
						8–30 characters; must include uppercase, lowercase, digit, and special character
						<span class="font-mono">(!@$%^&*()-=+)</span> (no underscore).
					</p>

					<!-- Password field -->
					<div>
						<div class="flex items-center justify-between mb-1.5">
							<label for="ecs_password" class="text-sm font-medium text-gray-700">
								Password <span class="text-brand">*</span>
							</label>
							<button
								type="button"
								onclick={openSuggestions}
								class="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 font-medium"
							>
								<Wand2 size={11} /> Suggest password
							</button>
						</div>

						<div class="relative">
							<input
								id="ecs_password"
								name="ecs_password"
								type={showPwd ? 'text' : 'password'}
								placeholder="Min 8 chars"
								bind:value={s.password}
								autocomplete="new-password"
								class="w-full px-3 py-2.5 pr-10 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-brand/30
									{errors.password ? 'border-red-300 bg-red-50' : 'border-gray-200 focus:border-brand'}"
							/>
							<button type="button" onclick={() => { showPwd = !showPwd; }}
								class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600" tabindex="-1">
								{#if showPwd}<EyeOff size={15} />{:else}<Eye size={15} />{/if}
							</button>
						</div>

						<!-- Strength bar -->
						{#if s.password}
							<div class="mt-1.5 flex gap-1">
								{#each [1, 2, 3, 4] as i}
									<div class="h-1 flex-1 rounded-full transition-colors {pwdStrength >= i
										? pwdStrength <= 1 ? 'bg-red-400'
										: pwdStrength === 2 ? 'bg-orange-400'
										: pwdStrength === 3 ? 'bg-yellow-400'
										: 'bg-green-500'
										: 'bg-gray-200'}"></div>
								{/each}
							</div>
							<p class="mt-0.5 text-[11px] {errors.password ? 'text-red-600' : 'text-gray-400'}">
								{#if errors.password}{errors.password}
								{:else if pwdStrength === 4}Strong password
								{:else if pwdStrength === 3}Good — meets minimum requirements
								{:else if pwdStrength === 2}Weak — add more character types
								{:else}Too weak
								{/if}
							</p>
						{/if}

						<!-- Password suggestions panel -->
						{#if showSuggestions}
							<div class="mt-2 p-2.5 bg-white rounded-lg border border-indigo-100 shadow-sm">
								<p class="text-xs text-gray-500 mb-2">Click a suggestion to use it:</p>
								<div class="flex flex-col gap-1.5">
									{#each suggestedPasswords as pwd}
										<button
											type="button"
											onclick={() => applySuggestion(pwd)}
											class="flex items-center justify-between w-full px-3 py-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 transition-colors text-left"
										>
											<span class="text-xs font-mono text-indigo-800">{pwd}</span>
											<span class="text-[10px] text-indigo-500 ml-2 shrink-0">Use</span>
										</button>
									{/each}
								</div>
								<div class="flex items-center justify-between mt-2">
									<button
										type="button"
										onclick={openSuggestions}
										class="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600"
									>
										<RefreshCw size={10} /> Regenerate
									</button>
									<button
										type="button"
										onclick={() => { showSuggestions = false; }}
										class="text-xs text-gray-400 hover:text-gray-600"
									>
										Close
									</button>
								</div>
							</div>
						{/if}
					</div>

					<!-- Confirm password -->
					<div>
						<label for="ecs_confirm_password" class="block text-sm font-medium text-gray-700 mb-1.5">
							Confirm Password <span class="text-brand">*</span>
						</label>
						<div class="relative">
							<input
								id="ecs_confirm_password"
								name="ecs_confirm_password"
								type={showPwd2 ? 'text' : 'password'}
								placeholder="Repeat password"
								bind:value={s.confirm_password}
								autocomplete="new-password"
								class="w-full px-3 py-2.5 pr-10 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-brand/30
									{errors.confirm_password ? 'border-red-300 bg-red-50' : 'border-gray-200'}"
							/>
							<button type="button" onclick={() => { showPwd2 = !showPwd2; }}
								class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600" tabindex="-1">
								{#if showPwd2}<EyeOff size={15} />{:else}<Eye size={15} />{/if}
							</button>
						</div>
						{#if errors.confirm_password}
							<p class="mt-1.5 text-xs text-red-600">{errors.confirm_password}</p>
						{/if}
					</div>
				</div>
			{:else if s.login_method === 'KeyPair'}
				<TextField
					name="key_pair_name"
					label="Key Pair Name"
					placeholder="e.g. my-keypair"
					bind:value={s.key_pair_name}
					hint="Must already exist in the target region"
				/>
			{:else}
				<p class="text-xs text-gray-400 italic px-1">Login credentials will be configured after deployment.</p>
			{/if}

			<div class="mt-5 pt-5 border-t border-dashed border-gray-200 space-y-4 font-['DM_Sans',system-ui,sans-serif]">
				<p class="text-sm font-semibold text-[#8B1A1A] tracking-tight">Administrator &amp; VNC (ROS UserData)</p>
				<p class="text-xs text-gray-500">
					These values populate <span class="font-mono">VncPassword</span>, <span class="font-mono">AdminUser</span>, and
					<span class="font-mono">AdminPassword</span> parameters and the instance <span class="font-mono">UserData</span> script.
				</p>

				<div>
					<div class="flex items-center justify-between mb-1.5">
						<label for="vnc_password" class="block text-sm font-medium text-gray-700">
							VNC password <span class="text-[#8B1A1A]">*</span>
						</label>
						<div class="flex items-center gap-3 shrink-0">
							<span class="text-xs tabular-nums text-gray-500" aria-live="polite">
								{(s.vnc_password ?? '').length}/8
							</span>
							<button
								type="button"
								onclick={openVncSuggestions}
								class="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 font-medium"
							>
								<Wand2 size={11} /> Suggest password
							</button>
						</div>
					</div>
					<div class="relative">
						<input
							id="vnc_password"
							name="vnc_password"
							type={showVncPwd ? 'text' : 'password'}
							minlength="8"
							maxlength="8"
							placeholder="8 caractères exactement"
							bind:value={s.vnc_password}
							autocomplete="new-password"
							class="w-full px-3 py-2.5 pr-10 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-brand/30
								{errors.vnc_password ? 'border-red-300 bg-red-50' : 'border-gray-200 focus:border-brand'}"
						/>
						<button
							type="button"
							onclick={() => { showVncPwd = !showVncPwd; }}
							class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
							tabindex="-1"
							aria-label={showVncPwd ? 'Hide VNC password' : 'Show VNC password'}
						>
							{#if showVncPwd}<EyeOff size={15} />{:else}<Eye size={15} />{/if}
						</button>
					</div>
					{#if showVncSuggestions}
						<div class="mt-2 p-2.5 bg-white rounded-lg border border-indigo-100 shadow-sm">
							<p class="text-xs text-gray-500 mb-2">8 characters — click to use:</p>
							<div class="flex flex-col gap-1.5">
								{#each suggestedVncPasswords as pwd}
									<button
										type="button"
										onclick={() => applyVncSuggestion(pwd)}
										class="flex items-center justify-between w-full px-3 py-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 transition-colors text-left"
									>
										<span class="text-xs font-mono text-indigo-800">{pwd}</span>
										<span class="text-[10px] text-indigo-500 ml-2 shrink-0">Use</span>
									</button>
								{/each}
							</div>
							<div class="flex items-center justify-between mt-2">
								<button
									type="button"
									onclick={openVncSuggestions}
									class="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600"
								>
									<RefreshCw size={10} /> Regenerate
								</button>
								<button
									type="button"
									onclick={() => { showVncSuggestions = false; }}
									class="text-xs text-gray-400 hover:text-gray-600"
								>
									Close
								</button>
							</div>
						</div>
					{/if}
					{#if errors.vnc_password}
						<p class="mt-1.5 text-xs text-red-600">{errors.vnc_password}</p>
					{/if}
				</div>

				<TextField
					name="admin_user"
					label="Admin username"
					placeholder="djezzy-admin"
					bind:value={s.admin_user}
					error={errors.admin_user}
					hint="Letters, digits, and hyphens only (no spaces). Default: djezzy-admin."
					required
				/>

				<div>
					<div class="flex items-center justify-between mb-1.5">
						<label for="admin_password" class="block text-sm font-medium text-gray-700">
							Admin password <span class="text-[#8B1A1A]">*</span>
						</label>
						<button
							type="button"
							onclick={openAdminPasswordSuggestions}
							class="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 font-medium"
						>
							<Wand2 size={11} /> Suggest password
						</button>
					</div>
					<div class="relative">
						<input
							id="admin_password"
							name="admin_password"
							type={showAdminPwd ? 'text' : 'password'}
							placeholder="Minimum 8 characters"
							bind:value={s.admin_password}
							autocomplete="new-password"
							minlength="8"
							class="w-full px-3 py-2.5 pr-10 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-brand/30
								{errors.admin_password ? 'border-red-300 bg-red-50' : 'border-gray-200 focus:border-brand'}"
						/>
						<button
							type="button"
							onclick={() => { showAdminPwd = !showAdminPwd; }}
							class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
							tabindex="-1"
							aria-label={showAdminPwd ? 'Hide admin password' : 'Show admin password'}
						>
							{#if showAdminPwd}<EyeOff size={15} />{:else}<Eye size={15} />{/if}
						</button>
					</div>
					{#if showAdminSuggestions}
						<div class="mt-2 p-2.5 bg-white rounded-lg border border-indigo-100 shadow-sm">
							<p class="text-xs text-gray-500 mb-2">Click a suggestion to use it:</p>
							<div class="flex flex-col gap-1.5">
								{#each suggestedAdminPasswords as pwd}
									<button
										type="button"
										onclick={() => applyAdminPasswordSuggestion(pwd)}
										class="flex items-center justify-between w-full px-3 py-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 transition-colors text-left"
									>
										<span class="text-xs font-mono text-indigo-800">{pwd}</span>
										<span class="text-[10px] text-indigo-500 ml-2 shrink-0">Use</span>
									</button>
								{/each}
							</div>
							<div class="flex items-center justify-between mt-2">
								<button
									type="button"
									onclick={openAdminPasswordSuggestions}
									class="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600"
								>
									<RefreshCw size={10} /> Regenerate
								</button>
								<button
									type="button"
									onclick={() => { showAdminSuggestions = false; }}
									class="text-xs text-gray-400 hover:text-gray-600"
								>
									Close
								</button>
							</div>
						</div>
					{/if}
					{#if errors.admin_password}
						<p class="mt-1.5 text-xs text-red-600">{errors.admin_password}</p>
					{/if}
				</div>
			</div>
		</div>
	</section>

	<!-- ── 8. Advanced Configuration ────────────────────────────────────────── -->
	<section class="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
		<div class="bg-gray-50 px-4 py-2.5 border-b border-gray-100 flex items-center gap-2">
			<Settings size={13} class="text-indigo-500" />
			<span class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Advanced</span>
		</div>
		<div class="p-4 space-y-4">

			<!-- User Data -->
			<div>
				<label class="flex items-center gap-2.5 cursor-pointer select-none mb-2">
					<input
						type="checkbox"
						name="user_data_enabled"
						bind:checked={s.user_data_enabled}
						class="w-4 h-4 rounded border-gray-300 text-brand focus:ring-brand/30"
					/>
					<span class="text-sm font-medium text-gray-700">Enable User Data (cloud-init script)</span>
				</label>
				{#if s.user_data_enabled}
					<TextareaField
						name="user_data"
						label=""
						placeholder="#!/bin/bash&#10;yum update -y&#10;# your bootstrap script here"
						rows={5}
						bind:value={s.user_data}
						hint="When enabled, this script is prepended to the admin/VNC bootstrap UserData (Fn::Join) in the generated template."
					/>
				{/if}
			</div>

			<!-- Tags -->
			<div>
				<div class="flex items-center justify-between mb-2">
					<span class="text-sm font-medium text-gray-700">Tags</span>
					<button
						type="button"
						onclick={addTag}
						class="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 font-medium"
					>
						<Plus size={12} /> Add Tag
					</button>
				</div>

				{#each s.tags as tag, i}
					<div class="flex gap-2 items-end mb-2">
						<div class="flex-1">
							<label class="block text-xs text-gray-500 mb-1">Key</label>
							<input
								type="text"
								bind:value={tag.key}
								placeholder="e.g. Environment"
								class="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
							/>
						</div>
						<div class="flex-1">
							<label class="block text-xs text-gray-500 mb-1">Value</label>
							<input
								type="text"
								bind:value={tag.value}
								placeholder="e.g. Production"
								class="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
							/>
						</div>
						<button
							type="button"
							onclick={() => removeTag(i)}
							class="mb-0.5 p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
							title="Remove tag"
						>
							<Trash2 size={14} />
						</button>
					</div>
				{/each}

				{#if s.tags.length === 0}
					<p class="text-xs text-gray-400 italic">No tags added.</p>
				{/if}
			</div>
		</div>
	</section>

	<!-- ── Visibility ────────────────────────────────────────────────────────── -->
	<label class="flex items-center gap-2.5 cursor-pointer select-none px-1">
		<input
			type="checkbox"
			name="is_public"
			checked={initialPublic}
			class="w-4 h-4 rounded border-gray-300 text-brand focus:ring-brand/30"
		/>
		<span class="text-sm text-gray-700">Make this template public</span>
	</label>
</div>
