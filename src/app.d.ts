// See https://svelte.dev/docs/kit/types#app.d.ts
import type { User, UserSession } from '$lib/types';

declare global {
	namespace App {
		interface Error {
			message: string;
			code?: string;
		}

		interface Locals {
			user: Pick<User, 'id' | 'full_name' | 'email' | 'role' | 'status'> | null;
			session: Pick<UserSession, 'id' | 'expires_at'> | null;
		}

		interface PageData {
			user?: App.Locals['user'];
		}
	}
}

export {};
