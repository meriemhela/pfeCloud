<script lang="ts">
	import Sidebar from '$lib/components/layout/Sidebar.svelte';

	let { children, data } = $props();
</script>

<div class="flex h-screen overflow-hidden bg-gray-50">
	<!-- Fixed sidebar -->
	<Sidebar user={data.user} />

	<!-- Main scrollable content -->
	<main class="flex-1 overflow-y-auto">
		{@render children()}
	</main>
</div>
