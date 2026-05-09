<script lang="ts">
	import { FolderOpen } from 'lucide-svelte';
	import Button from './Button.svelte';

	let {
		title = 'Nothing here yet',
		description = '',
		actionLabel = '',
		actionHref = ''
	}: {
		title?: string;
		description?: string;
		actionLabel?: string;
		actionHref?: string;
	} = $props();
</script>

<div class="flex flex-col items-center justify-center py-20 px-4 text-center">
	<div class="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
		<FolderOpen size={28} class="text-gray-400" />
	</div>
	<h3 class="text-base font-semibold text-gray-700 mb-1">{title}</h3>
	{#if description}
		<p class="text-sm text-gray-400 max-w-xs">{description}</p>
	{/if}
	{#if actionLabel && actionHref}
		<div class="mt-5">
			<Button variant="primary" href={actionHref}>{actionLabel}</Button>
		</div>
	{/if}
</div>
