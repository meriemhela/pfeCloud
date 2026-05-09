<script lang="ts">
	import { Globe, Shield, Server, Network, ArrowDown, Database, HardDrive } from 'lucide-svelte';
	import type { StackComponent } from '$lib/utils/stack-builder.js';

	let { components }: { components: StackComponent[] } = $props();

	// Derived component groups
	const vpc       = $derived(components.find(c => c.type === 'VPC'));
	const vswitches = $derived(components.filter(c => c.type === 'VSwitch'));
	const sgs       = $derived(components.filter(c => c.type === 'SecurityGroup'));
	const ecsList   = $derived(components.filter(c => c.type === 'ECS'));
	const slbList   = $derived(components.filter(c => c.type === 'SLB'));
	const eipList   = $derived(components.filter(c => c.type === 'EIP'));
	const natList   = $derived(components.filter(c => c.type === 'NATGateway'));
	const nasList   = $derived(components.filter(c => c.type === 'NAS'));
	const rdsList   = $derived(components.filter(c => c.type === 'RDS'));

	const hasInternet = $derived(slbList.length > 0 || eipList.length > 0);
	const hasVpcLevel = $derived(natList.length > 0 || nasList.length > 0 || rdsList.length > 0);

	// Distribute ECS across VSwitches for display (all in first VSwitch by default)
	function ecsForVswitch(vswitchIdx: number): StackComponent[] {
		if (vswitches.length === 0) return vswitchIdx === 0 ? ecsList : [];
		if (vswitches.length === 1) return ecsList;
		// Distribute evenly
		return ecsList.filter((_, i) => i % vswitches.length === vswitchIdx);
	}
</script>

