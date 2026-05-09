<script lang="ts">
	import { AlertTriangle, CheckCircle2, Plus } from 'lucide-svelte';
	import type { ServiceType } from '$lib/config/serviceDependencies';
	import { SERVICE_LABELS, SERVICE_CREATE_HREFS } from '$lib/config/serviceDependencies';

	let {
		missingDependencies,
		existingDependencies = [],
		returnTo = '/templates/compute/create',
		from = 'ecs'
	}: {
		missingDependencies: ServiceType[];
		existingDependencies?: ServiceType[];
		returnTo?: string;
		from?: string;
	} = $props();

	function getCreateHref(dep: ServiceType): string {
		const base = SERVICE_CREATE_HREFS[dep];
		if (!base) return '#';
		const contextParams = new URLSearchParams();
		if (from) contextParams.set('from', from);
		if (returnTo) contextParams.set('returnTo', returnTo);
		// SERVICE_CREATE_HREFS already includes ?template=... so append with &
		return `${base}&${contextParams.toString()}`;
	}
</script>

{#if missingDependencies.length > 0}
	<div class="mb-6 rounded-xl border border-amber-200 bg-amber-50 overflow-hidden">
		<div class="flex items-start gap-3 px-5 pt-4 pb-3">
			<AlertTriangle size={17} class="text-amber-500 mt-0.5 shrink-0" />
			<div>
				<h3 class="text-sm font-semibold text-amber-800">Missing required dependencies</h3>
				<p class="text-xs text-amber-700 mt-0.5">Create the dependencies below, then you will be redirected back here with your ECS draft preserved.</p>
			</div>
		</div>

		<div class="px-5 pb-4 space-y-2">
			{#each missingDependencies as dep}
				<div class="flex items-center justify-between rounded-lg bg-white border border-amber-200 px-3 py-2.5 gap-3">
					<span class="text-sm text-gray-700">{SERVICE_LABELS[dep]}</span>
					<a
						href={getCreateHref(dep)}
						class="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1.5 rounded-lg transition-colors"
					>
						<Plus size={11} />
						Create
					</a>
				</div>
			{/each}
		</div>

		{#if existingDependencies.length > 0}
			<div class="border-t border-amber-100 px-5 py-3">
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
{/if}
