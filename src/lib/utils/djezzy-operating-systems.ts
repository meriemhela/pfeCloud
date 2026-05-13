import catalog from './djezzy-operating-systems.json';

export type DjezzyEcsOsFields = { os_family: string; os_version: string; image_id: string };

export interface DjezzyOsImageEntry {
	name: string;
	image_id: string;
	architecture?: string;
	disk_size?: string;
	platform?: string;
	boot_mode?: string;
	network?: string;
	format?: string;
	kernel?: string;
	security_level?: string;
	certification?: string;
}

export type OsFamilyMap = Record<string, Record<string, DjezzyOsImageEntry[]>>;

const OS_TREE: OsFamilyMap = catalog.operating_systems as OsFamilyMap;

/** Default public image for new ECS stacks (Djezzy catalog). */
export const DJEZZY_DEFAULT_OS_IMAGE_ID = 'centos_7_9_x86_64_20G_alibase_20240802.vhd';

export const DJEZZY_DEFAULT_OS_FAMILY = 'CentOS';
export const DJEZZY_DEFAULT_OS_VERSION_KEY = '7.9';

export const OS_FAMILY_KEYS: string[] = Object.keys(OS_TREE).sort((a, b) =>
	a.replace(/_/g, ' ').localeCompare(b.replace(/_/g, ' '), undefined, { sensitivity: 'base' })
);

export function familyLabel(familyKey: string): string {
	return familyKey.replace(/_/g, ' ');
}

export function isKnownOsFamily(family: string): boolean {
	return Boolean(family && OS_TREE[family]);
}

