export interface CreateTemplateInput {
	name: string;
	description?: string;
	category_id: string;
	template_format?: string;
	content_json: string;
	is_public?: boolean;
}

export interface ValidationResult {
	valid: boolean;
	errors: Record<string, string>;
}

export function validateCreateTemplate(data: CreateTemplateInput): ValidationResult {
	const errors: Record<string, string> = {};

	if (!data.name?.trim() || data.name.trim().length < 2) {
		errors.name = 'Template name must be at least 2 characters.';
	}

	if (data.name?.trim().length > 150) {
		errors.name = 'Template name must not exceed 150 characters.';
	}

	if (!data.category_id?.trim()) {
		errors.category_id = 'Category is required.';
	}

	if (data.content_json) {
		try {
			JSON.parse(data.content_json);
		} catch {
			errors.content_json = 'Template content must be valid JSON.';
		}
	}

	return { valid: Object.keys(errors).length === 0, errors };
}
