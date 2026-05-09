<script lang="ts">
	import { APP_LOGO, APP_NAME } from '$lib/utils/constants';

	let { collapsed = false }: { collapsed?: boolean } = $props();
</script>

<a href="/home" class="flex items-center gap-2.5 select-none">
	<!-- Cloud icon fallback if logo file missing -->
	<div class="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0 overflow-hidden">
		<img
			src={APP_LOGO}
			alt="{APP_NAME} logo"
			class="w-6 h-6 object-contain"
			onerror={(e) => {
				(e.currentTarget as HTMLImageElement).style.display = 'none';
			}}
		/>
		<span class="text-white font-bold text-sm hidden fallback-icon">IC</span>
	</div>

	{#if !collapsed}
		<span class="text-white font-semibold text-base tracking-tight">{APP_NAME}</span>
	{/if}
</a>
