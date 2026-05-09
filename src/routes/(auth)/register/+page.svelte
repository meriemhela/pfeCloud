<script lang="ts">
	import { enhance } from '$app/forms';
	import AuthCard from '$lib/components/auth/AuthCard.svelte';
	import TextField from '$lib/components/ui/TextField.svelte';
	import PasswordField from '$lib/components/ui/PasswordField.svelte';
	import Button from '$lib/components/ui/Button.svelte';

	let { form } = $props();

	let loading = $state(false);
</script>

<svelte:head><title>Create Account — InfraCode</title></svelte:head>

<AuthCard
	title="Create your account"
	subtitle="Start managing your infrastructure templates"
	footer="Already have an account? <a href='/login' class='text-brand font-medium hover:underline'>Sign in</a>"
>
	<form
		method="POST"
		use:enhance={() => {
			loading = true;
			return async ({ update }) => {
				loading = false;
				update();
			};
		}}
		class="space-y-4"
	>
		{#if (form as any)?.errors?._form}
			<div class="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
				{(form as any).errors._form}
			</div>
		{/if}

		<TextField
			name="full_name"
			label="Full name"
			placeholder="John Doe"
			value={(form as any)?.full_name ?? ''}
			error={(form as any)?.errors?.full_name}
			required
			autocomplete="name"
		/>

		<TextField
			name="email"
			label="Email address"
			type="email"
			placeholder="you@example.com"
			value={(form as any)?.email ?? ''}
			error={(form as any)?.errors?.email}
			required
			autocomplete="email"
		/>

		<PasswordField
			name="password"
			label="Password"
			placeholder="Minimum 8 characters"
			error={(form as any)?.errors?.password}
			required
			autocomplete="new-password"
			hint="Must contain uppercase letter and number"
		/>

		<PasswordField
			name="confirm_password"
			label="Confirm password"
			placeholder="Repeat your password"
			error={(form as any)?.errors?.confirm_password}
			required
			autocomplete="new-password"
		/>

		<Button type="submit" variant="primary" class="w-full" {loading}>
			{loading ? 'Creating account…' : 'Create account'}
		</Button>
	</form>
</AuthCard>
