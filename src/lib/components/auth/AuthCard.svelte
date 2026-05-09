<script lang="ts">
	import { APP_NAME, APP_LOGO } from '$lib/utils/constants';

	let {
		title,
		subtitle = '',
		footer = '',
		children
	}: {
		title: string;
		subtitle?: string;
		footer?: string;
		children?: any;
	} = $props();
</script>

<div class="w-full max-w-md">
	<!-- Brand header -->
	<div class="flex flex-col items-center mb-8">
		<div
			class="w-14 h-14 rounded-2xl flex items-center justify-center mb-4 overflow-hidden shadow-lg"
			style="background-color: #B9182F;"
		>
			<img
				src={APP_LOGO}
				alt="{APP_NAME} logo"
				class="w-9 h-9 object-contain"
				onerror={(e) => {
					(e.currentTarget as HTMLImageElement).style.display = 'none';
				}}
			/>
		</div>
		<h1 class="text-2xl font-semibold text-gray-900">{title}</h1>
		{#if subtitle}
			<p class="text-sm text-gray-500 mt-1 text-center">{subtitle}</p>
		{/if}
	</div>

	<!-- Card -->
	<div class="bg-white rounded-2xl shadow-sm border border-gray-100 px-8 py-8">
		{@render children?.()}
	</div>

	<!-- Footer -->
	{#if footer}
		<p class="text-center text-sm text-gray-500 mt-5">
			{@html footer}
		</p>
	{/if}
</div>
