<script lang="ts">
	import { Plus, Minus, Trash2, CheckCircle2, AlertCircle, ChevronRight } from 'lucide-svelte';
	import type { StackComponent, ArchitectureStack } from '$lib/utils/stack-builder.js';
	import { canRemoveComponent, countByType } from '$lib/utils/stack-builder.js';
	import type { ServiceType } from '$lib/config/serviceDependencies.js';
	import { SERVICE_LABELS } from '$lib/config/serviceDependencies.js';
	import type { ArchitecturePreset } from '$lib/config/architecturePresets.js';

	let {
		stack,
		preset,
		selectedId = $bindable(null),
		onRemove,
		onScale,
		onOpenAddModal
	}: {
		stack: ArchitectureStack;
		preset: ArchitecturePreset;
		selectedId?: string | null;
		onRemove:       (id: string) => void;
		onScale:        (type: ServiceType, delta: number) => void;
		onOpenAddModal: () => void;
	} = $props();

	// Scalable types — the preset defines which types support +/-
	const scalable = $derived(new Set(preset.scalableTypes));

	// Group components by type for display
	type Group = { type: ServiceType; items: StackComponent[] };
	const groups = $derived<Group[]>(
		Object.entries(
			stack.components.reduce<Record<string, StackComponent[]>>((acc, c) => {
				if (!acc[c.type]) acc[c.type] = [];
				acc[c.type].push(c);
				return acc;
			}, {})
		).map(([type, items]) => ({ type: type as ServiceType, items }))
	);

	function typeIcon(type: ServiceType): string {
		const icons: Partial<Record<ServiceType, string>> = {
			VPC:              '🌐', VSwitch:          '🔀', SecurityGroup:    '🛡',  ECS:    '🖥',
			SLB:              '⚖',  EIP:              '📡', NATGateway:       '🔁',  NAS:    '💾',
			RDS:              '🗄',  AutoScaling:      '📈', Kubernetes:       '☸',   VPNGateway: '🔐',
			ContainerRegistry:'📦', SSLServer:        '🔑', SSLClient:        '🔑',
			OSS:              '🪣',  BlockStorage:     '💿', AntiDDoS:         '🛡',  WAF:    '🔒',
			ServerGuard:      '🔍', CloudMonitor:     '📊', LogService:       '📋'
		};
		return icons[type] ?? '⚙';
	}

	function minAllowedCount(type: ServiceType): number {
		return stack.components.filter((c) => c.type === type && c.required).length;
	}
</script>

<div class="flex flex-col gap-1 h-full overflow-y-auto">

	<!-- Component list -->
	{#each groups as group}
		<div class="mb-1">
			<!-- Type header (only shown if scalable) -->
			{#if scalable.has(group.type) && group.items.length > 0}
				<div class="flex items-center justify-between px-2 py-1 mb-0.5">
					<span class="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
						{typeIcon(group.type)} {SERVICE_LABELS[group.type] ?? group.type}
					</span>
					<div class="flex items-center gap-1">
						<button
							onclick={() => onScale(group.type, -1)}
							class="w-5 h-5 flex items-center justify-center rounded border border-gray-200 text-gray-500 hover:bg-gray-100 hover:border-gray-300 transition-colors disabled:opacity-30"
							disabled={countByType(stack, group.type) <= minAllowedCount(group.type)}
							title="Remove one"
						>
							<Minus size={10} />
						</button>
						<span class="text-xs font-medium text-gray-700 w-5 text-center">{group.items.length}</span>
						<button
							onclick={() => onScale(group.type, 1)}
							class="w-5 h-5 flex items-center justify-center rounded border border-gray-200 text-gray-500 hover:bg-gray-100 hover:border-gray-300 transition-colors"
							title="Add one"
						>
							<Plus size={10} />
						</button>
					</div>
				</div>
			{/if}

			<!-- Individual component rows -->
			{#each group.items as comp}
				{@const check = canRemoveComponent(stack, comp.id)}
				<!-- svelte-ignore a11y_interactive_supports_focus -->
				<div
					role="button"
					tabindex="0"
					onclick={() => { selectedId = comp.id; }}
					onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') selectedId = comp.id; }}
					class="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-left transition-all text-sm cursor-pointer
						{selectedId === comp.id
							? 'bg-indigo-600 text-white shadow-sm'
							: 'text-gray-700 hover:bg-gray-100'}"
				>
					<!-- Status indicator -->
					{#if comp.configured}
						<CheckCircle2 size={13} class={selectedId === comp.id ? 'text-green-300' : 'text-green-500'} />
					{:else}
						<AlertCircle size={13} class={selectedId === comp.id ? 'text-yellow-300' : 'text-yellow-500'} />
					{/if}

					<span class="flex-1 truncate font-medium">{comp.displayName}</span>

					{#if comp.required}
						<span class="text-[9px] {selectedId === comp.id ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'} px-1.5 py-0.5 rounded font-medium uppercase tracking-wide">REQ</span>
					{:else if check.allowed}
						<button
							onclick={(e) => { e.stopPropagation(); onRemove(comp.id); }}
							class="p-1 rounded hover:bg-red-50 hover:text-red-500 {selectedId === comp.id ? 'text-white/70 hover:bg-white/20 hover:text-white' : 'text-gray-300'} transition-colors"
							title="Remove"
						>
							<Trash2 size={11} />
						</button>
					{:else}
						<ChevronRight size={12} class={selectedId === comp.id ? 'text-white/50' : 'text-gray-300'} />
					{/if}
				</div>
			{/each}
		</div>
	{/each}

	{#if stack.components.length === 0}
		<p class="text-xs text-gray-400 italic px-3">No components yet.</p>
	{/if}

	<!-- Add Component button -->
	<div class="mt-auto pt-3 border-t border-gray-100">
		<button
			onclick={onOpenAddModal}
			class="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-dashed border-indigo-300 text-xs font-medium text-indigo-600 hover:bg-indigo-50 hover:border-indigo-400 transition-all"
		>
			<Plus size={12} />
			Add Component
		</button>
	</div>
</div>
