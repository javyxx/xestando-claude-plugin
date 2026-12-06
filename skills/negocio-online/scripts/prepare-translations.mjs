import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { catalogTexts, interfaceTexts, mergeTranslations, pending, readTranslations } from './translations.mjs';

/**
 * Pone al día los ficheros de traducción de una web ya generada: lee el catálogo publicado y deja
 * en `translations/<idioma>.json` todo lo que hay que traducir, sin tocar lo que ya lo está. Se
 * vuelve a lanzar cada vez que el negocio cambia la carta.
 */
const args = new Map();
for (let i = 2; i < process.argv.length; i += 2) {
	if (!process.argv[i].startsWith('--') || !process.argv[i + 1]) throw new Error('Cada opción necesita un valor.');
	args.set(process.argv[i], process.argv[i + 1]);
}
for (const key of args.keys()) if (!['--project', '--catalog'].includes(key)) throw new Error(`Opción desconocida: ${key}`);
if (!args.get('--project')) throw new Error('Indica --project con la carpeta de la web generada.');
const project = resolve(args.get('--project'));
const config = JSON.parse(await readFile(join(project, 'store-config.json'), 'utf8'));
const languages = (Array.isArray(config.languages) ? config.languages : []).slice(1);
if (!languages.length) throw new Error('Esta web solo tiene un idioma. Añade los demás a "languages" en store-config.json.');

let shop;
if (args.get('--catalog')) {
	shop = JSON.parse(await readFile(resolve(args.get('--catalog')), 'utf8'));
} else {
	const response = await fetch(`${config.platformOrigin}/services/public/businesses/${config.businessId}`);
	if (!response.ok) {
		throw new Error(response.status === 404
			? 'El negocio todavía no está publicado: publícalo en Xestando o pasa su catálogo con --catalog.'
			: `No se pudo leer el catálogo (${response.status}).`);
	}
	shop = await response.json();
}

const ui = await interfaceTexts(project);
const catalog = catalogTexts(shop);
await mkdir(join(project, 'translations'), { recursive: true });
for (const language of languages) {
	const path = join(project, 'translations', `${language}.json`);
	const translations = mergeTranslations(await readTranslations(path), language, ui, catalog);
	await writeFile(path, JSON.stringify(translations, null, 2) + '\n');
	const missing = pending(translations);
	process.stdout.write(`${language}: ${missing.interface + missing.catalog} textos por traducir`
		+ ` (${missing.interface} de la web, ${missing.catalog} del catálogo) en ${path}\n`);
}
