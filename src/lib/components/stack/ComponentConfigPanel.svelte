<script lang="ts">
	import { Save, X } from 'lucide-svelte';
	import type { StackComponent, ArchitectureStack } from '$lib/utils/stack-builder.js';
	import { INSTANCE_TYPES, DISK_CATEGORIES } from '$lib/utils/ecs-template.js';
	import {
		OS_FAMILY_KEYS,
		listVersionKeys,
		listImages,
		defaultImageIdFor,
		familyLabel,
		mergeEcsOsIntoState,
		isKnownOsFamily,
		findCatalogOsByImageId
	} from '$lib/utils/djezzy-operating-systems.js';
	import { FIXED_REGION_ID, FIXED_REGION_COUNTRY } from '$lib/utils/cloud-region.js';

	let {
		component,
		stack,
		onSave,
		onClose
	}: {
		component: StackComponent;
		stack: ArchitectureStack;
		onSave:  (id: string, patch: Record<string, unknown>) => void;
		onClose: () => void;
	} = $props();

	// Local copy of config — editing is batched and applied on Save
	let local = $state<Record<string, unknown>>({ ...component.config });

	// Re-sync when component changes
	$effect(() => {
		local = { ...component.config };
		if (component.type === 'ECS') {
			local = mergeEcsOsIntoState(local) as Record<string, unknown>;
		}
	});

	function save() {
		onSave(component.id, local);
	}

	$effect(() => {
		if (component.type !== 'ECS') return;
		const fam = String(local.os_family ?? '');
		if (!isKnownOsFamily(fam)) return;
		const vkeys = listVersionKeys(fam);
		if (!vkeys.includes(String(local.os_version))) {
			const v0 = vkeys[0];
			if (v0) {
				local.os_version = v0;
				local.image_id = defaultImageIdFor(fam, v0);
			}
			return;
		}
		const imgs = listImages(fam, String(local.os_version));
		const cur = String(local.image_id ?? '').trim();
		if (!cur && imgs[0]) {
			local.image_id = imgs[0].image_id;
			return;
		}
		const cat = findCatalogOsByImageId(cur);
		if (cat && (cat.os_family !== fam || cat.os_version !== String(local.os_version))) {
			if (imgs[0]) local.image_id = imgs[0].image_id;
		}
	});

	const vpcOptions = $derived(stack.components.filter((c) => c.type === 'VPC'));
	const vswitchOptions = $derived(stack.components.filter((c) => c.type === 'VSwitch'));
	const sgOptions = $derived(stack.components.filter((c) => c.type === 'SecurityGroup'));
	const deploymentSetOptions = $derived(stack.components.filter((c) => c.type === 'ServerGuard'));

	$effect(() => {
		if (component.type !== 'ECS') return;
		if (!local.vpc_logical_name && vpcOptions.length > 0) local.vpc_logical_name = vpcOptions[0].logicalName;
		if (!local.vswitch_logical_name && vswitchOptions.length > 0) local.vswitch_logical_name = vswitchOptions[0].logicalName;
		if (!local.security_group_logical_name && sgOptions.length > 0) local.security_group_logical_name = sgOptions[0].logicalName;
		if (!Array.isArray(local.data_disks)) local.data_disks = [];
		if (local.login_method !== 'Password' && local.login_method !== 'KeyPair') local.login_method = 'Password';
	});

	function addDataDisk() {
		const disks = Array.isArray(local.data_disks) ? [...local.data_disks] : [];
		if (disks.length >= 16) return;
		disks.push({ category: 'cloud_sperf', size: 100, iops: undefined });
		local.data_disks = disks;
	}

	function removeDataDisk(index: number) {
		const disks = Array.isArray(local.data_disks) ? [...local.data_disks] : [];
		disks.splice(index, 1);
		local.data_disks = disks;
	}
</script>

