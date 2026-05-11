<script lang="ts">
	import { FileText, MapPin, Sliders, Network, Tag, Plus, Trash2, RefreshCw, AlertTriangle } from 'lucide-svelte';
	import TextField    from '$lib/components/ui/TextField.svelte';
	import TextareaField from '$lib/components/ui/TextareaField.svelte';
	import {
		defaultVpcForm, generateVpcJson, generateSuggestedCidr, generateFallbackSeed,
		isValidCidr, isCidrContained, sanitizeVpcLogicalName
	} from '$lib/utils/vpc-template.js';
	import type { VpcFormState } from '$lib/utils/vpc-template.js';
	import { FIXED_REGION_ID, FIXED_ZONE_ID } from '$lib/utils/cloud-region.js';

	let {
		yaml = $bindable(''),
		form,
		initialState = null,
		initialPublic = false
	}: {
		yaml?: string;
		form?: any;
		initialState?: Partial<VpcFormState> | null;
		initialPublic?: boolean;
	} = $props();

	let s = $state<VpcFormState>({ ...defaultVpcForm(), ...(initialState ?? {}) });

	// Live JSON preview — updates on every state change
	$effect(() => {
		try { yaml = generateVpcJson(s); } catch { /* validation errors handled below */ }
	});

	// ── Derived validation ────────────────────────────────────────────────────
	let errors = $derived({
		resource_logical_name:
			s.resource_logical_name && !/^[A-Za-z][A-Za-z0-9_]*$/.test(s.resource_logical_name)
				? 'Start with a letter; only letters, digits and _ allowed'
				: '',
		vpc_cidr_block:
			s.vpc_cidr_block && !isValidCidr(s.vpc_cidr_block)
				? 'Enter a valid CIDR, e.g. 10.17.0.0/16 (prefix /8–/30)'
				: '',
		vswitch_cidr_block:
			s.create_vswitch && s.vswitch_cidr_block && !isValidCidr(s.vswitch_cidr_block)
				? 'Enter a valid CIDR, e.g. 10.17.1.0/24'
				: s.create_vswitch &&
				  isValidCidr(s.vpc_cidr_block) &&
				  isValidCidr(s.vswitch_cidr_block) &&
				  !isCidrContained(s.vswitch_cidr_block, s.vpc_cidr_block)
				? 'VSwitch CIDR must be contained within the VPC CIDR block'
				: ''
	});

	function regenerateCidr() {
		const { vpc, vswitch } = generateSuggestedCidr(generateFallbackSeed());
		s.vpc_cidr_block = vpc;
		if (s.create_vswitch) s.vswitch_cidr_block = vswitch;
	}

	function getVpcPrefix(cidr: string): string {
		const m = cidr.match(/^(\d{1,3})\.(\d{1,3})\.\d{1,3}\.\d{1,3}\/\d{1,2}$/);
		if (!m) return '10.0';
		return `${m[1]}.${m[2]}`;
	}

	function getThirdOctet(cidr: string): number {
		const m = cidr.match(/^\d{1,3}\.\d{1,3}\.(\d{1,3})\.\d{1,3}\/\d{1,2}$/);
		if (!m) return 1;
		const value = Number.parseInt(m[1], 10);
		return Number.isNaN(value) ? 1 : Math.max(0, Math.min(255, value));
	}

	let vswitchThirdOctet = $state(getThirdOctet(s.vswitch_cidr_block));
	$effect(() => {
		const prefix = getVpcPrefix(s.vpc_cidr_block);
		s.vswitch_cidr_block = `${prefix}.${vswitchThirdOctet}.0/24`;
	});

	function addTag()              { s.tags.push({ key: '', value: '' }); }
	function removeTag(i: number)  { s.tags.splice(i, 1); }
</script>

