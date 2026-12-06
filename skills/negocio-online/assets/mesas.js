/* Hoja imprimible con un cartel por mesa. Es para el negocio: no se enlaza desde la carta ni se indexa. */
(async function () {
	'use strict';
	const byId = (id) => document.getElementById(id);
	const element = (tag, text, className) => {
		const node = document.createElement(tag);
		if (text != null) node.textContent = text;
		if (className) node.className = className;
		return node;
	};
	const notice = (message) => { byId('notice').textContent = message; byId('notice').hidden = !message; };
	// `t` solo marca los textos para que entren en translations/<idioma>.json: aquí se leen de ese fichero.
	const t = (text) => text;
	const INVITATION = t('Escanea para ver la carta y pedir');
	const TABLE = t('Mesa {mesa}');
	try {
		const response = await fetch('store-config.json', { credentials: 'omit' });
		if (!response.ok) throw new Error('No se pudo leer la configuración de la tienda.');
		const config = await response.json();
		const tables = Array.isArray(config.tables) ? config.tables.map(String) : [];
		if (!tables.length) throw new Error('Esta web no tiene mesas. Genera el proyecto con --tables o añade "tables" a store-config.json.');

		// La invitación sale en cada idioma de la carta, con el del negocio primero.
		const languages = Array.isArray(config.languages) && config.languages.length ? config.languages : ['es'];
		const invitations = [INVITATION];
		for (const language of languages.slice(1, 4)) {
			try {
				const translations = await (await fetch(`translations/${language}.json`, { credentials: 'omit' })).json();
				const translated = translations.interface && translations.interface[INVITATION];
				if (typeof translated === 'string' && translated.trim()) invitations.push(translated);
			} catch { /* un idioma sin fichero no sale en el cartel */ }
		}
		document.title = `${document.title} · ${config.name}`;
		for (const table of tables) {
			// La dirección es siempre la del dominio publicado, aunque esta hoja se abra en local.
			const url = `https://${config.customDomain}/?mesa=${encodeURIComponent(table)}`;
			const card = element('section', null, 'table-card');
			card.append(element('strong', config.name, 'table-card__name'));
			const code = element('div', null, 'table-card__code');
			// El SVG lo genera qr.js solo con módulos del código: no lleva nada escrito por nadie.
			code.innerHTML = XestandoQr.svg(url);
			code.firstElementChild.setAttribute('aria-label', url);
			card.append(code, element('span', /^\d+$/.test(table) ? TABLE.replace('{mesa}', table) : table, 'table-card__table'));
			invitations.forEach((invitation) => card.append(element('span', invitation, 'table-card__invitation')));
			card.append(element('small', url, 'table-card__url'));
			byId('tables').append(card);
		}
		if (location.hostname !== config.customDomain) {
			notice(`Los códigos llevan a https://${config.customDomain}. Publica allí la web antes de repartir los carteles.`);
		}
		byId('print').onclick = () => window.print();
	} catch (error) { notice(error.message || 'No se pudieron preparar los carteles.'); }
})();
