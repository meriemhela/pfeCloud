<script lang="ts">
	let { children } = $props();
</script>

<!-- Full-screen centered auth layout -->
<div class="min-h-screen bg-gray-50 flex items-center justify-center p-4">
	{@render children()}
</div>
