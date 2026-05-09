<script lang="ts">
	import type { TemplateField } from '$lib/types';
	import TextField from '$lib/components/ui/TextField.svelte';
	import SelectField from '$lib/components/ui/SelectField.svelte';
	import TextareaField from '$lib/components/ui/TextareaField.svelte';

	let {
		fields = [],
		templateName = $bindable(''),
		description = $bindable(''),
		fieldValues = $bindable<Record<string, string>>({}),
		categoryName = '',
		form
	}: {
		fields?: TemplateField[];
		templateName?: string;
		description?: string;
		fieldValues?: Record<string, string>;
		categoryName?: string;
		form?: any;
	} = $props();
</script>

<div class="space-y-4">
	<h2 class="text-sm font-semibold text-gray-700">General Information</h2>

	<TextField
		name="name"
		label="Template Name"
		placeholder="e.g. My ECS Instance"
		bind:value={templateName}
		error={form?.errors?.name}
		required
	/>

	<TextareaField
		name="description"
		label="Description"
		placeholder="Describe what this template does…"
		rows={2}
		bind:value={description}
	/>

	{#if fields.length > 0}
		<hr class="border-gray-100 my-2" />
		<h2 class="text-sm font-semibold text-gray-700">{categoryName} Configuration</h2>

		{#each fields as field}
			{#if field.type === 'select'}
				<SelectField
					name={field.name}
					label={field.label}
					options={field.options ?? []}
					hint={field.hint}
					bind:value={fieldValues[field.name]}
				/>
			{:else if field.type === 'textarea'}
				<TextareaField
					name={field.name}
					label={field.label}
					placeholder={field.placeholder}
					hint={field.hint}
					bind:value={fieldValues[field.name]}
				/>
			{:else}
				<TextField
					name={field.name}
					label={field.label}
					type={field.type === 'number' ? 'number' : 'text'}
					placeholder={field.placeholder ?? ''}
					hint={field.hint}
					bind:value={fieldValues[field.name]}
				/>
			{/if}
		{/each}
	{/if}

	<hr class="border-gray-100 my-2" />
	<label class="flex items-center gap-2.5 cursor-pointer select-none">
		<input
			type="checkbox"
			name="is_public"
			class="w-4 h-4 rounded border-gray-300 text-brand focus:ring-brand/30"
		/>
		<span class="text-sm text-gray-700">Make this template public</span>
	</label>
</div>
