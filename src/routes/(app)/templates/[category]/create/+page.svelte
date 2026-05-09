<script lang="ts">
	import { enhance } from '$app/forms';
	import { LayoutGrid, ArrowLeft } from 'lucide-svelte';
	import PageTitle from '$lib/components/layout/PageTitle.svelte';
	import TemplateForm from '$lib/components/templates/TemplateForm.svelte';
	import EcsForm from '$lib/components/templates/EcsForm.svelte';
	import VpcForm from '$lib/components/templates/VpcForm.svelte';
	import EipForm from '$lib/components/templates/EipForm.svelte';
	import SecurityGroupForm from '$lib/components/templates/SecurityGroupForm.svelte';
	import VSwitchForm from '$lib/components/templates/VSwitchForm.svelte';
	import MissingDependenciesAlert from '$lib/components/templates/MissingDependenciesAlert.svelte';
	import TemplatePreview from '$lib/components/templates/TemplatePreview.svelte';
	import Button from '$lib/components/ui/Button.svelte';
	import { generateTemplatePreview } from '$lib/utils/helpers';
	import { generateEcsJson, defaultEcsForm } from '$lib/utils/ecs-template.js';
	import { generateVpcJson, defaultVpcForm } from '$lib/utils/vpc-template.js';
	import { generateEipJson, defaultEipForm } from '$lib/utils/eip-template.js';
	import { generateSecurityGroupJson, defaultSecurityGroupForm } from '$lib/utils/security-group-template.js';
	import { generateVSwitchJson, defaultVSwitchForm } from '$lib/utils/vswitch-template.js';
	import type { TemplateField } from '$lib/types';

	let { data, form } = $props();

	// $derived so these update reactively when SvelteKit reuses the component
	// across same-route navigations (e.g. compute/create → network/create)
	let isEcs = $derived(data.formType === 'ecs');
	let isVpc = $derived(data.formType === 'vpc');
	let isVSwitch = $derived(data.formType === 'vswitch');
	let isEip = $derived(data.formType === 'eip');
	let isSg  = $derived(data.formType === 'sg');

	let dep = $derived(data.dependencyCheck);
	let ecsFormErrors = $state(false);
	let submitDisabled = $derived(dep.hardBlock || (isEcs && ecsFormErrors));

	// ── Generic form state (non-ECS / non-VPC templates) ─────────────────────
	function initFieldValues(fields: TemplateField[]): Record<string, string> {
		return Object.fromEntries(
			fields.map((f) => [
				f.name,
				f.default !== undefined
					? String(f.default)
					: f.type === 'select' && f.options?.length
						? f.options[0]
						: ''
			])
		);
	}

	let fieldValues  = $state<Record<string, string>>(initFieldValues(data.fields));
	let templateName = $state(data.templateName);
	let description  = $state('');
	let loading      = $state(false);

	// Reset generic form state when navigating between template categories
	$effect(() => {
		fieldValues  = initFieldValues(data.fields);
		templateName = data.templateName;
		description  = '';
		loading      = false;
	});

	let previewJson = $derived(
		generateTemplatePreview(data.category.slug, templateName, fieldValues)
	);

	// ── Dedicated form state — initialized so preview is populated immediately ─
	let ecsYaml = $state(generateEcsJson(defaultEcsForm()));
	let vpcYaml = $state(generateVpcJson(defaultVpcForm()));
	let eipYaml = $state(generateEipJson(defaultEipForm()));
	let sgYaml = $state(generateSecurityGroupJson(defaultSecurityGroupForm()));
	let vswYaml = $state(generateVSwitchJson(defaultVSwitchForm()));
</script>

<svelte:head><title>Create Template › {data.category.name} — InfraCode</title></svelte:head>

