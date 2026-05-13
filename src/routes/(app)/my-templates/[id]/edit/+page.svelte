<script lang="ts">
	import { enhance } from '$app/forms';
	import { FolderOpen } from 'lucide-svelte';
	import type { TemplateField } from '$lib/types';
	import PageTitle from '$lib/components/layout/PageTitle.svelte';
	import TemplateForm from '$lib/components/templates/TemplateForm.svelte';
	import EcsForm from '$lib/components/templates/EcsForm.svelte';
	import VpcForm from '$lib/components/templates/VpcForm.svelte';
	import TemplatePreview from '$lib/components/templates/TemplatePreview.svelte';
	import Button from '$lib/components/ui/Button.svelte';
	import { generateTemplatePreview } from '$lib/utils/helpers';
	import { generateEcsJson, defaultEcsForm } from '$lib/utils/ecs-template.js';
	import type { EcsFormState } from '$lib/utils/ecs-template.js';
	import { mergeEcsOsIntoState } from '$lib/utils/djezzy-operating-systems.js';
	import { generateVpcJson, defaultVpcForm } from '$lib/utils/vpc-template.js';
	import type { VpcFormState } from '$lib/utils/vpc-template.js';

	let { data, form } = $props();
	const t = data.template;

	const content     = t.content_json as Record<string, unknown>;
	const isEcs       = content?.template_type === 'ecs';
	const isVpc       = content?.template_type === 'vpc';
	const isDedicated = isEcs || isVpc;

	// Initial state for dedicated form components
	const storedEcsParams = isEcs ? ((content?.ecs_parameters ?? {}) as Partial<EcsFormState>) : null;
	const storedVpcParams = isVpc ? ((content?.vpc_parameters ?? {}) as Partial<VpcFormState>) : null;

	// Initial YAML previews (updated live by each form component via bind:yaml)
	let ecsYaml = $state(
		isEcs
			? generateEcsJson(mergeEcsOsIntoState({ ...defaultEcsForm(), ...(storedEcsParams ?? {}) }) as EcsFormState)
			: ''
	);
	let vpcYaml = $state(isVpc  ? generateVpcJson({ ...defaultVpcForm(), ...(storedVpcParams  ?? {}) }) : '');

	// Restore previously saved field values from stored JSON (generic templates only)
	const storedProps =
		(t.content_json?.Resources as any)?.[t.name.replace(/\s+/g, '')]?.Properties ?? {};

	function initFieldValues(fields: TemplateField[]): Record<string, string> {
		return Object.fromEntries(
			fields.map((f) => [
				f.name,
				storedProps[f.name] !== undefined
					? String(storedProps[f.name])
					: f.default !== undefined
						? String(f.default)
						: f.type === 'select' && f.options?.length
							? f.options[0]
							: ''
			])
		);
	}

	let templateName = $state(t.name);
	let description  = $state(t.description ?? '');
	let fieldValues  = $state<Record<string, string>>(initFieldValues(data.fields));
	let loading      = $state(false);

	let previewJson = $derived(
		isEcs ? ecsYaml
		: isVpc ? vpcYaml
		: generateTemplatePreview(t.category_slug, templateName, fieldValues)
	);
</script>

<svelte:head><title>Edit — {t.name} — InfraCode</title></svelte:head>

<div class="p-8 max-w-350">
	<PageTitle
		crumbs={[
			{ label: 'My Templates', icon: FolderOpen, href: '/my-templates' },
			{ label: t.name, href: `/my-templates/${t.id}` },
			{ label: 'Edit' }
		]}
	/>

	<h1 class="text-xl font-semibold text-gray-900 mb-6">Edit Template</h1>

	{#if (form as any)?.errors?.name}
		<div class="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
			{(form as any).errors.name}
		</div>
	{/if}

	<form
		method="POST"
		use:enhance={() => {
			loading = true;
			return async ({ update }) => {
				loading = false;
				update({ reset: false });
			};
		}}
	>
		{#if isEcs}
			<div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
				<div>
					<EcsForm
						bind:yaml={ecsYaml}
						{form}
						vpcTemplates={data.vpcTemplates ?? []}
						sgTemplates={data.sgTemplates ?? []}
						initialState={storedEcsParams}
						initialPublic={t.is_public}
					/>
				</div>
				<div class="bg-white rounded-xl border border-gray-100 p-6 shadow-sm sticky top-6">
					<TemplatePreview json={ecsYaml} />
				</div>
			</div>
		{:else if isVpc}
			<div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
				<div>
					<VpcForm
						bind:yaml={vpcYaml}
						{form}
						initialState={storedVpcParams}
						initialPublic={t.is_public}
					/>
				</div>
				<div class="bg-white rounded-xl border border-gray-100 p-6 shadow-sm sticky top-6">
					<TemplatePreview json={vpcYaml} />
				</div>
			</div>
		{:else}
			<div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
				<div class="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
					<TemplateForm
						{form}
						fields={data.fields}
						bind:templateName
						bind:description
						bind:fieldValues
						categoryName={t.category_name}
					/>
				</div>
				<div class="bg-white rounded-xl border border-gray-100 p-6 shadow-sm sticky top-6">
					<TemplatePreview json={previewJson} />
				</div>
			</div>
		{/if}

		<div class="flex justify-end gap-3 mt-6">
			<Button variant="secondary" href={`/my-templates/${t.id}`}>Cancel</Button>
			<Button variant="primary" type="submit" {loading}>
				{loading ? 'Saving…' : 'Save'}
			</Button>
		</div>
	</form>
</div>