<div class="flex flex-col items-center gap-0 select-none text-xs">

	<!-- Internet / Users -->
	{#if hasInternet}
		<div class="flex items-center gap-2 px-4 py-2 bg-slate-100 border border-slate-300 rounded-lg text-slate-600 font-medium">
			<Globe size={14} />
			<span>Internet / Users</span>
		</div>
		<div class="w-px h-5 bg-slate-300 mx-auto"></div>
	{/if}

	<!-- EIP (if standalone, outside SLB) -->
	{#each eipList as eip}
		<div class="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-50 border border-cyan-300 rounded-lg text-cyan-700 font-medium">
			<span class="text-[10px] font-bold">IP</span>
			<span>{eip.config.eip_name ?? eip.displayName}</span>
		</div>
		<div class="w-px h-5 bg-slate-300 mx-auto"></div>
	{/each}

	<!-- SLB -->
	{#each slbList as slb}
		<div class="flex items-center gap-2 px-4 py-2 bg-amber-50 border border-amber-300 rounded-lg text-amber-700 font-medium">
			<Network size={13} />
			<span>SLB — {slb.config.slb_name ?? slb.logicalName}</span>
			<span class="text-[10px] bg-amber-200 text-amber-800 rounded px-1 py-0.5 uppercase">TODO: verify ROS type</span>
		</div>
		<div class="w-px h-5 bg-slate-300 mx-auto"></div>
	{/each}

	<!-- VPC container -->
	{#if vpc}
		<div class="w-full border-2 border-dashed border-indigo-400 rounded-xl bg-indigo-50/40 p-4 relative">
			<!-- VPC label -->
			<span class="absolute -top-3 left-4 bg-white px-2 text-xs font-semibold text-indigo-600 border border-indigo-300 rounded">
				VPC — {vpc.config.vpc_name ?? vpc.logicalName}
				{#if vpc.config.cidr_block}
					<span class="font-normal text-indigo-400"> / {vpc.config.cidr_block}</span>
				{/if}
			</span>

			<!-- NAT Gateway / VPC-level services (above VSwitches) -->
			{#if natList.length > 0}
				<div class="flex gap-3 mb-3 flex-wrap">
					{#each natList as nat}
						<div class="flex items-center gap-1.5 px-3 py-1.5 bg-teal-50 border border-teal-300 rounded-lg text-teal-700 text-[11px] font-medium">
							<ArrowDown size={11} />
							<span>NAT — {nat.config.nat_gateway_name ?? nat.logicalName}</span>
							<span class="text-[9px] bg-teal-200 text-teal-800 rounded px-1">TODO</span>
						</div>
					{/each}
				</div>
			{/if}

			<!-- Security Group badge(s) -->
			{#if sgs.length > 0}
				<div class="flex gap-2 mb-3 flex-wrap">
					{#each sgs as sg}
						<span class="inline-flex items-center gap-1 text-[11px] bg-red-50 border border-red-200 text-brand rounded-full px-2.5 py-1 font-medium">
							<Shield size={10} />
							{sg.config.sg_name ?? sg.logicalName}
						</span>
					{/each}
				</div>
			{/if}

			<!-- VSwitches + ECS -->
			{#if vswitches.length > 0}
				<div class="flex gap-3 flex-wrap">
					{#each vswitches as vs, vsIdx}
						<div class="flex-1 min-w-[160px] border border-blue-300 rounded-lg bg-blue-50/60 p-3">
							<!-- VSwitch label -->
							<div class="text-[10px] font-semibold text-blue-600 mb-2 flex items-center gap-1">
								<Network size={10} />
								<span>{vs.config.vswitch_name ?? vs.logicalName}</span>
								{#if vs.config.cidr_block}
									<span class="text-blue-400 font-normal">{vs.config.cidr_block}</span>
								{/if}
							</div>
							<!-- ECS instances -->
							<div class="flex flex-wrap gap-2">
								{#each ecsForVswitch(vsIdx) as ecs}
									<div class="flex flex-col items-center gap-1 px-2.5 py-2 bg-green-50 border border-green-300 rounded-lg text-green-700 min-w-[64px]">
										<Server size={14} />
										<span class="font-medium text-[10px] leading-tight text-center">{ecs.config.instance_name ?? ecs.logicalName}</span>
										{#if ecs.config.instance_type}
											<span class="text-[9px] text-green-500 leading-tight">{ecs.config.instance_type}</span>
										{/if}
									</div>
								{/each}
								{#if ecsForVswitch(vsIdx).length === 0}
									<span class="text-[10px] text-blue-400 italic">No ECS</span>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			{:else if ecsList.length > 0}
				<!-- ECS without explicit VSwitch grouping -->
				<div class="flex flex-wrap gap-2 mt-1">
					{#each ecsList as ecs}
						<div class="flex flex-col items-center gap-1 px-2.5 py-2 bg-green-50 border border-green-300 rounded-lg text-green-700 min-w-[64px]">
							<Server size={14} />
							<span class="font-medium text-[10px] leading-tight text-center">{ecs.config.instance_name ?? ecs.logicalName}</span>
						</div>
					{/each}
				</div>
			{/if}

			<!-- NAS / RDS at VPC level -->
			{#if hasVpcLevel}
				<div class="flex gap-3 mt-3 flex-wrap">
					{#each nasList as nas}
						<div class="flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 border border-purple-300 rounded-lg text-purple-700 text-[11px] font-medium">
							<HardDrive size={11} />
							<span>NAS — {nas.config.file_system_name ?? nas.logicalName}</span>
							<span class="text-[9px] bg-purple-200 text-purple-800 rounded px-1">TODO</span>
						</div>
					{/each}
					{#each rdsList as rds}
						<div class="flex items-center gap-1.5 px-3 py-1.5 bg-orange-50 border border-orange-300 rounded-lg text-orange-700 text-[11px] font-medium">
							<Database size={11} />
							<span>RDS — {rds.config.db_instance_name ?? rds.logicalName}</span>
							<span class="text-[9px] bg-orange-200 text-orange-800 rounded px-1">TODO</span>
						</div>
					{/each}
				</div>
			{/if}
		</div>
	{:else}
		<!-- No VPC — show empty state -->
		<div class="flex items-center justify-center w-full h-24 border-2 border-dashed border-gray-200 rounded-xl text-gray-400 text-xs">
			Add a VPC to see the topology
		</div>
	{/if}

	<!-- Components outside VPC (remaining types) -->
	{#each components.filter(c => !['VPC','VSwitch','SecurityGroup','ECS','SLB','EIP','NATGateway','NAS','RDS'].includes(c.type)) as other}
		<div class="mt-2 flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 border border-gray-300 rounded-lg text-gray-600 text-[11px] font-medium">
			<span>{other.displayName}</span>
			<span class="text-[9px] bg-gray-200 text-gray-600 rounded px-1">TODO</span>
		</div>
	{/each}
</div>