<div class="p-8 max-w-350">
	<PageTitle
		crumbs={[
			{ label: 'Template', icon: LayoutGrid, href: '/templates' },
			{ label: data.category.name, href: `/templates/${data.category.slug}` },
			{ label: data.templateName }
		]}
	/>

	<h1 class="text-xl font-semibold text-gray-900 mb-6">{data.templateName}</h1>

	<!-- Context banner: shown when navigating here from another form's dependency flow -->
	{#if data.from}
		<div class="mb-5 flex items-center justify-between rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3">
			<div class="flex items-center gap-2 text-sm text-indigo-800">
				<ArrowLeft size={14} class="shrink-0 text-indigo-500" />
				<span>
					Creating dependency for <strong>{data.from === 'ecs' ? 'ECS Instance' : data.from}</strong>.
					After saving, you will be returned to your draft automatically.
				</span>
			</div>
			{#if data.returnTo}
				<a href={data.returnTo} class="ml-4 shrink-0 text-xs font-medium text-indigo-600 hover:text-indigo-800">
					Cancel &amp; go back
				</a>
			{/if}
		</div>
	{/if}

	<!-- Dependency warning / block -->
	{#if dep.missingDependencies.length > 0}
		<MissingDependenciesAlert
			missingDependencies={dep.missingDependencies}
			existingDependencies={dep.existingDependencies}
			from="ecs"
			returnTo={`/templates/${data.category.slug}/create?template=${encodeURIComponent(data.templateName)}`}
		/>
	{/if}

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
			<!-- ECS two-column layout -->
			<div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
				<div>
					<EcsForm bind:yaml={ecsYaml} bind:hasErrors={ecsFormErrors} {form} vpcTemplates={data.vpcTemplates ?? []} sgTemplates={data.sgTemplates ?? []} vSwitchTemplates={data.vSwitchTemplates ?? []} />
				</div>
				<div class="bg-white rounded-xl border border-gray-100 p-6 shadow-sm sticky top-6">
					<TemplatePreview json={ecsYaml} />
				</div>
			</div>
		{:else if isVpc}
			<!-- VPC two-column layout -->
			<div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
				<div>
					<VpcForm bind:yaml={vpcYaml} {form} />
				</div>
				<div class="bg-white rounded-xl border border-gray-100 p-6 shadow-sm sticky top-6">
					<TemplatePreview json={vpcYaml} />
				</div>
			</div>
		{:else if isEip}
			<!-- EIP two-column layout -->
			<div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
				<div>
					<EipForm bind:yaml={eipYaml} {form} />
				</div>
				<div class="bg-white rounded-xl border border-gray-100 p-6 shadow-sm sticky top-6">
					<TemplatePreview json={eipYaml} />
				</div>
			</div>
		{:else if isVSwitch}
			<div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
				<div>
					<VSwitchForm
						bind:yaml={vswYaml}
						{form}
						vpcTemplates={data.vpcTemplates ?? []}
						selfReturnTo={`/templates/${data.category.slug}/create?template=${encodeURIComponent(data.templateName)}`}
					/>
				</div>
				<div class="bg-white rounded-xl border border-gray-100 p-6 shadow-sm sticky top-6">
					<TemplatePreview json={vswYaml} />
				</div>
			</div>
		{:else if isSg}
			<div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
				<div>
					<SecurityGroupForm
						bind:yaml={sgYaml}
						{form}
						vpcTemplates={data.vpcTemplates ?? []}
						selfReturnTo={`/templates/${data.category.slug}/create?template=${encodeURIComponent(data.templateName)}`}
					/>
				</div>
				<div class="bg-white rounded-xl border border-gray-100 p-6 shadow-sm sticky top-6">
					<TemplatePreview json={sgYaml} />
				</div>
			</div>
		{:else}
			<!-- Generic two-column layout -->
			<div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
				<div class="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
					<TemplateForm
						{form}
						fields={data.fields}
						bind:templateName
						bind:description
						bind:fieldValues
						categoryName={data.category.name}
					/>
				</div>
				<div class="bg-white rounded-xl border border-gray-100 p-6 shadow-sm sticky top-6">
					<TemplatePreview json={previewJson} />
				</div>
			</div>
		{/if}

		<div class="flex justify-end gap-3 mt-6">
			<Button variant="secondary" href={`/templates/${data.category.slug}`}>Cancel</Button>
			<Button
				variant="primary"
				type="submit"
				{loading}
				disabled={submitDisabled || loading}
			>
				{loading ? 'Saving…' : 'Save Template'}
			</Button>
		</div>
	</form>
</div>
