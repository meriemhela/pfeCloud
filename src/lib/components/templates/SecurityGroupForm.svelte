<script lang="ts">
	import { Shield, MapPin, Plus, Trash2, AlertTriangle } from 'lucide-svelte';
	import TextField from '$lib/components/ui/TextField.svelte';
	import TextareaField from '$lib/components/ui/TextareaField.svelte';
	import { FIXED_REGION_ID } from '$lib/utils/cloud-region.js';
	import {
		defaultSecurityGroupForm,
		generateSecurityGroupJson,
		sanitizeSecurityGroupLogicalName
	} from '$lib/utils/security-group-template.js';
	import type { SecurityGroupFormState, SecurityGroupVpcRef } from '$lib/utils/security-group-template.js';
	import type { VpcTemplateSummary } from '$lib/utils/vpc-template.js';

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
		initialState?: Partial<SecurityGroupFormState> | null;
		initialPublic?: boolean;
		selfReturnTo?: string;
	} = $props();

	let s = $state<SecurityGroupFormState>({ ...defaultSecurityGroupForm(), ...(initialState ?? {}) });

	const vpcOptions = $derived(
		// Legacy compatibility: some saved templates accidentally stored zone in `region`.
		vpcTemplates.filter((v) => !!v.resource_logical_name && (v.region === FIXED_REGION_ID || v.region === 'dz-algiers-djezzy-d01'))
	);

	$effect(() => {
		yaml = generateSecurityGroupJson(s);
	});

	const errors = $derived({
		sg_logical_name:
			s.sg_logical_name && !/^[A-Za-z][A-Za-z0-9_]*$/.test(s.sg_logical_name)
				? 'Start with a letter; only letters, digits and _ allowed'
				: '',
		vpc_template_id: !s.vpc_template_id ? 'Select a VPC template first.' : ''
	});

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
			region: selected.region ?? 'dz-algiers-djezzy'
		} satisfies SecurityGroupVpcRef;

		s.organization = s.vpc_ref.organization;
		s.resource_set = s.vpc_ref.resource_set;
		s.region = 'dz-algiers-djezzy';
	}

	function addRule() {
		s.inbound_rules.push({
			ip_protocol: 'tcp',
			port_range: '80/80',
			cidr_ip: '0.0.0.0/0',
			policy: 'accept',
			priority: 1,
			description: 'HTTP'
		});
	}

	function removeRule(index: number) {
		s.inbound_rules.splice(index, 1);
	}
</script>

<input type="hidden" name="_template_type" value="security-group" />
<input type="hidden" name="vpc_ref_json" value={JSON.stringify(s.vpc_ref)} />
<input type="hidden" name="inbound_rules_json" value={JSON.stringify(s.inbound_rules)} />

<div class="space-y-4">
	<section class="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
		<div class="bg-gray-50 px-4 py-2.5 border-b border-gray-100 flex items-center gap-2">
			<Shield size={13} class="text-indigo-500" />
			<span class="text-xs font-semibold text-gray-500 uppercase tracking-wider">General</span>
		</div>
		<div class="p-4 space-y-3">
			<TextField name="name" label="Template Name" bind:value={s.template_name} required />
			<TextareaField name="description" label="Template Description" rows={2} bind:value={s.template_description} />
			<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
				<TextField
					name="sg_logical_name"
					label="Security Group Logical Name"
					bind:value={s.sg_logical_name}
					error={errors.sg_logical_name}
					required
				/>
				<TextField name="sg_name" label="Security Group Name" bind:value={s.sg_name} required />
			</div>
			<TextareaField name="sg_description" label="Security Group Description" rows={2} bind:value={s.description} />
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
							A Security Group must be associated with a VPC. Create a VPC template first, then return here.
						</p>
						<a
							href={`/templates/network/create?template=VPC&from=sg${selfReturnTo ? `&returnTo=${encodeURIComponent(selfReturnTo)}` : ''}`}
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

			<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
				<TextField name="organization" label="Organization" bind:value={s.organization} disabled />
				<TextField name="resource_set" label="Resource Set" bind:value={s.resource_set} disabled />
				<TextField name="region" label="Region" bind:value={s.region} disabled />
			</div>
		</div>
	</section>

	<section class="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
		<div class="bg-gray-50 px-4 py-2.5 border-b border-gray-100 flex items-center justify-between">
			<div class="flex items-center gap-2">
				<Shield size={13} class="text-indigo-500" />
				<span class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Inbound Rules</span>
			</div>
			<button type="button" class="text-xs text-indigo-600 font-medium flex items-center gap-1" onclick={addRule}>
				<Plus size={11} /> Add Rule
			</button>
		</div>
		<div class="p-4 space-y-2">
			{#each s.inbound_rules as r, i}
				<div class="grid grid-cols-1 sm:grid-cols-6 gap-2 items-end">
					<TextField label="Protocol" name={`rule_protocol_${i}`} bind:value={r.ip_protocol} />
					<TextField label="Port Range" name={`rule_port_${i}`} bind:value={r.port_range} />
					<TextField label="CIDR" name={`rule_cidr_${i}`} bind:value={r.cidr_ip} />
					<TextField label="Policy" name={`rule_policy_${i}`} bind:value={r.policy} />
					<TextField label="Priority" name={`rule_prio_${i}`} type="number" bind:value={r.priority as unknown as string} />
					<button type="button" class="p-2 text-red-500" onclick={() => removeRule(i)}><Trash2 size={14} /></button>
				</div>
			{/each}
		</div>
	</section>

	<label class="flex items-center gap-2.5 cursor-pointer select-none px-1">
		<input type="checkbox" name="is_public" checked={initialPublic} class="w-4 h-4 rounded border-gray-300 text-brand focus:ring-brand/30" />
		<span class="text-sm text-gray-700">Make this template public</span>
	</label>
</div>
