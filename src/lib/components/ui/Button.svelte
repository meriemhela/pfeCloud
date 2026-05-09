<script lang="ts">
	import { Loader2 } from 'lucide-svelte';

	let {
		variant = 'primary',
		type = 'button',
		href,
		loading = false,
		disabled = false,
		class: className = '',
		onclick,
		children
	}: {
		variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
		type?: 'button' | 'submit' | 'reset';
		href?: string;
		loading?: boolean;
		disabled?: boolean;
		class?: string;
		onclick?: (e: MouseEvent) => void;
		children?: any;
	} = $props();

	const BASE = 'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed select-none';

	const VARIANTS: Record<string, string> = {
		primary:   'bg-brand text-white hover:bg-brand-dark focus:ring-brand/40 shadow-sm',
		secondary: 'bg-white text-brand border border-brand hover:bg-brand-50 focus:ring-brand/30',
		danger:    'bg-red-600 text-white hover:bg-red-700 focus:ring-red-400',
		ghost:     'bg-transparent text-gray-600 hover:bg-gray-100 focus:ring-gray-300'
	};

	let classes = $derived(`${BASE} ${VARIANTS[variant] ?? VARIANTS.primary} ${className}`);
	let isDisabled = $derived(disabled || loading);
</script>

{#if href && !isDisabled}
	<a {href} class={classes} role="button">
		{@render children?.()}
	</a>
{:else}
	<button
		{type}
		class={classes}
		disabled={isDisabled}
		{onclick}
	>
		{#if loading}
			<Loader2 size={15} class="animate-spin" />
		{/if}
		{@render children?.()}
	</button>
{/if}