export function listVersionKeys(family: string): string[] {
	const m = OS_TREE[family];
	if (!m) return [];
	return Object.keys(m).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

export function listImages(family: string, versionKey: string): DjezzyOsImageEntry[] {
	return OS_TREE[family]?.[versionKey] ?? [];
}

export function defaultImageIdFor(family: string, versionKey: string): string {
	return listImages(family, versionKey)[0]?.image_id ?? DJEZZY_DEFAULT_OS_IMAGE_ID;
}

function pickOs(
	family: string,
	versionKey: string,
	preferredImageId?: string
): DjezzyEcsOsFields {
	const imgs = listImages(family, versionKey);
	if (imgs.length === 0) {
		return {
			os_family: DJEZZY_DEFAULT_OS_FAMILY,
			os_version: DJEZZY_DEFAULT_OS_VERSION_KEY,
			image_id: DJEZZY_DEFAULT_OS_IMAGE_ID
		};
	}
	const pid = preferredImageId?.trim();
	if (pid && imgs.some((i) => i.image_id === pid)) {
		return { os_family: family, os_version: versionKey, image_id: pid };
	}
	return { os_family: family, os_version: versionKey, image_id: imgs[0]!.image_id };
}

export function findCatalogOsByImageId(imageId: string | undefined): DjezzyEcsOsFields | null {
	const id = (imageId ?? '').trim();
	if (!id) return null;
	for (const family of Object.keys(OS_TREE)) {
		const verMap = OS_TREE[family]!;
		for (const vk of Object.keys(verMap)) {
			for (const e of verMap[vk]!) {
				if (e.image_id === id) return { os_family: family, os_version: vk, image_id: id };
			}
		}
	}
	return null;
}

/** Old UI: friendly OS version label → catalog branch + preferred image. */
const LEGACY_OS_VERSION_LABEL: Record<string, { family: string; versionKey: string; image_id?: string }> = {
	'CentOS 7.9 64-bit': { family: 'CentOS', versionKey: '7.9', image_id: DJEZZY_DEFAULT_OS_IMAGE_ID },
	'CentOS 8.5 64-bit': { family: 'CentOS_Stream', versionKey: '8' },
	'Ubuntu 20.04 LTS 64-bit': { family: 'Ubuntu', versionKey: '22.04' },
	'Ubuntu 22.04 LTS 64-bit': { family: 'Ubuntu', versionKey: '22.04' },
	'Debian 11 64-bit': { family: 'Debian', versionKey: '11.4' },
	'AliyunLinux 3.2104 LTS 64-bit': { family: 'Alibaba_Cloud_Linux', versionKey: '3.2104' },
	'Windows Server 2019 Datacenter 64-bit': { family: 'Windows_Server', versionKey: '2019' },
	'Windows Server 2022 Datacenter 64-bit': { family: 'Windows_Server', versionKey: '2022', image_id: 'win2022_21H2_x64_dtc_en-us_40G_alibase_20230413.vhd' },
	'Windows Server 2016 Datacenter 64-bit': { family: 'Windows_Server', versionKey: '2016' }
};

/** Old short `image_id` strings from InfraCode → catalog. */
const LEGACY_IMAGE_ID: Record<string, { family: string; versionKey: string; image_id?: string }> = {
	centos_7_9_x64_20G_alibase: { family: 'CentOS', versionKey: '7.9', image_id: DJEZZY_DEFAULT_OS_IMAGE_ID },
	centos_8_5_x64_20G_alibase: { family: 'CentOS_Stream', versionKey: '8' },
	ubuntu_20_04_x64_20G_alibase: { family: 'Ubuntu', versionKey: '22.04' },
	ubuntu_22_04_x64_20G_alibase: { family: 'Ubuntu', versionKey: '22.04' },
	debian_11_x64_20G_alibase: { family: 'Debian', versionKey: '11.4' },
	aliyunlinux_3_x64_20G_alibase: { family: 'Alibaba_Cloud_Linux', versionKey: '3.2104' },
	win2019_datacenter_x64_20G_alibase: { family: 'Windows_Server', versionKey: '2019' },
	win2022_datacenter_x64_20G_alibase: { family: 'Windows_Server', versionKey: '2022', image_id: 'win2022_21H2_x64_dtc_en-us_40G_alibase_20230413.vhd' },
	win2016_datacenter_x64_20G_alibase: { family: 'Windows_Server', versionKey: '2016' }
};

/**
 * Resolves `os_family`, version branch key (`os_version`), and `image_id` from mixed legacy + new payloads.
 * Catalog `image_id` values are passed through unchanged (no synonym rewriting).
 */
export function coerceEcsOsFields(input: Partial<DjezzyEcsOsFields & { os_type?: string }>): DjezzyEcsOsFields {
	const byId = findCatalogOsByImageId(input.image_id);
	if (byId) return byId;

	if (input.os_family && isKnownOsFamily(input.os_family)) {
		const keys = listVersionKeys(input.os_family);
		const vk = keys.includes(input.os_version ?? '') ? input.os_version! : (keys[0] ?? DJEZZY_DEFAULT_OS_VERSION_KEY);
		const imgs = listImages(input.os_family, vk);
		const pid = (input.image_id ?? '').trim();
		if (pid) {
			return { os_family: input.os_family, os_version: vk, image_id: pid };
		}
		return {
			os_family: input.os_family,
			os_version: vk,
			image_id: imgs[0]?.image_id ?? DJEZZY_DEFAULT_OS_IMAGE_ID
		};
	}

	const label = input.os_version?.trim() ?? '';
	if (label && LEGACY_OS_VERSION_LABEL[label]) {
		const m = LEGACY_OS_VERSION_LABEL[label]!;
		return pickOs(m.family, m.versionKey, m.image_id);
	}

	const legacyImg = input.image_id?.trim() ?? '';
	if (legacyImg && LEGACY_IMAGE_ID[legacyImg]) {
		const m = LEGACY_IMAGE_ID[legacyImg]!;
		return pickOs(m.family, m.versionKey, m.image_id);
	}

	if (input.os_type === 'Windows' || /windows server/i.test(label)) {
		const m =
			LEGACY_OS_VERSION_LABEL[label] ??
			(/2022/i.test(label)
				? LEGACY_OS_VERSION_LABEL['Windows Server 2022 Datacenter 64-bit']
				: /2019/i.test(label)
					? LEGACY_OS_VERSION_LABEL['Windows Server 2019 Datacenter 64-bit']
					: /2016/i.test(label)
						? LEGACY_OS_VERSION_LABEL['Windows Server 2016 Datacenter 64-bit']
						: undefined);
		if (m) return pickOs(m.family, m.versionKey, m.image_id);
	}

	return {
		os_family: DJEZZY_DEFAULT_OS_FAMILY,
		os_version: DJEZZY_DEFAULT_OS_VERSION_KEY,
		image_id: DJEZZY_DEFAULT_OS_IMAGE_ID
	};
}

/** Merges coerced OS fields and drops legacy `os_type` from spread objects. */
export function mergeEcsOsIntoState<T extends Record<string, unknown>>(partial: T): T {
	const os = coerceEcsOsFields(partial as Partial<DjezzyEcsOsFields & { os_type?: string }>);
	const { os_type: _drop, ...rest } = partial as T & { os_type?: string };
	void _drop;
	return { ...rest, ...os } as unknown as T;
}
