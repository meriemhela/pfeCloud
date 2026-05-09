<script lang="ts">
	import { X } from 'lucide-svelte';

	let {
		title,
		onclose,
		children
	}: {
		title: string;
		onclose?: () => void;
		children?: any;
	} = $props();

	function handleBackdrop(e: MouseEvent) {
		if (e.target === e.currentTarget) onclose?.();
	}

	function handleKey(e: KeyboardEvent) {
		if (e.key === 'Escape') onclose?.();
	}
</script>

<svelte:window onkeydown={handleKey} />

<!-- Backdrop -->
<div
	class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
	role="dialog"
	aria-modal="true"
	aria-label={title}
	onclick={handleBackdrop}
>
	<!-- Panel -->
	<div
		class="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 relative animate-in fade-in zoom-in-95 duration-150"
		role="document"
	>
		<!-- Header -->
		<div class="flex items-center justify-between mb-4">
			<h2 class="text-base font-semibold text-gray-900">{title}</h2>
			{#if onclose}
				<button
					type="button"
					onclick={onclose}
					class="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-lg hover:bg-gray-100"
				>
					<X size={18} />
				</button>
			{/if}
		</div>

		{@render children?.()}
	</div>
</div>
