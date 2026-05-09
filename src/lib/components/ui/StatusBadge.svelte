<script lang="ts">
	let {
		label,
		color = 'gray'
	}: {
		label: string;
		color?: 'gray' | 'blue' | 'green' | 'red' | 'yellow' | 'brand';
	} = $props();

	const COLORS: Record<string, string> = {
		gray:   'bg-gray-100 text-gray-600',
		blue:   'bg-blue-50 text-blue-700',
		green:  'bg-green-50 text-green-700',
		red:    'bg-red-50 text-red-700',
		yellow: 'bg-yellow-50 text-yellow-700',
		brand:  'bg-brand-50 text-brand'
	};
</script>

<span class="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium {COLORS[color] ?? COLORS.gray}">
	{label}
</span>
