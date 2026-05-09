<script lang="ts">
	import { Network, MapPin, Plus, AlertTriangle } from 'lucide-svelte';
	import TextField from '$lib/components/ui/TextField.svelte';
	import TextareaField from '$lib/components/ui/TextareaField.svelte';
	import { FIXED_REGION_ID } from '$lib/utils/cloud-region.js';
	import type { VpcTemplateSummary } from '$lib/utils/vpc-template.js';
	import { isCidrContained, isValidCidr } from '$lib/utils/vpc-template.js';
	import {
		defaultVSwitchForm,
		generateVSwitchJson
	} from '$lib/utils/vswitch-template.js';
	import type { VSwitchFormState, VSwitchVpcRef } from '$lib/utils/vswitch-template.js';

	let {
		yaml = $bindable(''),
		form,
		vpcTemplates = [],
		initialState = null,
		initialPublic = false,
		selfReturnTo = ''
	}: {
		yaml?: string;
		form?: any;
		vpcTemplates?: VpcTemplateSummary[];
		initialState?: Partial<VSwitchFormState> | null;
		initialPublic?: boolean;
		selfReturnTo?: string;
	} = $props();

	let s = $state<VSwitchFormState>({ ...defaultVSwitchForm(), ...(initialState ?? {}) });

	const vpcOptions = $derived(
		vpcTemplates.filter((v) => !!v.resource_logical_name && (v.region === FIXED_REGION_ID || v.region === 'dz-algiers-djezzy-d01'))
	);

	$effect(() => {
		yaml = generateVSwitchJson(s);
	});

	const errors = $derived({
		vswitch_logical_name:
			s.vswitch_logical_name && !/^[A-Za-z][A-Za-z0-9_]*$/.test(s.vswitch_logical_name)
				? 'Start with a letter; only letters, digits and _ allowed'
				: '',
		vpc_template_id: !s.vpc_template_id ? 'Select a VPC template first.' : '',
		vswitch_cidr_block:
			s.vswitch_cidr_block && !isValidCidr(s.vswitch_cidr_block)
				? 'Enter a valid CIDR, e.g. 10.17.1.0/24'
				: s.vpc_ref?.vpc_cidr_block &&
				  isValidCidr(s.vpc_ref.vpc_cidr_block) &&
				  isValidCidr(s.vswitch_cidr_block) &&
				  !isCidrContained(s.vswitch_cidr_block, s.vpc_ref.vpc_cidr_block)
				? 'VSwitch CIDR must be contained within the selected VPC CIDR block'
				: ''
	});

	function getVpcPrefix(cidr: string): string {
		const m = cidr.match(/^(\d{1,3})\.(\d{1,3})\.\d{1,3}\.\d{1,3}\/\d{1,2}$/);
		if (!m) return '10.0';
		return `${m[1]}.${m[2]}`;
	}

	function onVpcSelect(id: string) {
		s.vpc_template_id = id;
		const selected = vpcTemplates.find((v) => v.id === id);
		if (!selected) {
			s.vpc_ref = null;
			return;
		}
		s.vpc_ref = {
			template_id: selected.id,
			template_name: selected.name,
			vpc_logical_name: selected.resource_logical_name,
			vpc_name: selected.vpc_name,
			vpc_cidr_block: selected.vpc_cidr_block,
			organization: selected.organization ?? '',
			resource_set: selected.resource_set ?? '',
			region: selected.region ?? FIXED_REGION_ID
		} satisfies VSwitchVpcRef;

		// Auto-suggest a safe VSwitch CIDR within the selected VPC range
		if (selected.vpc_cidr_block) {
			const prefix = getVpcPrefix(selected.vpc_cidr_block);
			const suggested = `${prefix}.1.0/24`;
			if (!s.vswitch_cidr_block || (isValidCidr(s.vswitch_cidr_block) && !isCidrContained(s.vswitch_cidr_block, selected.vpc_cidr_block))) {
				s.vswitch_cidr_block = suggested;
			}
		}
	}
