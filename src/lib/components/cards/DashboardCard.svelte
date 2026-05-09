<script lang="ts">
	import {
		Server, Package, TrendingUp, Layers, Network, Database,
		Shield, Globe, HardDrive, Lock, Zap, Box, GitBranch, Folder
	} from 'lucide-svelte';
	import Button from '$lib/components/ui/Button.svelte';

	let {
		title,
		description = '',
		icon = 'box',
		createHref = '#',
		detailHref = '#'
	}: {
		title: string;
		description?: string;
		icon?: string;
		createHref?: string;
		detailHref?: string;
	} = $props();

	const ICONS: Record<string, any> = {
		server: Server, package: Package, 'trending-up': TrendingUp, layers: Layers,
		network: Network, database: Database, shield: Shield, globe: Globe,
		'hard-drive': HardDrive, lock: Lock, zap: Zap, box: Box,
		'git-branch': GitBranch, folder: Folder, container: Package,
		'shield-check': Shield, 'arrow-right-left': Layers, shuffle: Layers
	};

	let Icon = $derived(ICONS[icon] ?? Box);
</script>

<div class="bg-white rounded-xl border border-gray-100 shadow-sm p-5 flex flex-col gap-4 hover:shadow-md transition-shadow">
	<!-- Icon + title -->
	<div class="flex flex-col items-center text-center gap-3">
		<div class="w-20 h-20 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center">
			<Icon size={32} class="text-gray-400" />
		</div>
		<div>
			<h3 class="text-sm font-semibold text-gray-800">{title}</h3>
			{#if description}
				<p class="text-xs text-gray-400 mt-0.5 line-clamp-2">{description}</p>
			{/if}
		</div>
	</div>

	<!-- Actions -->
	<div class="flex gap-2 justify-center">
		<Button variant="secondary" href={detailHref} class="text-xs px-3 py-1.5">Show Details</Button>
		<Button variant="primary" href={createHref} class="text-xs px-3 py-1.5">Create Template</Button>
	</div>
</div>
