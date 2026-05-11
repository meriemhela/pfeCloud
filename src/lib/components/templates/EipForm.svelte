<script lang="ts">
	import { FileText, MapPin, Sliders, Info, Globe } from 'lucide-svelte';
	import TextField    from '$lib/components/ui/TextField.svelte';
	import TextareaField from '$lib/components/ui/TextareaField.svelte';
	import { defaultEipForm, generateEipJson, sanitizeEipLogicalName } from '$lib/utils/eip-template.js';
	import type { EipFormState } from '$lib/utils/eip-template.js';
	import { FIXED_REGION_ID } from '$lib/utils/cloud-region.js';

	let {
		yaml = $bindable(''),
		form,
		initialState = null
	}: {
		yaml?: string;
		form?: any;
		initialState?: Partial<EipFormState> | null;
	} = $props();

	let s = $state<EipFormState>({ ...defaultEipForm(), ...(initialState ?? {}) });

	// Live JSON preview — updates on every state change
	$effect(() => {
		try { yaml = generateEipJson(s); } catch { /* ignore mid-edit errors */ }
	});

	// Keep logical name sanitized (TextField doesn't forward DOM events)
	$effect(() => {
		const sanitized = sanitizeEipLogicalName(s.resource_logical_name);
		if (sanitized !== s.resource_logical_name) s.resource_logical_name = sanitized;
	});

	// ── Inline validation ────────────────────────────────────────────────────
	let errors = $derived({
		resource_logical_name:
			s.resource_logical_name && !/^[A-Za-z][A-Za-z0-9_]*$/.test(s.resource_logical_name)
				? 'Start with a letter; only letters, digits and _ allowed'
				: '',
		bandwidth:
			s.bandwidth < 1 || s.bandwidth > 1000
				? 'Bandwidth must be between 1 and 1000 Mbps'
				: '',
		quantity:
			s.quantity < 1 || s.quantity > 10
				? 'Quantity must be between 1 and 10'
				: ''
	});
</script>

<!-- Hidden inputs sent to server action -->
<input type="hidden" name="_template_type" value="eip" />

<div class="space-y-4">

	<!-- ── 1. General Information ────────────────────────────────────────────── -->
	<section class="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
		<div class="bg-gray-50 px-4 py-2.5 border-b border-gray-100 flex items-center gap-2">
			<FileText size={13} class="text-indigo-500" />
			<span class="text-xs font-semibold text-gray-500 uppercase tracking-wider">General Information</span>
		</div>
		<div class="p-4 space-y-3">
			<TextField
				name="name"
				label="Template Name"
				placeholder="e.g. Elastic IP Address"
				bind:value={s.template_name}
				error={(form as any)?.errors?.name as string ?? ''}
				required
			/>
			<TextareaField
				name="description"
				label="Template Description"
				placeholder="Describe the purpose of this EIP…"
				bind:value={s.template_description}
				rows={2}
			/>
			<div class="grid grid-cols-2 gap-3">
				<div>
					<TextField
						name="resource_logical_name"
						label="Resource Logical Name"
						placeholder="e.g. Eip"
						bind:value={s.resource_logical_name}
						error={errors.resource_logical_name || ((form as any)?.errors?.resource_logical_name as string ?? '')}
						hint="Identifier used inside the ROS template"
					/>
				</div>
				<TextField
					name="eip_name"
					label="EIP Name"
					placeholder="e.g. nat-eip"
					bind:value={s.eip_name}
					hint="Friendly label for the allocated IP"
				/>
			</div>
		</div>
	</section>

	<!-- ── 2. IP Assignment notice ───────────────────────────────────────────── -->
	<div class="flex gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3.5">
		<Info size={16} class="text-blue-500 mt-0.5 shrink-0" />
		<div class="text-xs text-blue-800 leading-relaxed">
			<p class="font-semibold mb-0.5">Public IP is automatically assigned by ROS</p>
			<p>You do not enter or choose an IP address. When ROS creates the <code class="bg-blue-100 rounded px-1 font-mono">ALIYUN::VPC::EIP</code> resource, Djezzy Cloud allocates a public IP automatically. The assigned address is returned in the template Outputs as <code class="bg-blue-100 rounded px-1 font-mono">EipAddress</code>.</p>
		</div>
	</div>

	<!-- ── 3. Area ───────────────────────────────────────────────────────────── -->
	<section class="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
		<div class="bg-gray-50 px-4 py-2.5 border-b border-gray-100 flex items-center gap-2">
			<MapPin size={13} class="text-indigo-500" />
			<span class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Area</span>
		</div>
		<div class="p-4 space-y-3">
			<div class="grid grid-cols-2 gap-3">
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

	<!-- ── 4. EIP Settings ───────────────────────────────────────────────────── -->
	<section class="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
		<div class="bg-gray-50 px-4 py-2.5 border-b border-gray-100 flex items-center gap-2">
			<Sliders size={13} class="text-indigo-500" />
			<span class="text-xs font-semibold text-gray-500 uppercase tracking-wider">EIP Settings</span>
		</div>
		<div class="p-4 space-y-3">

			<!-- Charge type -->
			<div>
				<label class="block text-sm font-medium text-gray-700 mb-1.5" for="eip_charge_type">
					Billing Method
				</label>
				<select
					id="eip_charge_type"
					name="internet_charge_type"
					bind:value={s.internet_charge_type}
					class="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400"
				>
					<option value="PayByBandwidth">Pay By Bandwidth — fixed bandwidth cap (Mbps)</option>
					<option value="PayByTraffic">Pay By Traffic — metered per GB transferred</option>
				</select>
			</div>

			<!-- Bandwidth — only meaningful for PayByBandwidth -->
			<TextField
				name="bandwidth"
				label="Bandwidth (Mbps){s.internet_charge_type === 'PayByTraffic' ? ' — upper limit for traffic billing' : ''}"
				type="number"
				placeholder="e.g. 5"
				bind:value={s.bandwidth as unknown as string}
				error={errors.bandwidth}
				hint="Range: 1 – 1000 Mbps. Default: 5 Mbps."
			/>

			<!-- Quantity -->
			<TextField
				name="quantity"
				label="Quantity"
				type="number"
				placeholder="e.g. 1"
				bind:value={s.quantity as unknown as string}
				error={errors.quantity}
				hint="Number of EIPs to allocate (1 – 10). Each generates a separate ROS resource."
			/>

			{#if s.quantity > 1}
				<p class="text-xs text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg px-3 py-2">
					{s.quantity} EIP resources will be created: <strong>{s.resource_logical_name || 'Eip'}1</strong> through <strong>{s.resource_logical_name || 'Eip'}{s.quantity}</strong>. Each gets its own <code class="bg-indigo-100 rounded px-1">AllocationId</code> and <code class="bg-indigo-100 rounded px-1">EipAddress</code> output.
				</p>
			{/if}
		</div>
	</section>
</div>
