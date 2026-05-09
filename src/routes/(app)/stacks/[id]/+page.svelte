<script lang="ts">
	import { Layers, Copy, Check, AlertCircle, AlertTriangle, Download, RefreshCw } from 'lucide-svelte';
	import PageTitle from '$lib/components/layout/PageTitle.svelte';
	import ArchitectureDiagram from '$lib/components/stack/ArchitectureDiagram.svelte';
	import ComponentSidebar from '$lib/components/stack/ComponentSidebar.svelte';
	import ComponentConfigPanel from '$lib/components/stack/ComponentConfigPanel.svelte';
	import AddComponentModal from '$lib/components/stack/AddComponentModal.svelte';
	import Button from '$lib/components/ui/Button.svelte';

	import { instantiatePreset, removeComponent, addComponent, updateComponentCount, updateComponentConfig, validateStack, countByType } from '$lib/utils/stack-builder.js';
	import type { ArchitectureStack } from '$lib/utils/stack-builder.js';
	import type { ServiceType } from '$lib/config/serviceDependencies.js';
	import { generateStackRosJson } from '$lib/utils/stack-ros-generator.js';
import { FIXED_REGION_ID, FIXED_REGION_COUNTRY } from '$lib/utils/cloud-region.js';

	let { data } = $props();

	// ── Stack state ─────────────────────────────────────────────────────────
	let stack        = $state<ArchitectureStack>(instantiatePreset(data.preset));
	let selectedId   = $state<string | null>(null);
	let activeTab    = $state<'topology' | 'template'>('topology');
	let rosJson      = $state('');
	let copied       = $state(false);
	let toast        = $state<{ message: string; type: 'error' | 'info' } | null>(null);
	let addModalOpen = $state(false);

	// ── Derived ─────────────────────────────────────────────────────────────
	const selectedComponent = $derived(
		selectedId ? stack.components.find(c => c.id === selectedId) ?? null : null
	);

	const validationErrors = $derived(validateStack(stack));
	const hasErrors        = $derived(validationErrors.some(e => e.severity === 'error'));
	const warnings         = $derived(validationErrors.filter(e => e.severity === 'warning').length);

	// ── Handlers ────────────────────────────────────────────────────────────
	function handleAdd(type: ServiceType) {
		stack = addComponent(stack, type);
	}

	function handleRemove(id: string) {
		const result = removeComponent(stack, id);
		if (result.error) {
			toast = { message: result.error, type: 'error' };
			setTimeout(() => (toast = null), 3500);
		} else {
			stack = result.stack;
			if (selectedId === id) selectedId = null;
		}
	}

	function handleScale(type: ServiceType, delta: number) {
		const current = countByType(stack, type);
		stack = updateComponentCount(stack, type, current + delta);
	}

	function handleSaveConfig(id: string, patch: Record<string, unknown>) {
		stack = updateComponentConfig(stack, id, patch);
		selectedId = null;
	}

	function handleGenerate() {
		if (hasErrors) {
			toast = { message: 'Fix validation errors before generating the template.', type: 'error' };
			setTimeout(() => (toast = null), 3500);
			return;
		}
		try {
			rosJson   = generateStackRosJson(stack);
			activeTab = 'template';
		} catch (e) {
			toast = { message: String(e), type: 'error' };
			setTimeout(() => (toast = null), 4000);
		}
	}

	async function handleCopy() {
		if (!rosJson) return;
		await navigator.clipboard.writeText(rosJson);
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}

	function handleReset() {
		stack      = instantiatePreset(data.preset);
		selectedId = null;
		rosJson    = '';
		activeTab  = 'topology';
	}
</script>

<svelte:head><title>{data.preset.name} — Stack Builder — InfraCode</title></svelte:head>

