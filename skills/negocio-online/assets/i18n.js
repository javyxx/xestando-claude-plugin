/* Idioma de la web: el del visitante cuando el negocio lo ofrece. Las traducciones viven en translations/<idioma>.json. */
(function (global) {
	'use strict';
	const base = (code) => String(code || '').trim().toLowerCase().split(/[-_]/)[0];

	/**
	 * El idioma que se enseña. Manda lo que pida la dirección (`?lang=`), después lo que el visitante
	 * eligió la última vez y, si no, el primer idioma de su navegador que el negocio ofrezca. El
	 * primero de la lista es el idioma en que el negocio escribió su catálogo y sirve de respaldo.
	 */
	function chooseLanguage(available, requested, stored, preferred) {
		const offered = (available || []).map(base).filter(Boolean);
		for (const candidate of [requested, stored, ...(preferred || [])]) {
			if (candidate && offered.includes(base(candidate))) return base(candidate);
		}
		return offered[0] || 'es';
	}

	/**
	 * Traductor de un idioma. `t` traduce los textos de la propia web y rellena sus huecos
	 * (`{mesa}`); `c`, los del catálogo. Lo que no tenga traducción se queda como lo escribió el
	 * negocio: una carta a medio traducir sigue siendo una carta completa.
	 */
	function createTranslator(translations) {
		const ui = (translations && translations.interface) || {};
		const catalog = (translations && translations.catalog) || {};
		const known = (table, text) => (typeof table[text] === 'string' && table[text].trim() ? table[text] : text);
		const fill = (text, values) => text.replace(/\{(\w+)\}/g, (match, name) => (values && name in values ? String(values[name]) : match));
		return {
			t: (text, values) => fill(known(ui, text), values),
			c: (text) => (text ? known(catalog, text) : text),
		};
	}

	/** El idioma con su región para la voz y los formatos: el del navegador si coincide, o el más habitual. */
	function locale(language, preferred) {
		const match = (preferred || []).find((candidate) => base(candidate) === language && candidate.includes('-'));
		const usual = { es: 'es-ES', en: 'en-US', fr: 'fr-FR', de: 'de-DE', it: 'it-IT', pt: 'pt-PT', gl: 'gl-ES', ca: 'ca-ES', eu: 'eu-ES',
			nl: 'nl-NL', pl: 'pl-PL', sv: 'sv-SE', ja: 'ja-JP', zh: 'zh-CN', ko: 'ko-KR', ru: 'ru-RU', ar: 'ar-SA' };
		return match || usual[language] || language;
	}

	global.XestandoStarter = Object.assign(global.XestandoStarter || {}, { i18n: { base, chooseLanguage, createTranslator, locale } });
})(typeof window === 'undefined' ? globalThis : window);
