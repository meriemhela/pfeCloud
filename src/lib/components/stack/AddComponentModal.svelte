<script lang="ts">
	import {
		X, Search, Plus, Check, AlertCircle,
		Server, TrendingUp, Boxes, Globe, GitBranch, Radio, Shuffle,
		ArrowRightLeft, Lock, HardDrive, FolderOpen, Database, Shield,
		ShieldCheck, ShieldAlert, ScanLine, Package, Activity, FileText,
		Network, Cylinder
	} from 'lucide-svelte';
	import type { ArchitectureStack } from '$lib/utils/stack-builder.js';
	import type { ServiceType } from '$lib/config/serviceDependencies.js';
	import { SERVICE_DEPENDENCIES } from '$lib/config/serviceDependencies.js';
	import { AVAILABLE_SERVICES, SERVICE_CATEGORIES } from '$lib/config/availableServices.js';
	import type { ServiceCategory } from '$lib/config/availableServices.js';

	let {
		open,
		stack,
		onAdd,
		onClose
	}: {
		open: boolean;
		stack: ArchitectureStack;
		onAdd:   (type: ServiceType) => void;
		onClose: () => void;
	} = $props();

	let search          = $state('');
	let activeCategory  = $state<ServiceCategory | 'All'>('All');

	// Icon map — string keys from availableServices catalog → Lucide components
	const ICON_MAP: Record<string, typeof Server> = {
		'server':            Server,
		'trending-up':       TrendingUp,
		'boxes':             Boxes,
		'globe':             Globe,
		'git-branch':        GitBranch,
		'radio':             Radio,
		'shuffle':           Shuffle,
		'arrow-right-left':  ArrowRightLeft,
		'lock':              Lock,
		'hard-drive':        HardDrive,
		'folder-open':       FolderOpen,
		'database':          Database,
		'cylinder':          Cylinder,
		'shield':            Shield,
		'shield-check':      ShieldCheck,
		'shield-alert':      ShieldAlert,
		'scan-line':         ScanLine,
		'package':           Package,
		'activity':          Activity,
		'file-text':         FileText,
		'network':           Network
	};

	type ServiceStatus = {
		canAdd:       boolean;
		alreadyMaxed: boolean;
		missingDeps:  ServiceType[];
	};

	function getStatus(type: ServiceType): ServiceStatus {
		const def          = AVAILABLE_SERVICES.find((s) => s.type === type);
		if (!def) return { canAdd: false, alreadyMaxed: false, missingDeps: [] };

		const presentTypes = new Set(stack.components.map((c) => c.type));
		const count        = stack.components.filter((c) => c.type === type).length;

		if (!def.allowMultiple && count > 0) {
			return { canAdd: false, alreadyMaxed: true, missingDeps: [] };
		}

		const deps        = SERVICE_DEPENDENCIES[type] ?? [];
		const missingDeps = deps.filter((d) => !presentTypes.has(d)) as ServiceType[];

		return { canAdd: missingDeps.length === 0, alreadyMaxed: false, missingDeps };
	}

	const filtered = $derived(
		AVAILABLE_SERVICES.filter((s) => {
			const q = search.toLowerCase();
			const matchesSearch =
				!q ||
				s.label.toLowerCase().includes(q) ||
				s.shortLabel.toLowerCase().includes(q) ||
				s.description.toLowerCase().includes(q);
			const matchesCategory = activeCategory === 'All' || s.category === activeCategory;
			return matchesSearch && matchesCategory;
		})
	);

	function handleAdd(type: ServiceType) {
		onAdd(type);
		onClose();
	}

	function handleKeyDown(e: KeyboardEvent) {
		if (e.key === 'Escape') onClose();
	}
</script>