<!-- Toast notification -->
{#if toast}
	<div class="fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-medium
		{toast.type === 'error' ? 'bg-red-600 text-white' : 'bg-gray-800 text-white'}">
		<AlertCircle size={15} />
		{toast.message}
	</div>
{/if}

<AddComponentModal
	open={addModalOpen}
	{stack}
	onAdd={handleAdd}
	onClose={() => { addModalOpen = false; }}
/>

<div class="p-8 max-w-350">
	<PageTitle
		crumbs={[
			{ label: 'Stacks', icon: Layers, href: '/stacks' },
			{ label: data.preset.name }
		]}
	/>

	<!-- Header row -->
	<div class="flex items-start justify-between mb-6 gap-4 flex-wrap">
		<div>
			<h1 class="text-xl font-semibold text-gray-900">{data.preset.name}</h1>
			<p class="text-sm text-gray-500 mt-0.5">{data.preset.description}</p>
		</div>
		<div class="flex items-center gap-2 flex-wrap">
			<button
				onclick={handleReset}
				class="flex items-center gap-1.5 px-3 py-2 text-sm text-gray-600 hover:text-gray-800 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
			>
				<RefreshCw size={13} /> Reset
			</button>
			<Button variant="primary" onclick={handleGenerate} disabled={hasErrors}>
				{#if hasErrors}
					<AlertCircle size={14} /> Fix errors first
				{:else}
					<Download size={14} /> Generate ROS Template
				{/if}
			</Button>
		</div>
	</div>
	<div class="mb-4 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm text-indigo-700">
		All resources will be deployed in {FIXED_REGION_ID} ({FIXED_REGION_COUNTRY}).
	</div>

	<!-- Validation summary -->
	{#if validationErrors.length > 0}
		<div class="mb-4 rounded-xl border
			{hasErrors ? 'border-red-200 bg-red-50' : 'border-amber-200 bg-amber-50'}
			px-4 py-3"
		>
			<div class="flex items-start gap-2">
				{#if hasErrors}
					<AlertCircle size={15} class="text-red-500 mt-0.5 shrink-0" />
				{:else}
					<AlertTriangle size={15} class="text-amber-500 mt-0.5 shrink-0" />
				{/if}
				<div>
					<p class="text-sm font-medium {hasErrors ? 'text-red-800' : 'text-amber-800'}">
						{validationErrors.filter(e => e.severity === 'error').length} error(s),
						{warnings} warning(s)
					</p>
					<ul class="mt-1 space-y-0.5">
						{#each validationErrors.filter(e => e.severity === 'error') as err}
							<li class="text-xs text-red-700">• {err.message}</li>
						{/each}
					</ul>
				</div>
			</div>
		</div>
	{/if}

	<!-- 3-column builder layout -->
	<div class="grid grid-cols-[220px_1fr_320px] gap-4 items-start min-h-125">

		<!-- Left: component sidebar -->
		<div class="bg-white rounded-xl border border-gray-100 shadow-sm p-3 sticky top-6">
			<p class="text-[10px] font-semibold text-gray-400 uppercase tracking-wider px-2 mb-2">Components</p>
			<ComponentSidebar
				{stack}
				preset={data.preset}
				bind:selectedId
				onRemove={handleRemove}
				onScale={handleScale}
				onOpenAddModal={() => { addModalOpen = true; }}
			/>
		</div>

		<!-- Center: topology or template -->
		<div class="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
			<!-- Tab bar -->
			<div class="flex border-b border-gray-100">
				<button
					onclick={() => activeTab = 'topology'}
					class="flex-1 py-2.5 text-sm font-medium transition-colors
						{activeTab === 'topology' ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/40' : 'text-gray-500 hover:text-gray-700'}"
				>
					Topology
				</button>
				<button
					onclick={() => { if (!rosJson) handleGenerate(); else activeTab = 'template'; }}
					class="flex-1 py-2.5 text-sm font-medium transition-colors
						{activeTab === 'template' ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/40' : 'text-gray-500 hover:text-gray-700'}"
				>
					ROS Template
					{#if rosJson}
						<span class="ml-1 text-xs bg-green-100 text-green-700 rounded-full px-1.5 py-0.5">Ready</span>
					{/if}
				</button>
			</div>

			<!-- Tab content -->
			<div class="p-5">
				{#if activeTab === 'topology'}
					<ArchitectureDiagram components={stack.components} />
				{:else if rosJson}
					<div class="relative">
						<button
							onclick={handleCopy}
							class="absolute top-2 right-2 flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors
								{copied ? 'bg-green-100 text-green-700' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}"
						>
							{#if copied}
								<Check size={11} /> Copied!
							{:else}
								<Copy size={11} /> Copy
							{/if}
						</button>
						<pre class="text-xs text-gray-700 bg-gray-50 rounded-lg p-4 overflow-auto max-h-150 font-mono leading-relaxed whitespace-pre-wrap">{rosJson}</pre>
					</div>
				{:else}
					<div class="flex flex-col items-center justify-center py-16 text-center gap-3">
						<div class="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center">
							<Download size={22} class="text-gray-400" />
						</div>
						<p class="text-sm font-medium text-gray-700">No template generated yet</p>
						<p class="text-xs text-gray-400">Click "Generate ROS Template" to produce the JSON.</p>
						<Button variant="primary" onclick={handleGenerate} disabled={hasErrors}>
							Generate ROS Template
						</Button>
					</div>
				{/if}
			</div>
		</div>

		<!-- Right: component config panel -->
		<div class="bg-white rounded-xl border border-gray-100 shadow-sm sticky top-6 overflow-hidden">
			{#if selectedComponent}
				<ComponentConfigPanel
					component={selectedComponent}
					{stack}
					onSave={handleSaveConfig}
					onClose={() => (selectedId = null)}
				/>
			{:else}
				<div class="flex flex-col items-center justify-center py-16 px-6 text-center gap-3">
					<div class="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center">
						<Layers size={20} class="text-indigo-400" />
					</div>
					<p class="text-sm font-medium text-gray-700">Select a component</p>
					<p class="text-xs text-gray-400 leading-relaxed">
						Click a component in the list to configure its settings.
					</p>
				</div>
			{/if}
		</div>
	</div>
</div>
