<script lang="ts">
	import { Eye, EyeOff } from 'lucide-svelte';

	let {
		name,
		label,
		placeholder = '',
		error = '',
		hint = '',
		required = false,
		autocomplete = 'current-password'
	}: {
		name: string;
		label: string;
		placeholder?: string;
		error?: string;
		hint?: string;
		required?: boolean;
		autocomplete?: HTMLInputElement['autocomplete'];
	} = $props();

	let show = $state(false);
</script>

<div>
	<label for={name} class="block text-sm font-medium text-gray-700 mb-1.5">
		{label}
		{#if required}<span class="text-brand ml-0.5">*</span>{/if}
	</label>
	<div class="relative">
		<input
			id={name}
			{name}
			type={show ? 'text' : 'password'}
			{placeholder}
			{required}
			{autocomplete}
			class="w-full px-3 py-2.5 pr-10 rounded-lg border text-sm transition-colors focus:outline-none focus:ring-2
				{error
					? 'border-red-300 focus:ring-red-300/40 bg-red-50'
					: 'border-gray-200 focus:ring-brand/30 focus:border-brand bg-white'}"
		/>
		<button
			type="button"
			onclick={() => { show = !show; }}
			class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
			tabindex="-1"
		>
			{#if show}
				<EyeOff size={16} />
			{:else}
				<Eye size={16} />
			{/if}
		</button>
	</div>
	{#if error}
		<p class="mt-1.5 text-xs text-red-600">{error}</p>
	{:else if hint}
		<p class="mt-1.5 text-xs text-gray-400">{hint}</p>
	{/if}
</div>
