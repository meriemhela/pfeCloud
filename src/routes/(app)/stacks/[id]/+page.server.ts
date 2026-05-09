import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getPresetById } from '$lib/config/architecturePresets.js';

export const load: PageServerLoad = async ({ params }) => {
	const preset = getPresetById(params.id);
	if (!preset) error(404, `Stack preset "${params.id}" not found.`);
	return { preset };
};
