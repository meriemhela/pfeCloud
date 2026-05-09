<script lang="ts">
	import { LayoutGrid } from 'lucide-svelte';
	import PageTitle from '$lib/components/layout/PageTitle.svelte';
	import DashboardCard from '$lib/components/cards/DashboardCard.svelte';

	let { data } = $props();
</script>

<svelte:head><title>Template › {data.category.name} — InfraCode</title></svelte:head>

<div class="p-8 max-w-[1400px]">
	<PageTitle
		crumbs={[
			{ label: 'Template', icon: LayoutGrid, href: '/templates' },
			{ label: data.category.name }
		]}
	/>

	<div class="mb-6">
		<h1 class="text-xl font-semibold text-gray-900">{data.category.name}</h1>
		{#if data.category.description}
			<p class="text-sm text-gray-500 mt-1">{data.category.description}</p>
		{/if}
	</div>

	<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
		{#each data.templates as tpl}
			<DashboardCard
				title={tpl.name}
				description={tpl.description}
				icon={tpl.icon}
				createHref="/templates/{data.category.slug}/create?template={encodeURIComponent(tpl.name)}"
				detailHref="/templates/{data.category.slug}/create?template={encodeURIComponent(tpl.name)}&detail=1"
			/>
		{/each}
	</div>
</div>
