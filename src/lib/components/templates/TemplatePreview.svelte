<script lang="ts">
	import { Copy, Check } from 'lucide-svelte';

	let {
		json = '',
		readonly = false
	}: {
		json?: string;
		readonly?: boolean;
	} = $props();

	let copied = $state(false);

	async function copyToClipboard() {
		try {
			await navigator.clipboard.writeText(json);
			copied = true;
			setTimeout(() => { copied = false; }, 2000);
		} catch { /* ignore */ }
	}

	// Detect YAML vs JSON by looking at the first non-whitespace content
	function isYaml(code: string): boolean {
		const t = code.trimStart();
		return t.startsWith('ROSTemplateFormatVersion') || t.startsWith('---');
	}

	function escapeHtml(s: string): string {
		return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
	}

	function highlightYaml(code: string): string {
		return code
			.split('\n')
			.map((raw) => {
				const line = escapeHtml(raw);

				// Comment lines
				if (/^\s*#/.test(line)) {
					return `<span class="text-gray-500 italic">${line}</span>`;
				}

				// Key: value  (YAML mapping entry)
				const kvMatch = line.match(/^(\s*)([\w.:/-]+)(\s*:)(.*)/);
				if (kvMatch) {
					const [, indent, key, colon, rest] = kvMatch;
					return `${indent}<span class="text-yellow-300">${key}</span>${colon}${colorYamlValue(rest)}`;
				}

				// Array item:  - something
				const arrMatch = line.match(/^(\s*)(-\s*)(.*)/);
				if (arrMatch) {
					const [, indent, dash, rest] = arrMatch;
					return `${indent}<span class="text-gray-400">${dash}</span>${colorYamlValue(rest)}`;
				}

				return line;
			})
			.join('\n');
	}

	function colorYamlValue(rest: string): string {
		if (!rest || rest.trim() === '') return rest;

		// Single-quoted string
		if (/^\s*'/.test(rest)) {
			return rest.replace(/^(\s*)('.*')$/, '$1<span class="text-green-400">$2</span>');
		}
		// Boolean / null
		if (/^\s*(true|false|null)\s*$/.test(rest)) {
			return rest.replace(/\b(true|false|null)\b/, '<span class="text-orange-400">$1</span>');
		}
		// Number
		if (/^\s+-?\d+(\.\d+)?\s*$/.test(rest)) {
			return rest.replace(/(-?\d+(?:\.\d+)?)/, '<span class="text-blue-300">$1</span>');
		}
		// Ref / Fn::
		if (/Ref:|Fn::/.test(rest)) {
			return rest
				.replace(/(Ref:\s*)(\w+)/, '$1<span class="text-purple-300">$2</span>')
				.replace(/(Fn::[\w]+)/, '<span class="text-purple-300">$1</span>');
		}
		return rest;
	}

	function highlightJson(code: string): string {
		return code
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			// Strings
			.replace(/"([^"\\]*(\\.[^"\\]*)*)"/g, '<span class="text-green-400">"$1"</span>')
			// Numbers
			.replace(/: (<span[^>]*>)?(-?\d+\.?\d*)/g, ': $1<span class="text-blue-300">$2</span>')
			// Re-colour keys (already wrapped green)
			.replace(
				/<span class="text-green-400">"([^"]+)"<\/span>(?=\s*:)/g,
				'<span class="text-yellow-300">"$1"</span>'
			)
			// Booleans / null
			.replace(/\b(true|false|null)\b/g, '<span class="text-orange-400">$1</span>');
	}

	function highlight(code: string): string {
		if (!code) return '';
		return isYaml(code) ? highlightYaml(code) : highlightJson(code);
	}
</script>

<div class="h-full flex flex-col">
	<div class="flex items-center justify-between mb-3">
		<h3 class="text-sm font-semibold text-gray-700">Template Preview</h3>
		<button
			type="button"
			onclick={copyToClipboard}
			class="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-700 transition-colors"
			title="Copy to clipboard"
		>
			{#if copied}
				<Check size={13} class="text-green-500" /> Copied
			{:else}
				<Copy size={13} /> Copy
			{/if}
		</button>
	</div>

	<div class="flex-1 rounded-lg overflow-auto" style="background-color: #1e1e2e; min-height: 320px;">
		<pre
			class="p-4 text-xs font-mono leading-relaxed text-gray-300 whitespace-pre overflow-x-auto"
		>{@html highlight(json || '{}')}</pre>
	</div>
</div>
