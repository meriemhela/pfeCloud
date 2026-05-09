<script lang="ts">
	import { AlertTriangle, CheckCircle2, ArrowRight, Plus } from 'lucide-svelte';
	import type { ServiceType } from '$lib/config/serviceDependencies';
	import { SERVICE_LABELS, SERVICE_CREATE_HREFS } from '$lib/config/serviceDependencies';

	let {
		missingDependencies,
		existingDependencies,
		canCreate,
		hardBlock,
		serviceName = ''
	}: {
		missingDependencies: ServiceType[];
		existingDependencies: ServiceType[];
		canCreate: boolean;
		hardBlock: boolean;
		serviceName?: string;
	} = $props();

	const hasMissing   = $derived(missingDependencies.length > 0);
	const hasExisting  = $derived(existingDependencies.length > 0);
	const showBlock    = $derived(hasMissing);
</script>

{#if showBlock}
	<div class="mb-6 rounded-xl border border-amber-200 bg-amber-50 overflow-hidden">
		<!-- Header -->
		<div class="flex items-start gap-3 px-5 pt-4 pb-3">
			<AlertTriangle size={17} class="text-amber-500 mt-0.5 shrink-0" />
			<div>
				<h3 class="text-sm font-semibold text-amber-800">
					{hardBlock ? 'Missing required dependencies' : 'Recommended dependencies missing'}
				</h3>
				<p class="text-xs text-amber-700 mt-0.5">
					{#if hardBlock}
						The following templates must be created before you can save
						{serviceName ? `a ${serviceName}` : 'this'} template.
					{:else}
						The following templates are recommended. You can still save, but you may need them later.
					{/if}
				</p>
			</div>
		</div>

		<!-- Missing dependencies list -->
		<div class="px-5 pb-4 space-y-2">
			{#each missingDependencies as dep}
				<div class="flex items-center justify-between rounded-lg bg-white border border-amber-200 px-3 py-2.5 gap-3">
					<div class="flex items-center gap-2 min-w-0">
						<div class="w-2 h-2 rounded-full bg-amber-400 shrink-0"></div>
						<span class="text-sm text-gray-700 truncate">{SERVICE_LABELS[dep]}</span>
					</div>
					<a
						href={SERVICE_CREATE_HREFS[dep]}
						class="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1.5 rounded-lg transition-colors shrink-0"
					>
						<Plus size={11} />
						Create
					</a>
				</div>
			{/each}
		</div>

		<!-- Existing (satisfied) dependencies — shown as a compact footer when mixed -->
		{#if hasExisting}
			<div class="border-t border-amber-100 px-5 py-3">
				<p class="text-xs text-amber-600 font-medium mb-2">Already satisfied:</p>
				<div class="flex flex-wrap gap-2">
					{#each existingDependencies as dep}
						<span class="inline-flex items-center gap-1 text-xs text-green-700 bg-green-50 border border-green-200 px-2 py-1 rounded-full">
							<CheckCircle2 size={11} />
							{SERVICE_LABELS[dep]}
						</span>
					{/each}
				</div>
			</div>
		{/if}
	</div>
{:else if !canCreate}
	<!-- Fallback — shouldn't normally reach here but be safe -->
	<div class="mb-6 rounded-xl border border-gray-200 bg-gray-50 px-5 py-4 text-sm text-gray-600">
		All dependencies are satisfied. You can proceed.
	</div>
{/if}
