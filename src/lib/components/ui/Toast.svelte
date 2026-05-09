<script lang="ts">
	import { CheckCircle2, XCircle, Info, AlertTriangle, X } from 'lucide-svelte';
	import { toasts, removeToast } from '$lib/stores/toast.svelte';

	const ICONS: Record<string, any> = {
		success: CheckCircle2,
		error:   XCircle,
		info:    Info,
		warning: AlertTriangle
	};

	const COLORS: Record<string, string> = {
		success: 'bg-green-50 border-green-200 text-green-800',
		error:   'bg-red-50 border-red-200 text-red-800',
		info:    'bg-blue-50 border-blue-200 text-blue-800',
		warning: 'bg-yellow-50 border-yellow-200 text-yellow-800'
	};

	const ICON_COLORS: Record<string, string> = {
		success: 'text-green-500',
		error:   'text-red-500',
		info:    'text-blue-500',
		warning: 'text-yellow-500'
	};
</script>

<!-- Toast stack — bottom-right -->
{#if toasts.length > 0}
	<div class="fixed bottom-6 right-6 z-[100] flex flex-col gap-2 pointer-events-none">
		{#each toasts as toast (toast.id)}
			{@const ToastIcon = ICONS[toast.type] ?? Info}
			<div
				class="pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-md max-w-sm
					{COLORS[toast.type] ?? COLORS.info}"
			>
				<ToastIcon
					size={18}
					class="flex-shrink-0 mt-0.5 {ICON_COLORS[toast.type]}"
				/>
				<p class="text-sm flex-1">{toast.message}</p>
				<button
					type="button"
					onclick={() => removeToast(toast.id)}
					class="text-current opacity-50 hover:opacity-100 transition-opacity flex-shrink-0"
				>
					<X size={15} />
				</button>
			</div>
		{/each}
	</div>
{/if}
