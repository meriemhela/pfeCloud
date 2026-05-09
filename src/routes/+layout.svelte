<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';
	import Toast from '$lib/components/ui/Toast.svelte';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>InfraCode — Infrastructure Template Platform</title>
</svelte:head>

{@render children()}

<!-- Global toast notification layer -->
<Toast />
