import { cp, mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { interfaceTexts, mergeTranslations } from './translations.mjs';

const args = new Map();
for (let i = 2; i < process.argv.length; i += 2) {
	if (!process.argv[i].startsWith('--') || !process.argv[i + 1]) throw new Error('Cada opción necesita un valor.');
	if (args.has(process.argv[i])) throw new Error(`Opción repetida: ${process.argv[i]}`);
	args.set(process.argv[i], process.argv[i + 1]);
}
const supported = ['--business-id', '--domain', '--name', '--design', '--output', '--platform-origin',
	'--tables', '--table-labels', '--languages', '--source-language'];
for (const key of args.keys()) if (!supported.includes(key)) throw new Error(`Opción desconocida: ${key}`);
const id = args.get('--business-id');
if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id || '')) throw new Error('Indica --business-id con el UUID real del negocio.');
const design = (args.get('--design') || 'CLASSIC').toUpperCase();
if (!['CLASSIC', 'EDITORIAL', 'COMPACT'].includes(design)) throw new Error('El diseño debe ser CLASSIC, EDITORIAL o COMPACT.');
const domainInput = args.get('--domain');
if (!domainInput) throw new Error('Indica --domain con el dominio de la web.');
const domain = new URL(domainInput.includes('://') ? domainInput : `https://${domainInput}`);
if (domain.protocol !== 'https:' || domain.username || domain.password || domain.port || domain.pathname !== '/'
	|| domain.search || domain.hash || !domain.hostname.includes('.') || domain.hostname.length > 253
	|| !domain.hostname.split('.').every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))
	|| /^[0-9.]+$/.test(domain.hostname)) throw new Error('Usa un dominio HTTPS sin ruta ni puerto.');
const originInput = args.get('--platform-origin') || 'https://app.xestando.com';
const origin = new URL(originInput);
if (origin.origin !== originInput || (origin.protocol !== 'https:'
	&& !(origin.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(origin.hostname)))) throw new Error('platform-origin debe ser un origen HTTPS o localhost.');

// Mesas del local: cada una tendrá su cartel con QR, y el pedido llegará diciendo desde cuál se hizo.
const tables = [];
if (args.has('--tables')) {
	const count = Number(args.get('--tables'));
	if (!Number.isInteger(count) || count < 1 || count > 300) throw new Error('--tables es el número de mesas, entre 1 y 300.');
	for (let table = 1; table <= count; table++) tables.push(String(table));
}
if (args.has('--table-labels')) {
	for (const label of args.get('--table-labels').split(',').map((value) => value.trim())) {
		// Una etiqueta de mesa es una sola línea: sin saltos ni otros caracteres de control.
		if (!label || label.length > 40 || /[\u0000-\u001f\u007f]/.test(label)) throw new Error('Cada mesa de --table-labels es un texto de hasta 40 caracteres.');
		tables.push(label);
	}
}
if (new Set(tables).size !== tables.length) throw new Error('Hay mesas repetidas.');
if (tables.length > 300) throw new Error('Como mucho, 300 mesas.');

// Idiomas: el primero es en el que el negocio escribe su catálogo; los demás se traducen.
const languageCode = (value) => {
	if (!/^[a-z]{2,3}(-[a-z0-9]{2,8})?$/i.test(value)) throw new Error(`Idioma no válido: ${value}. Usa códigos como en, fr o de.`);
	return value.toLowerCase().split('-')[0];
};
const sourceLanguage = languageCode(args.get('--source-language') || 'es');
const languages = [sourceLanguage];
if (args.has('--languages')) {
	for (const language of args.get('--languages').split(',').map((value) => languageCode(value.trim()))) {
		if (!languages.includes(language)) languages.push(language);
	}
}
if (languages.length > 12) throw new Error('Como mucho, 12 idiomas.');
if (!args.get('--output')) throw new Error('Indica --output con una carpeta nueva.');
const output = resolve(args.get('--output'));
await mkdir(dirname(output), { recursive: true });
await mkdir(output); // EEXIST protege cualquier trabajo existente.
await cp(fileURLToPath(new URL('../assets/', import.meta.url)), output, { recursive: true });
await writeFile(resolve(output, 'store-config.json'), JSON.stringify({ businessId: id, platformOrigin: origin.origin,
	customDomain: domain.hostname, name: args.get('--name') || 'Mi negocio', designVariant: design, languages,
	...(tables.length ? { tables } : {}) }, null, 2) + '\n');
// Un fichero por idioma con los textos de la web por traducir; los del catálogo los añade prepare-translations.mjs.
if (languages.length > 1) {
	const ui = await interfaceTexts(output);
	await mkdir(resolve(output, 'translations'));
	for (const language of languages.slice(1)) {
		await writeFile(resolve(output, 'translations', `${language}.json`), JSON.stringify(mergeTranslations(null, language, ui, []), null, 2) + '\n');
	}
}
process.stdout.write(`Tienda generada en ${output}\nPublica el negocio y autoriza ${domain.hostname} en Xestando antes de desplegarla.\n`
	+ (languages.length > 1 ? `Traduce translations/ (${languages.slice(1).join(', ')}): scripts/prepare-translations.mjs añade los textos del catálogo.\n` : '')
	+ (tables.length ? `Carteles con QR de ${tables.length} mesas en mesas.html.\n` : ''));
