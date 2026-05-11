/** ROS / console region ID for Djezzy Cloud APSARA Stack deployments. */
export const FIXED_REGION_ID = 'dz-algiers-djezzy-d01';
export const FIXED_REGION_COUNTRY = 'Algeria';
/** Hardcoded availability zone for embedded VPC/VSwitch/ECS in InfraCode ECS templates. */
export const FIXED_ZONE_ID = 'dz-algiers-djezzy-mdc001-a';

export const FIXED_REGION_LABEL = `${FIXED_REGION_ID} (${FIXED_REGION_COUNTRY})`;

/** Older persisted templates may still reference this slug. */
export const LEGACY_FIXED_REGION_ID = 'dz-algiers-djezzy';

export function matchesDjezzyCloudRegion(region: string | undefined | null): boolean {
	const r = (region ?? '').trim();
	return r === FIXED_REGION_ID || r === LEGACY_FIXED_REGION_ID;
}
