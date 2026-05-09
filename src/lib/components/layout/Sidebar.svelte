<script lang="ts">
	import { enhance } from '$app/forms';
	import LogoBrand from './LogoBrand.svelte';
	import NavItem from './NavItem.svelte';
	import { LogOut } from 'lucide-svelte';
	import { NAV_ITEMS } from '$lib/utils/constants';

	let { user }: { user: { full_name: string; email: string } | null } = $props();
</script>

<aside
	class="w-[200px] flex-shrink-0 h-screen flex flex-col"
	style="background-color: #B9182F;"
>
	<!-- Logo -->
	<div class="px-4 pt-5 pb-6">
		<LogoBrand />
	</div>

	<!-- Navigation -->
	<nav class="flex-1 px-3 space-y-1 overflow-y-auto">
		{#each NAV_ITEMS as item}
			<NavItem href={item.href} label={item.label} iconName={item.icon} />
		{/each}
	</nav>

	<!-- User + Logout -->
	<div class="px-3 pb-4 mt-auto">
		<div class="border-t border-white/20 pt-4 mb-2">
			{#if user}
				<div class="px-2 mb-3">
					<p class="text-white text-xs font-medium truncate">{user.full_name}</p>
					<p class="text-white/50 text-xs truncate">{user.email}</p>
				</div>
			{/if}
		</div>

		<form method="POST" action="/logout" use:enhance>
			<button
				type="submit"
				class="flex w-full items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-white/70 hover:bg-white/10 hover:text-white transition-all duration-150"
			>
				<LogOut size={18} />
				<span>Logout</span>
			</button>
		</form>
	</div>
</aside>
