<script lang="ts">
	import { FolderOpen, Pencil, ArrowLeft, Download } from 'lucide-svelte';
	import PageTitle from '$lib/components/layout/PageTitle.svelte';
	import TemplatePreview from '$lib/components/templates/TemplatePreview.svelte';
	import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
	import Button from '$lib/components/ui/Button.svelte';
	import { formatDate } from '$lib/utils/helpers';

	let { data } = $props();

	const t = data.template;
	const content = t.content_json as Record<string, unknown>;

	// For dedicated templates (ECS, VPC…), expose only the inner ros_template.
	// The wrapper also contains ssh keys / ecs_parameters / vpc_parameters which must not go to ROS.
	const hasDedicatedWrapper = content?.template_type === 'ecs' || content?.template_type === 'vpc';
	const rosContent  = hasDedicatedWrapper ? (content.ros_template as Record<string, unknown>) : content;
	const previewJson = JSON.stringify(rosContent, null, 2);

	function downloadRos() {
		const blob = new Blob([previewJson], { type: 'application/json' });
		const url  = URL.createObjectURL(blob);
		const a    = document.createElement('a');
		a.href     = url;
		a.download = `${t.name.replace(/\s+/g, '-').toLowerCase()}.json`;
		a.click();
		URL.revokeObjectURL(url);
	}
</script>

<svelte:head><title>{t.name} — InfraCode</title></svelte:head>

<div class="p-8 max-w-[1400px]">
	<PageTitle
		crumbs={[
			{ label: 'My Templates', icon: FolderOpen, href: '/my-templates' },
			{ label: t.name }
		]}
	/>

	<div class="flex items-start justify-between mb-6">
		<div>
			<h1 class="text-xl font-semibold text-gray-900">{t.name}</h1>
			{#if t.description}
				<p class="text-sm text-gray-500 mt-1">{t.description}</p>
			{/if}
			<div class="flex items-center gap-3 mt-3">
				<StatusBadge label={t.category_name} color="blue" />
				<StatusBadge label={t.template_format.toUpperCase()} color="gray" />
				{#if t.is_public}
					<StatusBadge label="Public" color="green" />
				{/if}
				<span class="text-xs text-gray-400">Created {formatDate(t.created_at)}</span>
			</div>
		</div>
		<div class="flex gap-2">
			<Button variant="secondary" onclick={downloadRos}>
				<Download size={14} class="mr-1.5" /> Download for ROS
			</Button>
			<Button variant="primary" href="/my-templates/{t.id}/edit">
				<Pencil size={14} class="mr-1.5" /> Edit
			</Button>
		</div>
	</div>

	<div class="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
		<h2 class="text-sm font-semibold text-gray-700 mb-3">Template Preview</h2>
		<TemplatePreview json={previewJson} readonly />
	</div>

	<div class="mt-4">
		<Button variant="secondary" href="/my-templates">
			<ArrowLeft size={14} class="mr-1.5" /> Back
		</Button>
	</div>
</div>