</script>

<input type="hidden" name="_template_type" value="vswitch" />
<input type="hidden" name="vpc_ref_json" value={JSON.stringify(s.vpc_ref)} />

<div class="space-y-4">
	<section class="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
		<div class="bg-gray-50 px-4 py-2.5 border-b border-gray-100 flex items-center gap-2">
			<Network size={13} class="text-indigo-500" />
			<span class="text-xs font-semibold text-gray-500 uppercase tracking-wider">General</span>
		</div>
		<div class="p-4 space-y-3">
			<TextField name="name" label="Template Name" bind:value={s.template_name} required />
			<TextareaField name="description" label="Template Description" rows={2} bind:value={s.template_description} />
			<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
				<TextField
					name="vswitch_logical_name"
					label="VSwitch Logical Name"
					bind:value={s.vswitch_logical_name}
					error={errors.vswitch_logical_name}
					required
				/>
				<TextField name="vswitch_name" label="VSwitch Name" bind:value={s.vswitch_name} required />
			</div>
		</div>
	</section>

	<section class="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
		<div class="bg-gray-50 px-4 py-2.5 border-b border-gray-100 flex items-center gap-2">
			<MapPin size={13} class="text-indigo-500" />
			<span class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Network Binding</span>
		</div>
		<div class="p-4 space-y-3">
			{#if vpcOptions.length === 0}
				<div class="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5">
					<AlertTriangle size={16} class="text-amber-500 mt-0.5 shrink-0" />
					<div>
						<p class="text-sm font-semibold text-amber-800">No VPC templates found</p>
						<p class="text-xs text-amber-700 mt-0.5">
							A VSwitch must be created inside an existing VPC. Create a VPC template first, then return here.
						</p>
						<a
							href={`/templates/network/create?template=VPC&from=vswitch${selfReturnTo ? `&returnTo=${encodeURIComponent(selfReturnTo)}` : ''}`}
							class="mt-2 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800"
						>
							<Plus size={11} /> Create VPC Template
						</a>
					</div>
				</div>
			{:else}
				<div>
					<label for="vpc_template_id" class="block text-sm font-medium text-gray-700 mb-1.5">
						VPC Template <span class="text-brand">*</span>
					</label>
					<select
						id="vpc_template_id"
						name="vpc_template_id"
						value={s.vpc_template_id}
						onchange={(e) => onVpcSelect((e.target as HTMLSelectElement).value)}
						class="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
					>
						<option value="">— Select a VPC —</option>
						{#each vpcOptions as v}
							<option value={v.id}>{v.name} — {v.vpc_cidr_block}</option>
						{/each}
					</select>
					{#if errors.vpc_template_id}
						<p class="mt-1.5 text-xs text-red-600">{errors.vpc_template_id}</p>
					{/if}
				</div>
			{/if}
		</div>
	</section>

	<section class="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
		<div class="bg-gray-50 px-4 py-2.5 border-b border-gray-100 flex items-center gap-2">
			<Network size={13} class="text-indigo-500" />
			<span class="text-xs font-semibold text-gray-500 uppercase tracking-wider">VSwitch Settings</span>
		</div>
		<div class="p-4 space-y-3">
			<TextField name="zone_id" label="Zone ID" bind:value={s.zone_id} required />
			<TextField
				name="vswitch_cidr_block"
				label="VSwitch CIDR Block"
				bind:value={s.vswitch_cidr_block}
				error={errors.vswitch_cidr_block}
				required
			/>
		</div>
	</section>

	<label class="flex items-center gap-2.5 cursor-pointer select-none px-1">
		<input type="checkbox" name="is_public" checked={initialPublic} class="w-4 h-4 rounded border-gray-300 text-brand focus:ring-brand/30" />
		<span class="text-sm text-gray-700">Make this template public</span>
	</label>
</div>

