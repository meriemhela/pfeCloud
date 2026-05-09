<script lang="ts">
	import { Layers, ChevronRight, Globe, Shield, TrendingUp, ArrowRightLeft } from 'lucide-svelte';
	import PageTitle from '$lib/components/layout/PageTitle.svelte';
	import { ARCHITECTURE_PRESETS } from '$lib/config/architecturePresets.js';
	import { SERVICE_LABELS } from '$lib/config/serviceDependencies.js';

	const ICON_MAP: Record<string, any> = {
		globe: Globe, shield: Shield, 'trending-up': TrendingUp,
		'arrow-right-left': ArrowRightLeft, layers: Layers
	};

	// Component type labels for the chips
	function presetTypeChips(preset: typeof ARCHITECTURE_PRESETS[0]): string[] {
		const types = [...new Set(preset.components.map(c => c.type))];
		return types.map(t => SERVICE_LABELS[t]?.split(' ')[0] ?? t);
	}
</script>

<svelte:head><title>Stack Builder — InfraCode</title></svelte:head>

<div class="p-8 max-w-[1400px]">
	<PageTitle crumbs={[{ label: 'Stacks', icon: Layers }]} />

	<div class="mb-8">
		<h1 class="text-2xl font-semibold text-gray-900">Architecture Stacks</h1>
		<p class="text-sm text-gray-500 mt-1">
			Start from a predefined architecture, customize the components and generate a single ROS template.
		</p>
	</div>

	<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-5">
		{#each ARCHITECTURE_PRESETS as preset}
			{@const Icon = ICON_MAP[preset.icon] ?? Layers}
			{@const chips = presetTypeChips(preset)}
			<a
				href="/stacks/{preset.id}"
				class="group bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md hover:border-indigo-200 transition-all duration-200 flex flex-col"
			>
				<!-- Header gradient -->
				<div class="h-32 bg-gradient-to-br from-indigo-50 to-indigo-100 flex items-center justify-center relative overflow-hidden">
					<div class="w-14 h-14 rounded-xl bg-white/70 border border-indigo-100 flex items-center justify-center">
						<Icon size={28} class="text-indigo-500" />
					</div>
					<!-- Component type chips -->
					<div class="absolute bottom-2 right-2 flex flex-wrap gap-1 justify-end max-w-[80%]">
						{#each chips.slice(0, 4) as chip}
							<span class="text-[9px] bg-white/80 text-gray-600 rounded px-1.5 py-0.5 font-medium border border-white/50">
								{chip}
							</span>
						{/each}
						{#if chips.length > 4}
							<span class="text-[9px] bg-white/80 text-gray-500 rounded px-1.5 py-0.5">+{chips.length - 4}</span>
						{/if}
					</div>
				</div>

				<!-- Body -->
				<div class="flex-1 p-4">
					<h3 class="text-sm font-semibold text-gray-800 group-hover:text-indigo-600 transition-colors leading-snug">
						{preset.name}
					</h3>
					<p class="text-xs text-gray-400 mt-1 line-clamp-2">{preset.description}</p>

					<!-- Features -->
					<ul class="mt-3 space-y-1">
						{#each preset.features.slice(0, 3) as feature}
							<li class="flex items-start gap-1.5 text-xs text-gray-500">
								<span class="mt-0.5 text-indigo-400">•</span>
								{feature}
							</li>
						{/each}
					</ul>
				</div>

				<!-- Footer -->
				<div class="px-4 py-3 border-t border-gray-50 flex items-center justify-between">
					<span class="text-xs text-gray-400">{preset.components.length} components</span>
					<span class="flex items-center gap-1 text-xs font-medium text-indigo-600 group-hover:gap-2 transition-all">
						Configure <ChevronRight size={13} />
					</span>
				</div>
			</a>
		{/each}
	</div>
</div>
