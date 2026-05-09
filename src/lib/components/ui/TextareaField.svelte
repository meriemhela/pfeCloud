<script lang="ts">
	let {
		name,
		label,
		value = $bindable(''),
		placeholder = '',
		rows = 4,
		error = '',
		hint = '',
		required = false,
		class: className = ''
	}: {
		name: string;
		label: string;
		value?: string;
		placeholder?: string;
		rows?: number;
		error?: string;
		hint?: string;
		required?: boolean;
		class?: string;
	} = $props();
</script>

<div class={className}>
	<label for={name} class="block text-sm font-medium text-gray-700 mb-1.5">
		{label}
		{#if required}<span class="text-brand ml-0.5">*</span>{/if}
	</label>
	<textarea
		id={name}
		{name}
		{placeholder}
		{rows}
		{required}
		bind:value
		class="w-full px-3 py-2.5 rounded-lg border text-sm resize-none transition-colors focus:outline-none focus:ring-2
			{error
				? 'border-red-300 focus:ring-red-300/40 bg-red-50'
				: 'border-gray-200 focus:ring-brand/30 focus:border-brand bg-white'}"
	></textarea>
	{#if error}
		<p class="mt-1.5 text-xs text-red-600">{error}</p>
	{:else if hint}
		<p class="mt-1.5 text-xs text-gray-400">{hint}</p>
	{/if}
</div>
