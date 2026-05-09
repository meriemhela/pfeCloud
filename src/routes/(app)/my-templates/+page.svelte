<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { FolderOpen, Plus, Pencil, Eye, Trash2 } from 'lucide-svelte';
	import PageTitle from '$lib/components/layout/PageTitle.svelte';
	import SearchInput from '$lib/components/ui/SearchInput.svelte';
	import EmptyState from '$lib/components/ui/EmptyState.svelte';
	import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
	import Button from '$lib/components/ui/Button.svelte';
	import Modal from '$lib/components/ui/Modal.svelte';
	import { formatDate, shortId } from '$lib/utils/helpers';

	let { data } = $props();

	let search = $state(data.search);
	let selectedCategory = $state(data.categorySlug);

	// ── Single delete ─────────────────────────────────────────────────────────
	let deleteTarget = $state<{ id: string; name: string } | null>(null);
	let deletingId = $state<string | null>(null);

	// ── Bulk delete ───────────────────────────────────────────────────────────
	let selectedIds = $state(new Set<string>());
	let bulkDeleteOpen = $state(false);
	let bulkDeleting = $state(false);

	let allSelected = $derived(
		data.templates.length > 0 && selectedIds.size === data.templates.length
	);
	let someSelected = $derived(selectedIds.size > 0 && !allSelected);

	function toggleAll(checked: boolean) {
		if (checked) {
			selectedIds = new Set(data.templates.map((t) => t.id));
		} else {
			selectedIds = new Set();
		}
	}

	function toggleOne(id: string, checked: boolean) {
		const next = new Set(selectedIds);
		if (checked) next.add(id); else next.delete(id);
		selectedIds = next;
	}

	// Reset selection when data changes (e.g. after deletion)
	$effect(() => {
		data.templates;
		selectedIds = new Set();
	});

	// Indeterminate state on header checkbox
	let headerCheckbox = $state<HTMLInputElement | null>(null);
	$effect(() => {
		if (headerCheckbox) headerCheckbox.indeterminate = someSelected;
	});

	function applyFilters() {
		const params = new URLSearchParams();
		if (search) params.set('search', search);
		if (selectedCategory) params.set('category', selectedCategory);
		goto(`/my-templates?${params.toString()}`, { replaceState: true });
	}
</script>

<svelte:head><title>My Templates — InfraCode</title></svelte:head>

