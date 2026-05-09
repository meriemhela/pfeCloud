<script lang="ts">
	import { Search } from 'lucide-svelte';

	let {
		value = $bindable(''),
		placeholder = 'Search…',
		oninput,
		class: className = ''
	}: {
		value?: string;
		placeholder?: string;
		oninput?: () => void;
		class?: string;
	} = $props();
</script>

<div class="relative {className}">
	<Search size={15} class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
	<input
		type="search"
		{placeholder}
		bind:value
		{oninput}
		class="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand placeholder:text-gray-400"
	/>
</div>
