export interface RegisterInput {
	full_name: string;
	email: string;
	password: string;
	confirm_password: string;
}

export interface LoginInput {
	email: string;
	password: string;
}

export interface ValidationResult {
	valid: boolean;
	errors: Record<string, string>;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegister(data: RegisterInput): ValidationResult {
	const errors: Record<string, string> = {};

	if (!data.full_name?.trim() || data.full_name.trim().length < 2) {
		errors.full_name = 'Full name must be at least 2 characters.';
	}

	if (!EMAIL_RE.test(data.email)) {
		errors.email = 'Please enter a valid email address.';
	}

	if (!data.password || data.password.length < 8) {
		errors.password = 'Password must be at least 8 characters.';
	} else if (!/[A-Z]/.test(data.password)) {
		errors.password = 'Password must contain at least one uppercase letter.';
	} else if (!/[0-9]/.test(data.password)) {
		errors.password = 'Password must contain at least one number.';
	}

	if (data.password !== data.confirm_password) {
		errors.confirm_password = 'Passwords do not match.';
	}

	return { valid: Object.keys(errors).length === 0, errors };
}

export function validateLogin(data: LoginInput): ValidationResult {
	const errors: Record<string, string> = {};

	if (!EMAIL_RE.test(data.email)) {
		errors.email = 'Please enter a valid email address.';
	}

	if (!data.password || data.password.length < 1) {
		errors.password = 'Password is required.';
	}

	return { valid: Object.keys(errors).length === 0, errors };
}
