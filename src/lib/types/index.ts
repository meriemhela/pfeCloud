// ─── Database Entity Types ────────────────────────────────────────────────────

export interface User {
	id: string;
	full_name: string;
	email: string;
	role: 'admin' | 'user';
	status: 'active' | 'inactive' | 'suspended';
	created_at: Date;
	updated_at: Date;
}

export interface UserCredential {
	id: string;
	user_id: string;
	password_hash: string;
	password_updated_at: Date;
	created_at: Date;
	updated_at: Date;
}

export interface UserSession {
	id: string;
	user_id: string;
	session_token: string;
	ip_address: string | null;
	user_agent: string | null;
	expires_at: Date;
	last_seen_at: Date;
	created_at: Date;
}

export interface TemplateCategory {
	id: string;
	name: string;
	slug: string;
	icon_name: string;
	description: string | null;
	sort_order: number;
	created_at: Date;
}

export interface Template {
	id: string;
	user_id: string;
	category_id: string;
	name: string;
	description: string | null;
	template_format: 'json' | 'yaml' | 'ros';
	content_json: Record<string, unknown>;
	preview_text: string | null;
	is_public: boolean;
	version_number: number;
	created_at: Date;
	updated_at: Date;
	deleted_at: Date | null;
}

export interface TemplateVersion {
	id: string;
	template_id: string;
	version_number: number;
	content_json: Record<string, unknown>;
	snapshot_at: Date;
}

export interface Stack {
	id: string;
	user_id: string;
	name: string;
	description: string | null;
	status: 'draft' | 'ready' | 'deployed' | 'failed';
	configuration_json: Record<string, unknown>;
	version_number: number;
	created_at: Date;
	updated_at: Date;
}

export interface StackVersion {
	id: string;
	stack_id: string;
	version_number: number;
	configuration_json: Record<string, unknown>;
	snapshot_at: Date;
}

export type DeploymentStatus =
	| 'pending'
	| 'pre_deploying'
	| 'awaiting_upload'
	| 'post_deploying'
	| 'success'
	| 'failed'
	| 'rolled_back';

export interface Deployment {
	id: string;
	stack_id: string;
	user_id: string;
	status: DeploymentStatus;
	pre_deploy_duration_ms: number | null;
	post_deploy_duration_ms: number | null;
	error_message: string | null;
	created_at: Date;
	updated_at: Date;
}

export type ResourceType = 'ecs' | 'vpc' | 'slb' | 'rds' | 'nat';

export interface DeployedResource {
	id: string;
	deployment_id: string;
	resource_type: ResourceType;
	resource_name: string | null;
	resource_id_cloud: string | null;
	private_ip: string | null;
	public_ip: string | null;
	ssh_port: number | null;
	metadata_json: Record<string, unknown>;
	created_at: Date;
}

// parsed_data_json shape stored in uploaded_files
export interface ParsedFileData {
	nat_public_ip: string;
	ecs_instances: Array<{
		name: string;
		private_ip: string;
		ssh_port: number;
	}>;
}

export interface UploadedFile {
	id: string;
	deployment_id: string;
	user_id: string;
	original_filename: string;
	file_size_bytes: number | null;
	parsed_data_json: ParsedFileData;
	uploaded_at: Date;
}

export type AnsibleStatus = 'pending' | 'running' | 'success' | 'failed';

export interface AnsibleConfiguration {
	id: string;
	deployment_id: string;
	inventory_yaml: string;
	playbook_yaml: string;
	status: AnsibleStatus;
	execution_duration_ms: number | null;
	output_log: string | null;
	created_at: Date;
	updated_at: Date;
}

export type NotificationType = 'info' | 'success' | 'warning' | 'error';

export interface Notification {
	id: string;
	user_id: string;
	title: string;
	message: string;
	type: NotificationType;
	is_read: boolean;
	entity_type: string | null;
	entity_id: string | null;
	created_at: Date;
}

export interface AuditLog {
	id: string;
	user_id: string | null;
	action: string;
	entity_type: string;
	entity_id: string | null;
	ip_address: string | null;
	metadata_json: Record<string, unknown>;
	created_at: Date;
}

// ─── Form / Action Result Types ───────────────────────────────────────────────

export interface ActionResult<T = unknown> {
	success: boolean;
	message?: string;
	data?: T;
	errors?: Record<string, string>;
}

// ─── Template Field Schema (used by dynamic forms) ────────────────────────────

export type FieldType = 'text' | 'number' | 'select' | 'textarea' | 'password';

export interface TemplateField {
	name: string;
	label: string;
	type: FieldType;
	required: boolean;
	placeholder?: string;
	options?: string[];
	default?: string | number;
	hint?: string;
}
