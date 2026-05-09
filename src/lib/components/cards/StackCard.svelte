<script lang="ts">
	import { ArrowRight, Layers } from 'lucide-svelte';

	let {
		stack
	}: {
		stack: {
			id: string;
			title: string;
			description: string;
			components: readonly string[];
			features: readonly string[];
			href: string;
		};
	} = $props();
</script>

<a href={stack.href} class="block bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md hover:border-indigo-200 transition-all duration-200 group cursor-pointer no-underline">
	<!-- Image placeholder (gradient) -->
	<div class="h-36 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center relative overflow-hidden">
		<div class="w-14 h-14 rounded-xl bg-white/60 flex items-center justify-center">
			<Layers size={28} class="text-brand" />
		</div>
		<!-- Component pills -->
		<div class="absolute bottom-2 right-2 flex gap-1">
			{#each stack.components as c}
				<span class="text-[10px] bg-white/80 text-gray-700 rounded px-1.5 py-0.5 font-medium border border-white/50">
					{c}
				</span>
			{/each}
		</div>
	</div>

	<!-- Body -->
	<div class="p-4">
		<h3 class="text-sm font-semibold text-gray-800 leading-snug group-hover:text-indigo-600 transition-colors">
			{stack.title}
		</h3>
		<p class="text-xs text-gray-400 mt-1 line-clamp-2">{stack.description}</p>
	</div>
</a>
