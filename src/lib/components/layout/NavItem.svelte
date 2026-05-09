<script lang="ts">
	import { page } from '$app/stores';

	let {
		href,
		label,
		iconName
	}: {
		href: string;
		label: string;
		iconName: string;
	} = $props();

	// Icons map — avoids dynamic imports
	import {
		Home,
		FolderOpen,
		BookOpen,
		Settings,
		LayoutGrid,
		Server,
		Database,
		Network,
		Shield,
		Globe,
		Layers
	} from 'lucide-svelte';

	const ICONS: Record<string, any> = {
		home: Home,
		'folder-open': FolderOpen,
		'book-open': BookOpen,
		settings: Settings,
		'layout-grid': LayoutGrid,
		server: Server,
		database: Database,
		network: Network,
		shield: Shield,
		globe: Globe,
		layers: Layers
	};

	let Icon = $derived(ICONS[iconName] ?? Home);
	let isActive = $derived(
		$page.url.pathname === href || $page.url.pathname.startsWith(href + '/')
	);
</script>

<a
	{href}
	class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150
		{isActive
			? 'bg-white/20 text-white'
			: 'text-white/70 hover:bg-white/10 hover:text-white'}"
>
	<Icon size={18} />
	<span>{label}</span>
</a>
