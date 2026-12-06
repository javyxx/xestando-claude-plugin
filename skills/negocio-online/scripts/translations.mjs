import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * Textos de una web generada y de su catálogo, y el fichero donde se traducen.
 *
 * `translations/<idioma>.json` tiene dos tablas, las dos con el texto original como clave:
 * `interface`, con lo que escribe la propia web (botones, avisos), y `catalog`, con lo que escribe
 * el negocio (platos, categorías, opciones). Un valor `null` es un texto pendiente de traducir; la
 * web lo enseña en el original. Los identificadores y los precios no pasan por aquí.
 */

/** Los textos de la web: lo que se pasa a `t('…')` en sus scripts y los `data-t` de sus páginas. */
export async function interfaceTexts(projectDir) {
	const texts = new Set();
	for (const name of (await readdir(projectDir)).sort()) {
		if (!/\.(js|html)$/.test(name)) continue;
		const source = await readFile(join(projectDir, name), 'utf8');
		for (const match of source.matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)) texts.add(match[1].replace(/\\(.)/g, '$1'));
		for (const match of source.matchAll(/\bdata-t="([^"]*)"/g)) texts.add(match[1]);
	}
	return [...texts];
}

/** Los textos del catálogo que ve el cliente, sin repetir y en el orden en que aparecen. */
export function catalogTexts(shop) {
	const texts = new Set();
	const add = (value) => { if (typeof value === 'string' && value.trim()) texts.add(value); };
	add(shop.description);
	for (const article of shop.articles || []) {
		[article.category, article.name, article.description, article.details, article.deliveryTerm].forEach(add);
		for (const option of article.options || []) {
			add(option.description);
			(option.elements || []).forEach((choice) => add(choice.description));
		}
	}
	return [...texts];
}

/**
 * El fichero de un idioma puesto al día: conserva lo ya traducido, añade como pendiente (`null`) lo
 * nuevo y suelta lo que ya no existe. `catalog` a null deja la tabla del catálogo como estaba.
 */
export function mergeTranslations(existing, language, ui, catalog) {
	const table = (texts, previous) => Object.fromEntries(texts.map((text) =>
		[text, typeof previous?.[text] === 'string' && previous[text].trim() ? previous[text] : null]));
	return {
		language,
		interface: table(ui, existing?.interface),
		catalog: catalog ? table(catalog, existing?.catalog) : (existing?.catalog || {}),
	};
}

export function pending(translations) {
	const missing = (table) => Object.values(table || {}).filter((value) => value === null).length;
	return { interface: missing(translations.interface), catalog: missing(translations.catalog) };
}

export async function readTranslations(path) {
	try {
		return JSON.parse(await readFile(path, 'utf8'));
	} catch (error) {
		if (error.code === 'ENOENT') return null;
		throw new Error(`No se puede leer ${path}: ${error.message}`);
	}
}
