<script lang="ts">
	import { Home, ChevronRight } from 'lucide-svelte';
	import StackCard from '$lib/components/cards/StackCard.svelte';
	import CategoryCard from '$lib/components/cards/CategoryCard.svelte';
	import PageTitle from '$lib/components/layout/PageTitle.svelte';

	let { data } = $props();
</script>

<svelte:head><title>Home — InfraCode</title></svelte:head>

<div class="p-8 max-w-[1400px]">
	<!-- Page title (breadcrumb) -->
	<PageTitle crumbs={[{ label: 'Home', icon: Home }]} />

	<!-- Welcome -->
	<div class="mb-8">
		<h1 class="text-2xl font-semibold text-gray-900">
			Welcome, <span class="text-brand">{data.user?.full_name?.split(' ')[0] ?? 'User'}</span>
		</h1>
		<p class="text-sm text-gray-500 mt-1">Manage and deploy your infrastructure templates</p>
	</div>

	<!-- Popular Stacks -->
	<section class="mb-10">
		<div class="flex items-center justify-between mb-4">
			<h2 class="text-base font-semibold text-gray-800">Popular Stack</h2>
			<a
				href="/templates"
				class="text-sm text-brand flex items-center gap-1 hover:underline font-medium"
			>
				View all <ChevronRight size={14} />
			</a>
		</div>

		<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
			{#each data.popularStacks as stack}
				<StackCard {stack} />
			{/each}
		</div>
	</section>

	<!-- Component Templates (categories) -->
	<section>
		<div class="flex items-center justify-between mb-4">
			<h2 class="text-base font-semibold text-gray-800">Component Template</h2>
		</div>

		<div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
			{#each data.categories as category}
				<CategoryCard {category} />
			{/each}
		</div>
	</section>

	<!-- Recent templates (if any) -->
	{#if data.recentTemplates.length > 0}
		<section class="mt-10">
			<div class="flex items-center justify-between mb-4">
				<h2 class="text-base font-semibold text-gray-800">Recent Templates</h2>
				<a href="/my-templates" class="text-sm text-brand hover:underline font-medium">View all</a>
			</div>
			<div class="bg-white rounded-xl border border-gray-100 overflow-hidden">
				<table class="w-full text-sm">
					<thead>
						<tr class="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
							<th class="px-5 py-3 text-left font-medium">Name</th>
							<th class="px-5 py-3 text-left font-medium">Type</th>
							<th class="px-5 py-3 text-left font-medium">Created</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-gray-50">
						{#each data.recentTemplates as t}
							<tr class="hover:bg-gray-50 transition-colors">
								<td class="px-5 py-3 font-medium text-gray-800">
									<a href="/my-templates/{t.id}" class="hover:text-brand">{t.name}</a>
								</td>
								<td class="px-5 py-3 text-gray-500">{t.category_name}</td>
								<td class="px-5 py-3 text-gray-400 text-xs">
									{new Date(t.created_at).toLocaleDateString()}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>
	{/if}
</div>