{#if open}
	<!-- Backdrop -->
	<!-- svelte-ignore a11y_interactive_supports_focus -->
	<div
		role="button"
		class="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
		onclick={onClose}
		onkeydown={handleKeyDown}
	></div>

	<!-- Drawer panel -->
	<div class="fixed inset-y-0 right-0 z-50 flex flex-col w-[560px] max-w-[95vw] bg-white shadow-2xl">

		<!-- Header -->
		<div class="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
			<div>
				<h2 class="text-base font-semibold text-gray-900">Add Component</h2>
				<p class="text-xs text-gray-500 mt-0.5">Select a service to add to your architecture</p>
			</div>
			<button
				onclick={onClose}
				class="p-2 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
				aria-label="Close"
			>
				<X size={18} />
			</button>
		</div>

		<!-- Search -->
		<div class="px-6 py-3 border-b border-gray-100 shrink-0">
			<div class="relative">
				<Search size={14} class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
				<input
					type="text"
					placeholder="Search services…"
					bind:value={search}
					class="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400"
				/>
			</div>
		</div>

		<!-- Category pills -->
		<div class="flex gap-1.5 px-6 py-3 border-b border-gray-100 overflow-x-auto shrink-0">
			{#each ['All', ...SERVICE_CATEGORIES] as cat}
				<button
					onclick={() => { activeCategory = cat as typeof activeCategory; }}
					class="px-3 py-1.5 text-xs font-medium rounded-full whitespace-nowrap transition-colors
						{activeCategory === cat
							? 'bg-indigo-600 text-white'
							: 'bg-gray-100 text-gray-600 hover:bg-gray-200'}"
				>
					{cat}
				</button>
			{/each}
		</div>

		<!-- Service list -->
		<div class="flex-1 overflow-y-auto px-6 py-4 space-y-2">
			{#if filtered.length === 0}
				<div class="flex flex-col items-center justify-center py-16 text-center gap-3">
					<Search size={28} class="text-gray-300" />
					<p class="text-sm font-medium text-gray-500">No services found</p>
					<p class="text-xs text-gray-400">Try a different search term or category</p>
				</div>
			{/if}

			{#each filtered as svc}
				{@const status = getStatus(svc.type)}
				{@const Icon   = ICON_MAP[svc.icon] ?? Server}
				<div class="flex items-start gap-3 p-3.5 rounded-xl border transition-all
					{status.canAdd
						? 'border-gray-200 hover:border-indigo-300 hover:bg-indigo-50/30 cursor-default'
						: 'border-gray-100 bg-gray-50/60'}">

					<!-- Icon -->
					<div class="w-9 h-9 rounded-lg flex items-center justify-center shrink-0
						{status.canAdd ? 'bg-indigo-50 text-indigo-600' : 'bg-gray-100 text-gray-400'}">
						<Icon size={17} />
					</div>

					<!-- Info -->
					<div class="flex-1 min-w-0">
						<div class="flex items-center gap-2 flex-wrap">
							<span class="text-sm font-semibold text-gray-800 {!status.canAdd && !status.alreadyMaxed ? 'opacity-60' : ''}">{svc.label}</span>
							<!-- ROS badge -->
							{#if svc.rosSupported}
								<span class="text-[10px] bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full font-semibold tracking-wide">ROS ✓</span>
							{:else}
								<span class="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full font-semibold tracking-wide">ROS TODO</span>
							{/if}
							<!-- Category pill -->
							<span class="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">{svc.category}</span>
						</div>

						<p class="text-xs text-gray-500 mt-0.5 leading-relaxed {!status.canAdd && !status.alreadyMaxed ? 'opacity-60' : ''}">{svc.description}</p>

						<!-- Status line -->
						{#if status.alreadyMaxed}
							<span class="inline-flex items-center gap-1 mt-1.5 text-xs text-indigo-600 font-medium">
								<Check size={11} /> Already added to stack
							</span>
						{:else if status.missingDeps.length > 0}
							<div class="mt-1.5 flex items-start gap-1 text-xs text-amber-700">
								<AlertCircle size={11} class="shrink-0 mt-0.5" />
								<span>Missing dependencies: <span class="font-semibold">{status.missingDeps.join(', ')}</span></span>
							</div>
						{:else if svc.requiredDependencies.length > 0}
							<div class="mt-1.5 flex flex-wrap gap-1">
								{#each svc.requiredDependencies as dep}
									<span class="text-[10px] bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full font-medium">✓ {dep}</span>
								{/each}
							</div>
						{/if}
					</div>

					<!-- Action button -->
					{#if status.alreadyMaxed}
						<span class="shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-gray-100 text-gray-400 cursor-not-allowed">
							<Check size={11} /> Added
						</span>
					{:else}
						<button
							onclick={() => handleAdd(svc.type)}
							disabled={!status.canAdd}
							class="shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors
								{status.canAdd
									? 'bg-indigo-600 text-white hover:bg-indigo-700'
									: 'bg-gray-100 text-gray-400 cursor-not-allowed'}"
							title={status.canAdd ? `Add ${svc.label}` : `Missing: ${status.missingDeps.join(', ')}`}
						>
							<Plus size={11} /> Add
						</button>
					{/if}
				</div>
			{/each}
		</div>

		<!-- Footer -->
		<div class="shrink-0 px-6 py-3 border-t border-gray-100 bg-gray-50">
			<p class="text-[11px] text-gray-400">
				Services marked <span class="font-semibold text-amber-600">ROS TODO</span> are added to the stack but excluded from the ROS template until the resource type is verified for Djezzy Cloud.
			</p>
		</div>
	</div>
{/if}
