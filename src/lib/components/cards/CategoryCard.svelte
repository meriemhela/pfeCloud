<script lang="ts">
	import {
		Cpu, Network, Database, Shield, Globe,
		Server, HardDrive, Lock, Zap, Box
	} from 'lucide-svelte';

	let {
		category,
		large = false
	}: {
		category: { id: string; name: string; slug: string; icon_name: string; description?: string | null };
		large?: boolean;
	} = $props();

	const ICONS: Record<string, any> = {
		cpu:      Cpu,
		network:  Network,
		database: Database,
		shield:   Shield,
		globe:    Globe,
		server:   Server,
		'hard-drive': HardDrive,
		lock:     Lock,
		zap:      Zap,
		box:      Box
	};

	let Icon = $derived(ICONS[category.icon_name] ?? Box);
</script>

<a
	href="/templates/{category.slug}"
	class="flex flex-col items-center gap-3 p-5 bg-white rounded-xl border border-gray-100 shadow-sm
		hover:shadow-md hover:border-gray-200 transition-all duration-200 group text-center
		{large ? 'py-7' : ''}"
>
	<!-- Icon circle -->
	<div
		class="rounded-full border-2 border-brand flex items-center justify-center flex-shrink-0
			{large ? 'w-16 h-16' : 'w-14 h-14'}"
	>
		<Icon size={large ? 26 : 22} class="text-brand" />
	</div>

	<span class="text-sm font-semibold text-gray-800 group-hover:text-brand transition-colors leading-tight">
		{category.name}
	</span>

	{#if large && category.description}
		<p class="text-xs text-gray-400 line-clamp-2">{category.description}</p>
	{/if}
</a>
