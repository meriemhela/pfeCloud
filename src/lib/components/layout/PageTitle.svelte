<script lang="ts">
	import { ChevronRight } from 'lucide-svelte';

	interface Crumb {
		label: string;
		href?: string;
		icon?: any; // Lucide component
	}

	let { crumbs = [] }: { crumbs: Crumb[] } = $props();
</script>

<nav class="flex items-center gap-1.5 text-sm text-gray-400 mb-6">
	{#each crumbs as crumb, i}
		{#if i > 0}
			<ChevronRight size={13} class="text-gray-300" />
		{/if}

		{#if crumb.href}
			<a
				href={crumb.href}
				class="flex items-center gap-1.5 hover:text-brand transition-colors"
			>
				{#if crumb.icon && i === 0}
					{@const CrumbIcon = crumb.icon}
					<CrumbIcon size={14} />
				{/if}
				{crumb.label}
			</a>
		{:else}
			<span class="flex items-center gap-1.5 text-gray-600 font-medium">
				{#if crumb.icon && i === 0}
					{@const CrumbIcon = crumb.icon}
					<CrumbIcon size={14} />
				{/if}
				{crumb.label}
			</span>
		{/if}
	{/each}
</nav>
