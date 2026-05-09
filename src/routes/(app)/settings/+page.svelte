<script lang="ts">
	import { enhance } from '$app/forms';
	import { Settings } from 'lucide-svelte';
	import PageTitle from '$lib/components/layout/PageTitle.svelte';
	import TextField from '$lib/components/ui/TextField.svelte';
	import PasswordField from '$lib/components/ui/PasswordField.svelte';
	import Button from '$lib/components/ui/Button.svelte';
	import StatusBadge from '$lib/components/ui/StatusBadge.svelte';

	let { data, form } = $props();

	let profileLoading = $state(false);
	let pwLoading = $state(false);
</script>

<svelte:head><title>Settings — InfraCode</title></svelte:head>

<div class="p-8 max-w-2xl">
	<PageTitle crumbs={[{ label: 'Settings', icon: Settings }]} />
	<h1 class="text-xl font-semibold text-gray-900 mb-8">Account Settings</h1>

	<!-- Profile -->
	<section class="bg-white rounded-xl border border-gray-100 shadow-sm p-6 mb-6">
		<h2 class="text-base font-semibold text-gray-800 mb-1">Profile</h2>
		<p class="text-sm text-gray-500 mb-5">Update your display name</p>

		{#if form?.profileSuccess}
			<div class="mb-4 rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">
				Profile updated successfully.
			</div>
		{/if}

		<form
			method="POST"
			action="?/updateProfile"
			use:enhance={() => {
				profileLoading = true;
				return async ({ update }) => { profileLoading = false; update(); };
			}}
			class="space-y-4"
		>
			<TextField
				name="full_name"
				label="Full name"
				value={data.user?.full_name ?? ''}
				error={form?.profileErrors?.full_name}
				required
			/>
			<div class="flex items-center gap-3">
				<div>
					<p class="text-xs text-gray-500">Email</p>
					<p class="text-sm font-medium text-gray-700 mt-0.5">{data.user?.email}</p>
				</div>
				<StatusBadge label={data.user?.role ?? 'user'} color="blue" />
			</div>
			<Button variant="primary" type="submit" loading={profileLoading}>Save changes</Button>
		</form>
	</section>

	<!-- Change Password -->
	<section class="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
		<h2 class="text-base font-semibold text-gray-800 mb-1">Change Password</h2>
		<p class="text-sm text-gray-500 mb-5">Use a strong password of at least 8 characters</p>

		{#if (form as any)?.pwSuccess}
			<div class="mb-4 rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">
				Password changed successfully.
			</div>
		{/if}
		{#if (form as any)?.pwErrors?._form}
			<div class="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
				{(form as any).pwErrors._form}
			</div>
		{/if}

		<form
			method="POST"
			action="?/changePassword"
			use:enhance={() => {
				pwLoading = true;
				return async ({ update }) => { pwLoading = false; update(); };
			}}
			class="space-y-4"
		>
			<PasswordField
				name="current_password"
				label="Current password"
				error={(form as any)?.pwErrors?.current_password}
				required
			/>
			<PasswordField
				name="new_password"
				label="New password"
				hint="Min. 8 chars with uppercase and number"
				error={(form as any)?.pwErrors?.new_password}
				required
			/>
			<PasswordField
				name="confirm_password"
				label="Confirm new password"
				error={(form as any)?.pwErrors?.confirm_password}
				required
			/>
			<Button variant="primary" type="submit" loading={pwLoading}>Update password</Button>
		</form>
	</section>
</div>