<div class="flex flex-col h-full">
	<!-- Header -->
	<div class="flex items-center justify-between px-5 py-4 border-b border-gray-100">
		<div>
			<h3 class="text-sm font-semibold text-gray-900">{component.displayName}</h3>
			<p class="text-xs text-gray-400">{component.logicalName}</p>
		</div>
		<button onclick={onClose} class="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100">
			<X size={15} />
		</button>
	</div>

	<!-- Form body -->
	<div class="flex-1 overflow-y-auto px-5 py-4 space-y-4">

		<!-- ── VPC ─────────────────────────────────────────────────────────── -->
		{#if component.type === 'VPC'}
			<div class="rounded-lg bg-indigo-50 border border-indigo-200 px-3 py-2 text-xs text-indigo-700">
				Region: <span class="font-mono">{FIXED_REGION_ID}</span> ({FIXED_REGION_COUNTRY}) - read-only
			</div>
			<label class="block">
				<span class="form-label">VPC Name <span class="text-brand">*</span></span>
				<input bind:value={local.vpc_name} type="text" placeholder="e.g. ha-vpc" class="form-input" />
			</label>
			<label class="block">
				<span class="form-label">IPv4 CIDR Block <span class="text-brand">*</span></span>
				<input bind:value={local.cidr_block} type="text" placeholder="e.g. 10.0.0.0/16" class="form-input" />
			</label>
			<p class="text-xs text-amber-600">Make sure CIDR does not conflict with existing VPC ranges.</p>

		<!-- ── VSwitch ──────────────────────────────────────────────────────── -->
		{:else if component.type === 'VSwitch'}
			<label class="block">
				<span class="form-label">VSwitch Name <span class="text-brand">*</span></span>
				<input bind:value={local.vswitch_name} type="text" placeholder="e.g. web-vswitch" class="form-input" />
			</label>
			<label class="block">
				<span class="form-label">CIDR Block <span class="text-brand">*</span></span>
				<input bind:value={local.cidr_block} type="text" placeholder="e.g. 10.0.1.0/24" class="form-input" />
				<p class="mt-1 text-xs text-gray-400">Must be a subnet of the VPC CIDR block.</p>
			</label>
			<label class="block">
				<span class="form-label">Zone ID <span class="text-brand">*</span></span>
				<input bind:value={local.zone_id} type="text" placeholder="e.g. dz-algiers-djezzy-mdc001-a" class="form-input" />
			</label>

		<!-- ── Security Group ───────────────────────────────────────────────── -->
		{:else if component.type === 'SecurityGroup'}
			<label class="block">
				<span class="form-label">Security Group Name <span class="text-brand">*</span></span>
				<input bind:value={local.sg_name} type="text" placeholder="e.g. web-sg" class="form-input" />
			</label>
			<label class="block">
				<span class="form-label">Description</span>
				<textarea bind:value={local.description} rows={3} placeholder="Security group description…" class="form-input resize-none"></textarea>
			</label>

		<!-- ── ECS ──────────────────────────────────────────────────────────── -->
		{:else if component.type === 'ECS'}
			<div class="rounded-lg bg-indigo-50 border border-indigo-200 px-3 py-2 text-xs text-indigo-700">
				Region: <span class="font-mono">{FIXED_REGION_ID}</span> ({FIXED_REGION_COUNTRY}) - read-only
			</div>
			{#if vpcOptions.length === 0}
				<div class="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
					You must create a VPC before creating an ECS.
				</div>
			{/if}
			<label class="block">
				<span class="form-label">Instance Name <span class="text-brand">*</span></span>
				<input bind:value={local.instance_name} type="text" placeholder="e.g. web-server-01" class="form-input" />
			</label>
			<label class="block">
				<span class="form-label">Host Name</span>
				<input bind:value={local.host_name} type="text" placeholder="e.g. web-server-01" class="form-input" />
			</label>
			<label class="block">
				<span class="form-label">Billing Method</span>
				<select bind:value={local.billing_method} class="form-input">
					<option value="PostPaid">Pay As You Go (PostPaid)</option>
					<option value="PrePaid">Subscription (PrePaid)</option>
				</select>
			</label>
			{#if local.billing_method === 'PrePaid'}
				<div class="grid grid-cols-2 gap-2">
					<label class="block">
						<span class="form-label">Period</span>
						<input bind:value={local.period} type="number" min="1" max="12" class="form-input" />
					</label>
					<label class="flex items-center gap-2 pt-7">
						<input type="checkbox" bind:checked={local.auto_renew as boolean} class="w-4 h-4 rounded border-gray-300 text-brand" />
						<span class="text-sm text-gray-700">Auto renew</span>
					</label>
				</div>
			{/if}
			<label class="block">
				<span class="form-label">Instance Type <span class="text-brand">*</span></span>
				<select bind:value={local.instance_type} class="form-input">
					{#each INSTANCE_TYPES as t}
						<option value={t.value}>
							{t.rosType} — {t.vcpu} vCPU / {t.memory} GB
							{#if t.priceDaMonth != null}
								(~{t.priceDaMonth.toLocaleString('fr-DZ')} DA/mois)
							{/if}
						</option>
					{/each}
				</select>
			</label>
			<label class="block">
				<span class="form-label">OS family</span>
				<select
					class="form-input"
					value={local.os_family}
					onchange={(e) => {
						const fam = (e.target as HTMLSelectElement).value;
						local.os_family = fam;
						const vkeys = listVersionKeys(fam);
						local.os_version = vkeys[0] ?? '';
						local.image_id = defaultImageIdFor(fam, String(local.os_version));
					}}
				>
					{#each OS_FAMILY_KEYS as fam}
						<option value={fam}>{familyLabel(fam)}</option>
					{/each}
				</select>
			</label>
			<label class="block">
				<span class="form-label">OS version</span>
				<select
					class="form-input"
					value={local.os_version}
					onchange={(e) => {
						const vk = (e.target as HTMLSelectElement).value;
						local.os_version = vk;
						local.image_id = defaultImageIdFor(String(local.os_family), vk);
					}}
				>
					{#each listVersionKeys(String(local.os_family ?? '')) as vk}
						<option value={vk}>{vk}</option>
					{/each}
				</select>
			</label>
			{#if listImages(String(local.os_family ?? ''), String(local.os_version ?? '')).length > 1}
				<label class="block">
					<span class="form-label">Catalog image</span>
					<select
						class="form-input"
						value={local.image_id}
						onchange={(e) => {
							local.image_id = (e.target as HTMLSelectElement).value;
						}}
					>
						{#each listImages(String(local.os_family ?? ''), String(local.os_version ?? '')) as img}
							<option value={img.image_id}>{img.name}</option>
						{/each}
					</select>
				</label>
			{/if}
			<label class="block">
				<span class="form-label">Image ID <span class="text-brand">*</span></span>
				<input bind:value={local.image_id} type="text" placeholder="e.g. centos_7_9_x86_64_20G_alibase_20240802.vhd" class="form-input" />
			</label>
			<label class="block">
				<span class="form-label">System Disk Category</span>
				<select bind:value={local.system_disk_category} class="form-input">
					{#each DISK_CATEGORIES as d}
						<option value={d.value}>{d.label}</option>
					{/each}
				</select>
			</label>
			<label class="block">
				<span class="form-label">System Disk Size (GB) <span class="text-brand">*</span></span>
				<input bind:value={local.system_disk_size} type="number" min="40" step="10" class="form-input" />
			</label>
			<div class="rounded-lg border border-gray-200 p-3 space-y-2">
				<div class="flex items-center justify-between">
					<p class="text-xs font-semibold text-gray-600">Data Disks (0-16)</p>
					<button type="button" class="text-xs text-indigo-600 disabled:text-gray-300" onclick={addDataDisk} disabled={(Array.isArray(local.data_disks) ? local.data_disks.length : 0) >= 16}>Add disk</button>
				</div>
				{#if Array.isArray(local.data_disks) && local.data_disks.length > 0}
					{#each local.data_disks as disk, index}
						<div class="grid grid-cols-[1fr_70px_70px_40px] gap-1 items-end">
							<select bind:value={disk.category} class="form-input">
								{#each DISK_CATEGORIES as d}
									<option value={d.value}>{d.label}</option>
								{/each}
							</select>
							<input bind:value={disk.size} min="20" type="number" class="form-input" placeholder="Size" />
							<input bind:value={disk.iops} min="0" type="number" class="form-input" placeholder="IOPS" />
							<button type="button" class="text-xs text-red-600" onclick={() => removeDataDisk(index)}>x</button>
						</div>
					{/each}
				{:else}
					<p class="text-xs text-amber-600">Warning: no data disk selected.</p>
				{/if}
			</div>
			<label class="block">
				<span class="form-label">VPC <span class="text-brand">*</span></span>
				<select bind:value={local.vpc_logical_name} class="form-input" disabled={vpcOptions.length === 0}>
					<option value="">Select VPC</option>
					{#each vpcOptions as vpc}
						<option value={vpc.logicalName}>{vpc.displayName} ({vpc.logicalName})</option>
					{/each}
				</select>
			</label>
			<label class="block">
				<span class="form-label">VSwitch <span class="text-brand">*</span></span>
				<select bind:value={local.vswitch_logical_name} class="form-input" disabled={vswitchOptions.length === 0}>
					<option value="">Select VSwitch</option>
					{#each vswitchOptions as vs}
						<option value={vs.logicalName}>{vs.displayName} ({vs.logicalName})</option>
					{/each}
				</select>
			</label>
			<label class="block">
				<span class="form-label">Security Group <span class="text-brand">*</span></span>
				<select bind:value={local.security_group_logical_name} class="form-input" disabled={sgOptions.length === 0}>
					<option value="">Select Security Group</option>
					{#each sgOptions as sg}
						<option value={sg.logicalName}>{sg.displayName} ({sg.logicalName})</option>
					{/each}
				</select>
			</label>
			<label class="flex items-center gap-2 cursor-pointer">
				<input type="checkbox" bind:checked={local.allocate_public_ip as boolean} class="w-4 h-4 rounded border-gray-300 text-brand" />
				<span class="text-sm text-gray-700">Allocate Public IP</span>
			</label>
			{#if !(local.allocate_public_ip as boolean)}
				<p class="text-xs text-amber-600">Warning: no public IP selected.</p>
			{/if}
			<label class="block">
				<span class="form-label">Login Method</span>
				<select bind:value={local.login_method} class="form-input">
					<option value="Password">Password</option>
					<option value="KeyPair">KeyPair</option>
				</select>
			</label>
			{#if local.login_method === 'Password'}
				<label class="block">
					<span class="form-label">Password</span>
					<input bind:value={local.password} type="password" minlength="8" class="form-input" />
					<p class="mt-1 text-xs text-gray-500">Minimum 8 chars with uppercase, lowercase and number.</p>
				</label>
			{:else}
				<label class="block">
					<span class="form-label">KeyPair</span>
					<select bind:value={local.key_pair_name} class="form-input">
						<option value="">Select key pair</option>
						<option value="default-keypair">default-keypair</option>
					</select>
				</label>
			{/if}
			<label class="block">
				<span class="form-label">Deployment Set</span>
				<select bind:value={local.deployment_set_id} class="form-input">
					<option value="">None</option>
					{#each deploymentSetOptions as d}
						<option value={d.logicalName}>{d.displayName}</option>
					{/each}
				</select>
			</label>
			<label class="flex items-center gap-2 cursor-pointer">
				<input type="checkbox" bind:checked={local.security_hardening as boolean} class="w-4 h-4 rounded border-gray-300 text-brand" />
				<span class="text-sm text-gray-700">Security Hardening (Server Guard)</span>
			</label>

		<!-- ── SLB ──────────────────────────────────────────────────────────── -->
		{:else if component.type === 'SLB'}
			<div class="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5 text-xs text-amber-700 mb-2">
				⚠ SLB ROS type is pending verification for Djezzy Cloud. The generated resource will include a TODO marker.
			</div>
			<label class="block">
				<span class="form-label">SLB Name</span>
				<input bind:value={local.slb_name} type="text" placeholder="e.g. web-slb" class="form-input" />
			</label>
			<label class="block">
				<span class="form-label">Address Type</span>
				<select bind:value={local.address_type} class="form-input">
					<option value="internet">Internet (public)</option>
					<option value="intranet">Intranet (private)</option>
				</select>
			</label>
			<label class="block">
				<span class="form-label">Spec</span>
				<select bind:value={local.slb_spec} class="form-input">
					<option value="slb.s1.small">slb.s1.small (Small)</option>
					<option value="slb.s2.small">slb.s2.small (Medium)</option>
					<option value="slb.s3.small">slb.s3.small (Large)</option>
				</select>
			</label>

		<!-- ── EIP ──────────────────────────────────────────────────────────── -->
		{:else if component.type === 'EIP'}
			<div class="rounded-lg bg-blue-50 border border-blue-200 px-3 py-2.5 text-xs text-blue-700 mb-3 leading-relaxed">
				<p class="font-semibold mb-0.5">Public IP assigned automatically</p>
				<p>ROS allocates a new public IP on creation (<code class="bg-blue-100 px-1 rounded">ALIYUN::VPC::EIP</code>). No IP address input is required or accepted. The allocated address is returned in Outputs as <code class="bg-blue-100 px-1 rounded">EipAddress</code>.</p>
			</div>
			<label class="block">
				<span class="form-label">EIP Name</span>
				<input bind:value={local.eip_name} type="text" placeholder="e.g. nat-eip" class="form-input" />
			</label>
			<label class="block">
				<span class="form-label">Bandwidth (Mbps)</span>
				<input bind:value={local.bandwidth} type="number" min="1" max="1000" class="form-input" />
				<p class="mt-1 text-xs text-gray-400">Default: 5 Mbps. Applies to PayByBandwidth billing.</p>
			</label>
			<label class="block">
				<span class="form-label">Charge Type</span>
				<select bind:value={local.internet_charge_type} class="form-input">
					<option value="PayByBandwidth">Pay By Bandwidth (fixed bandwidth cap)</option>
					<option value="PayByTraffic">Pay By Traffic (metered per GB)</option>
				</select>
			</label>

		<!-- ── NAT Gateway ──────────────────────────────────────────────────── -->
		{:else if component.type === 'NATGateway'}
			<div class="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5 text-xs text-amber-700 mb-2">
				⚠ NAT Gateway ROS type (ALIYUN::VPC::NatGateway) is pending verification for Djezzy Cloud.
			</div>
			<label class="block">
				<span class="form-label">NAT Gateway Name</span>
				<input bind:value={local.nat_gateway_name} type="text" placeholder="e.g. nat-gateway" class="form-input" />
			</label>
			<label class="block">
				<span class="form-label">Spec</span>
				<select bind:value={local.spec} class="form-input">
					<option value="Small">Small</option>
					<option value="Middle">Middle</option>
					<option value="Large">Large</option>
				</select>
			</label>

		<!-- ── NAS ──────────────────────────────────────────────────────────── -->
		{:else if component.type === 'NAS'}
			<div class="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5 text-xs text-amber-700 mb-2">
				⚠ NAS ROS type (ALIYUN::NAS::FileSystem) is pending verification for Djezzy Cloud.
			</div>
			<label class="block">
				<span class="form-label">File System Name</span>
				<input bind:value={local.file_system_name} type="text" placeholder="e.g. pfe-nas" class="form-input" />
			</label>
			<label class="block">
				<span class="form-label">Storage Type</span>
				<select bind:value={local.storage_type} class="form-input">
					<option value="Performance">Performance (SSD)</option>
					<option value="Capacity">Capacity (HDD)</option>
				</select>
			</label>
			<label class="block">
				<span class="form-label">Protocol Type</span>
				<select bind:value={local.protocol_type} class="form-input">
					<option value="NFS">NFS</option>
					<option value="SMB">SMB</option>
				</select>
			</label>

		<!-- ── RDS ──────────────────────────────────────────────────────────── -->
		{:else if component.type === 'RDS'}
			<div class="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5 text-xs text-amber-700 mb-2">
				⚠ RDS ROS type (ALIYUN::RDS::DBInstance) is pending verification for Djezzy Cloud.
			</div>
			<label class="block">
				<span class="form-label">DB Instance Name</span>
				<input bind:value={local.db_instance_name} type="text" placeholder="e.g. pfe-rds" class="form-input" />
			</label>
			<label class="block">
				<span class="form-label">Engine</span>
				<select bind:value={local.engine} class="form-input">
					<option value="MySQL">MySQL</option>
					<option value="PostgreSQL">PostgreSQL</option>
					<option value="SQLServer">SQL Server</option>
				</select>
			</label>
			<label class="block">
				<span class="form-label">Engine Version</span>
				<input bind:value={local.engine_version} type="text" placeholder="e.g. 8.0" class="form-input" />
			</label>
			<label class="block">
				<span class="form-label">Instance Class</span>
				<input bind:value={local.db_instance_class} type="text" placeholder="e.g. rds.mysql.s2.large" class="form-input" />
			</label>

		<!-- ── Fallback for unimplemented types ─────────────────────────────── -->
		{:else}
			<div class="rounded-lg bg-gray-50 border border-gray-200 px-4 py-6 text-center text-sm text-gray-500">
				<p class="font-medium mb-1">Configuration form not yet available</p>
				<p class="text-xs text-gray-400">This service type is pending implementation.</p>
			</div>
		{/if}
	</div>

	<!-- Footer -->
	<div class="px-5 py-4 border-t border-gray-100 flex justify-end gap-2">
		<button onclick={onClose} class="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-800 rounded-lg hover:bg-gray-100 transition-colors">
			Cancel
		</button>
		<button
			onclick={save}
			class="flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
		>
			<Save size={13} />
			Save
		</button>
	</div>
</div>

<style>
	:global(.form-label) {
		display: block;
		font-size: 0.8125rem;
		font-weight: 500;
		color: #374151;
		margin-bottom: 0.375rem;
	}
	:global(.form-input) {
		width: 100%;
		padding: 0.5rem 0.75rem;
		border: 1px solid #e5e7eb;
		border-radius: 0.5rem;
		font-size: 0.875rem;
		background: white;
		outline: none;
		transition: border-color 0.15s;
	}
	:global(.form-input:focus) {
		border-color: #6366f1;
		box-shadow: 0 0 0 3px rgba(99,102,241,0.15);
	}
</style>