<!-- Hidden inputs sent to server -->
<input type="hidden" name="_template_type" value="vpc" />
<input type="hidden" name="tags_json"      value={JSON.stringify(s.tags)} />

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
				placeholder="e.g. Virtual Private Cloud"
				bind:value={s.template_name}
				error={(form as any)?.errors?.name as string ?? ''}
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
					placeholder="e.g. Vpc"
					bind:value={s.resource_logical_name}
					error={errors.resource_logical_name}
					hint="Identifier used inside the ROS template"
					required
				/>
				<TextField
					name="vpc_name"
					label="VPC Name"
					placeholder="e.g. pfe-vpc-test"
					bind:value={s.vpc_name}
					required
				/>
			</div>
		</div>
	</section>

	<!-- ── 2. Area ──────────────────────────────────────────────────────────── -->
	<section class="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
		<div class="bg-gray-50 px-4 py-2.5 border-b border-gray-100 flex items-center gap-2">
			<MapPin size={13} class="text-indigo-500" />
			<span class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Area</span>
		</div>
		<div class="p-4 space-y-3">
			<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
				<TextField
					name="organization"
					label="Organization"
					placeholder="e.g. Cloud Solution test"
					bind:value={s.organization}
				/>
				<TextField
					name="resource_set"
					label="Resource Set"
					placeholder="e.g. ResourceSet(Cloud Solution test)"
					bind:value={s.resource_set}
				/>
			</div>
			<!-- Read-only region badge -->
			<div class="flex items-center gap-2 px-3 py-2 bg-indigo-50 border border-indigo-200 rounded-lg">
				<MapPin size={13} class="text-indigo-500 shrink-0" />
				<span class="text-xs font-medium text-indigo-700">
					Region: <span class="font-mono">{FIXED_REGION_ID}</span> (Algeria)
				</span>
			</div>
		</div>
	</section>

	<!-- ── 3. Basic Settings ────────────────────────────────────────────────── -->
	<section class="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
		<div class="bg-gray-50 px-4 py-2.5 border-b border-gray-100 flex items-center gap-2">
			<Sliders size={13} class="text-indigo-500" />
			<span class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Basic Settings</span>
		</div>
		<div class="p-4 space-y-3">

			<!-- IPv4 CIDR Block Mode -->
			<div>
				<label for="cidr_mode" class="block text-sm font-medium text-gray-700 mb-1.5">
					IPv4 CIDR Block Mode <span class="text-brand">*</span>
				</label>
				<select
					id="cidr_mode"
					name="cidr_mode"
					bind:value={s.cidr_mode}
					class="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
				>
					<option value="recommended">Recommended CIDR Block</option>
					<option value="custom">Custom CIDR Block</option>
				</select>
			</div>

			<!-- VPC CIDR Block -->
			<div>
				<div class="flex items-center justify-between mb-1.5">
					<label for="vpc_cidr_block" class="block text-sm font-medium text-gray-700">
						IPv4 CIDR Block <span class="text-brand">*</span>
					</label>
					{#if s.cidr_mode === 'recommended'}
						<button
							type="button"
							onclick={regenerateCidr}
							class="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 font-medium"
							title="Regenerate suggestion"
						>
							<RefreshCw size={11} /> Regenerate
						</button>
					{/if}
				</div>
				<input
					id="vpc_cidr_block"
					name="vpc_cidr_block"
					type="text"
					placeholder={s.cidr_mode === 'custom' ? 'e.g. 10.20.0.0/16' : ''}
					bind:value={s.vpc_cidr_block}
					class="w-full px-3 py-2.5 rounded-lg border text-sm transition-colors focus:outline-none focus:ring-2
						{errors.vpc_cidr_block
							? 'border-red-300 focus:ring-red-300/40 bg-red-50'
							: 'border-gray-200 focus:ring-brand/30 focus:border-brand bg-white'}"
				/>
				{#if errors.vpc_cidr_block}
					<p class="mt-1.5 text-xs text-red-600">{errors.vpc_cidr_block}</p>
				{/if}

				<!-- CIDR Warning -->
				<div class="mt-2 flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5">
					<AlertTriangle size={13} class="text-amber-500 mt-0.5 shrink-0" />
					<p class="text-xs text-amber-700 leading-relaxed">
						{#if s.cidr_mode === 'recommended'}
							CIDR suggested automatically by InfraCode. Please verify in your Djezzy Cloud console that this block is not already used by an existing VPC before deployment.
						{:else}
							Please verify in your Djezzy Cloud console that this CIDR block is not already used by an existing VPC before deployment.
						{/if}
					</p>
				</div>
			</div>

			<!-- IPv6 -->
			<div>
				<label for="ipv6_mode" class="block text-sm font-medium text-gray-700 mb-1.5">IPv6 CIDR Block</label>
				<select
					id="ipv6_mode"
					class="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
					value={s.enable_ipv6 ? 'assign' : 'none'}
					onchange={(e) => { s.enable_ipv6 = (e.target as HTMLSelectElement).value === 'assign'; }}
				>
					<option value="none">Do Not Assign</option>
					<option value="assign">Assign IPv6 CIDR Block</option>
				</select>
				<input type="hidden" name="enable_ipv6" value={String(s.enable_ipv6)} />
			</div>

			<!-- VPC Description -->
			<TextareaField
				name="vpc_description"
				label="Description"
				placeholder="e.g. VPC for PFE test environment"
				rows={2}
				bind:value={s.vpc_description}
			/>
		</div>
	</section>

	<!-- ── 4. VSwitch Configuration ─────────────────────────────────────────── -->
	<section class="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
		<div class="bg-gray-50 px-4 py-2.5 border-b border-gray-100 flex items-center gap-2">
			<Network size={13} class="text-indigo-500" />
			<span class="text-xs font-semibold text-gray-500 uppercase tracking-wider">VSwitch Configuration</span>
		</div>
		<div class="p-4 space-y-3">

			<!-- Always-on embedded VSwitch (default) -->
			<input type="hidden" name="create_vswitch" value="true" />

			<div class="space-y-3">
				<p class="text-xs text-gray-500">
					A VPC always includes a default VSwitch. You can add additional VSwitch templates later and select them in the ECS network selector.
				</p>

				<div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-dashed border-gray-200">
					<TextField
						name="vswitch_logical_name"
						label="VSwitch Logical Name"
						placeholder="e.g. VSwitch"
						bind:value={s.vswitch_logical_name}
						hint="ROS identifier for the embedded VSwitch resource"
					/>
					<TextField
						name="vswitch_name"
						label="VSwitch Name"
						placeholder="e.g. default-vswitch"
						bind:value={s.vswitch_name}
						required
					/>
				</div>

				<TextField
					name="zone_id"
					label="Zone ID"
					placeholder={`e.g. ${FIXED_ZONE_ID}`}
					bind:value={s.zone_id}
					required
				/>

				<!-- VSwitch CIDR -->
				<div>
					<label for="vswitch_third_octet" class="block text-sm font-medium text-gray-700 mb-1.5">
						VSwitch CIDR Block <span class="text-brand">*</span>
					</label>
					<div class="flex items-center gap-2">
						<span class="px-3 py-2.5 rounded-lg border border-gray-200 bg-gray-50 text-sm font-mono text-gray-700">
							{getVpcPrefix(s.vpc_cidr_block)}.
						</span>
						<input
							id="vswitch_third_octet"
							type="number"
							min="0"
							max="255"
							bind:value={vswitchThirdOctet}
							class="w-28 px-3 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
						/>
						<span class="px-3 py-2.5 rounded-lg border border-gray-200 bg-gray-50 text-sm font-mono text-gray-700">.0/24</span>
					</div>
					<input type="hidden" name="vswitch_cidr_block" value={s.vswitch_cidr_block} />
					{#if errors.vswitch_cidr_block}
						<p class="mt-1.5 text-xs text-red-600">{errors.vswitch_cidr_block}</p>
					{:else}
						<p class="mt-1.5 text-xs text-gray-500">VSwitch must be within VPC CIDR range. InfraCode locks the first two octets for safety.</p>
					{/if}
				</div>
			</div>
		</div>
	</section>

	<!-- ── 5. Tags & Visibility ──────────────────────────────────────────────── -->
	<section class="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
		<div class="bg-gray-50 px-4 py-2.5 border-b border-gray-100 flex items-center gap-2">
			<Tag size={13} class="text-indigo-500" />
			<span class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Tags</span>
		</div>
		<div class="p-4 space-y-3">
			<div class="flex items-center justify-between">
				<p class="text-xs text-gray-500">Key / Value pairs attached to the VPC resource.</p>
				<button
					type="button"
					onclick={addTag}
					class="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 font-medium"
				>
					<Plus size={12} /> Add Tag
				</button>
			</div>

			{#each s.tags as tag, i}
				<div class="flex gap-2 items-end">
					<div class="flex-1">
						<label class="block text-xs text-gray-500 mb-1">Key</label>
						<input
							type="text"
							bind:value={tag.key}
							placeholder="e.g. project"
							class="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
						/>
					</div>
					<div class="flex-1">
						<label class="block text-xs text-gray-500 mb-1">Value</label>
						<input
							type="text"
							bind:value={tag.value}
							placeholder="e.g. pfe"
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
