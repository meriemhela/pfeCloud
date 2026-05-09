<script lang="ts">
	import { enhance } from '$app/forms';
	import AuthCard from '$lib/components/auth/AuthCard.svelte';
	import TextField from '$lib/components/ui/TextField.svelte';
	import PasswordField from '$lib/components/ui/PasswordField.svelte';
	import Button from '$lib/components/ui/Button.svelte';

	let { form } = $props();

	let loading = $state(false);
</script>

<svelte:head><title>Login — InfraCode</title></svelte:head>

<AuthCard
	title="Welcome back"
	subtitle="Sign in to your InfraCode account"
	footer="Don't have an account? <a href='/register' class='text-brand font-medium hover:underline'>Create one</a>"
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
		<!-- Global error -->
		{#if (form as any)?.errors?._form}
			<div class="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
				{(form as any).errors._form}
			</div>
		{/if}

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
			placeholder="Your password"
			error={(form as any)?.errors?.password}
			required
			autocomplete="current-password"
		/>

		<div class="flex items-center justify-end">
			<a href="/forgot-password" class="text-xs text-gray-500 hover:text-brand transition-colors">
				Forgot password?
			</a>
		</div>

		<Button type="submit" variant="primary" class="w-full" {loading}>
			{loading ? 'Signing in…' : 'Sign in'}
		</Button>
	</form>
</AuthCard>
