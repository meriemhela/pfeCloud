<script lang="ts">
	import { LayoutGrid } from 'lucide-svelte';
	import CategoryCard from '$lib/components/cards/CategoryCard.svelte';
	import PageTitle from '$lib/components/layout/PageTitle.svelte';

	let { data } = $props();
</script>

<svelte:head><title>Templates — InfraCode</title></svelte:head>

<div class="p-8 max-w-[1400px]">
	<PageTitle crumbs={[{ label: 'Template', icon: LayoutGrid }]} />

	<div class="mb-6">
		<h1 class="text-xl font-semibold text-gray-900">Template Categories</h1>
		<p class="text-sm text-gray-500 mt-1">Choose a category to browse and create templates</p>
	</div>

	<div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
		{#each data.categories as category}
			<CategoryCard {category} large />
		{/each}
	</div>
</div>