<div class="p-8 max-w-[1400px]">
	<PageTitle crumbs={[{ label: 'My Templates', icon: FolderOpen }]} />

	<div class="flex items-center justify-between mb-6">
		<h1 class="text-xl font-semibold text-gray-900">My Templates</h1>
		<Button variant="primary" href="/templates">
			<Plus size={16} class="mr-1.5" /> New Template
		</Button>
	</div>

	<!-- Filters + bulk action bar -->
	<div class="flex items-center gap-3 mb-6">
		<SearchInput
			placeholder="Search by template name or ID"
			bind:value={search}
			oninput={applyFilters}
			class="max-w-xs"
		/>
		<select
			bind:value={selectedCategory}
			onchange={applyFilters}
			class="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-brand/30"
		>
			<option value="">All types</option>
			{#each data.categories as cat}
				<option value={cat.slug}>{cat.name}</option>
			{/each}
		</select>

		{#if selectedIds.size > 0}
			<button
				type="button"
				onclick={() => { bulkDeleteOpen = true; }}
				class="ml-auto flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-medium transition-colors"
			>
				<Trash2 size={15} />
				Delete selected ({selectedIds.size})
			</button>
		{/if}
	</div>

	<!-- Table -->
	{#if data.templates.length === 0}
		<EmptyState
			title="No templates yet"
			description={data.search ? 'No templates match your search.' : 'Create your first template to get started.'}
			actionLabel="Browse Templates"
			actionHref="/templates"
		/>
	{:else}
		<div class="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
			<table class="w-full text-sm">
				<thead>
					<tr class="bg-gray-50 text-xs uppercase tracking-wider text-gray-500 border-b border-gray-100">
						<th class="w-10 px-4 py-3">
							<input
								bind:this={headerCheckbox}
								type="checkbox"
								checked={allSelected}
								onchange={(e) => toggleAll((e.target as HTMLInputElement).checked)}
								class="rounded border-gray-300 text-brand"
							/>
						</th>
						<th class="px-4 py-3 text-left font-medium text-brand">ID</th>
						<th class="px-4 py-3 text-left font-medium text-brand">Name</th>
						<th class="px-4 py-3 text-left font-medium text-brand">Type</th>
						<th class="px-4 py-3 text-left font-medium text-brand">Date of creation</th>
						<th class="px-4 py-3 text-right font-medium text-brand">Option</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-gray-50">
					{#each data.templates as tpl (tpl.id)}
						<tr class="hover:bg-gray-50/60 transition-colors group {selectedIds.has(tpl.id) ? 'bg-red-50/40' : ''}">
							<td class="px-4 py-3.5">
								<input
									type="checkbox"
									checked={selectedIds.has(tpl.id)}
									onchange={(e) => toggleOne(tpl.id, (e.target as HTMLInputElement).checked)}
									class="rounded border-gray-300 text-brand"
								/>
							</td>
							<td class="px-4 py-3.5 font-mono text-xs text-gray-500">{shortId(tpl.id)}</td>
							<td class="px-4 py-3.5 font-medium text-gray-800">{tpl.name}</td>
							<td class="px-4 py-3.5">
								<StatusBadge label={tpl.category_name} color="blue" />
							</td>
							<td class="px-4 py-3.5 text-gray-500 text-xs">{formatDate(tpl.created_at)}</td>
							<td class="px-4 py-3.5">
								<div class="flex items-center justify-end gap-2">
									<a
										href="/my-templates/{tpl.id}/edit"
										class="p-1.5 rounded-md text-gray-400 hover:text-brand hover:bg-brand-50 transition-colors"
										title="Edit"
									>
										<Pencil size={15} />
									</a>
									<a
										href="/my-templates/{tpl.id}"
										class="p-1.5 rounded-md text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
										title="View"
									>
										<Eye size={15} />
									</a>
									<button
										type="button"
										onclick={() => { deleteTarget = { id: tpl.id, name: tpl.name }; }}
										class="p-1.5 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
										title="Delete"
									>
										<Trash2 size={15} />
									</button>
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		<div class="flex justify-between items-center mt-4">
			<Button variant="secondary" type="button">back</Button>
			<Button variant="primary" type="button">Next</Button>
		</div>
	{/if}
</div>

<!-- Single delete confirmation modal -->
{#if deleteTarget}
	<Modal
		title="Delete Template"
		onclose={() => { deleteTarget = null; }}
	>
		<p class="text-sm text-gray-600">
			Are you sure you want to delete <strong>{deleteTarget.name}</strong>? This action cannot be undone.
		</p>
		<div class="flex justify-end gap-3 mt-6">
			<Button variant="secondary" onclick={() => { deleteTarget = null; }}>Cancel</Button>
			<form
				method="POST"
				action="?/delete"
				use:enhance={() => {
					deletingId = deleteTarget?.id ?? null;
					return async ({ update }) => {
						deletingId = null;
						deleteTarget = null;
						update();
					};
				}}
			>
				<input type="hidden" name="id" value={deleteTarget.id} />
				<Button variant="danger" type="submit" loading={deletingId === deleteTarget?.id}>
					Delete
				</Button>
			</form>
		</div>
	</Modal>
{/if}

<!-- Bulk delete confirmation modal -->
{#if bulkDeleteOpen}
	<Modal
		title="Delete Selected Templates"
		onclose={() => { bulkDeleteOpen = false; }}
	>
		<p class="text-sm text-gray-600">
			Are you sure you want to delete <strong>{selectedIds.size} template{selectedIds.size > 1 ? 's' : ''}</strong>? This action cannot be undone.
		</p>
		<div class="flex justify-end gap-3 mt-6">
			<Button variant="secondary" onclick={() => { bulkDeleteOpen = false; }}>Cancel</Button>
			<form
				method="POST"
				action="?/deleteMany"
				use:enhance={() => {
					bulkDeleting = true;
					return async ({ update }) => {
						bulkDeleting = false;
						bulkDeleteOpen = false;
						update();
					};
				}}
			>
				{#each [...selectedIds] as id}
					<input type="hidden" name="id" value={id} />
				{/each}
				<Button variant="danger" type="submit" loading={bulkDeleting}>
					Delete {selectedIds.size} template{selectedIds.size > 1 ? 's' : ''}
				</Button>
			</form>
		</div>
	</Modal>
{/if}
