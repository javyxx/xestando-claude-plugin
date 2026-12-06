(async function () {
	'use strict';
	const byId = (id) => document.getElementById(id);
	const { i18n, voice } = window.XestandoStarter;
	const notice = (message) => { byId('notice').textContent = message; byId('notice').hidden = !message; };
	const element = (tag, text, className) => {
		const node = document.createElement(tag);
		if (text != null) node.textContent = text;
		if (className) node.className = className;
		return node;
	};
	// Hasta saber el idioma se habla el del catálogo; después, el del visitante.
	let { t, c } = i18n.createTranslator(null);
	try {
		const configResponse = await fetch('store-config.json', { credentials: 'omit' });
		if (!configResponse.ok) throw new Error('No se pudo leer la configuración de la tienda.');
		const config = await configResponse.json();
		const platform = new URL(config.platformOrigin);
		if (platform.origin !== config.platformOrigin || (platform.protocol !== 'https:'
			&& !(platform.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(platform.hostname)))) {
			throw new Error('El origen de Xestando no es válido.');
		}

		// Idioma: el que pida la dirección, el elegido la última vez o el del navegador, si el negocio lo ofrece.
		const query = new URLSearchParams(location.search);
		const languages = (Array.isArray(config.languages) && config.languages.length ? config.languages : ['es']).map(i18n.base);
		let remembered = null;
		try { remembered = localStorage.getItem('xestando-store-language'); } catch { /* sin almacenamiento, se decide cada vez */ }
		const language = i18n.chooseLanguage(languages, query.get('lang'), remembered, navigator.languages);
		if (language !== languages[0]) {
			try {
				const response = await fetch(`translations/${language}.json`, { credentials: 'omit' });
				if (response.ok) ({ t, c } = i18n.createTranslator(await response.json()));
			} catch { /* sin su fichero, ese idioma se enseña en el original */ }
		}
		const locale = i18n.locale(language, navigator.languages);
		const money = (amount) => new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' }).format(amount);
		document.documentElement.lang = language;
		document.querySelectorAll('[data-t]').forEach((node) => { node.textContent = t(node.dataset.t); });
		notice(t('Cargando el catálogo…'));
		if (languages.length > 1) {
			for (const code of languages) {
				const name = new Intl.DisplayNames([code], { type: 'language' }).of(code) || code;
				byId('language').append(new Option(name.charAt(0).toUpperCase() + name.slice(1), code, false, code === language));
			}
			byId('language').onchange = () => {
				try { localStorage.setItem('xestando-store-language', byId('language').value); } catch { /* vale con la dirección */ }
				query.set('lang', byId('language').value);
				location.search = query.toString();
			};
			byId('language-picker').hidden = false;
		}

		// Mesa: la del QR que escaneó el cliente. Solo vale una de las mesas del local.
		const tables = Array.isArray(config.tables) ? config.tables.map(String) : null;
		const requestedTable = (query.get('mesa') || '').trim();
		const table = requestedTable && requestedTable.length <= 40 && (!tables || tables.includes(requestedTable)) ? requestedTable : '';
		// Una mesa con nombre propio («Terraza 1») se llama así; las numeradas, «Mesa 4».
		if (table) { byId('table').textContent = /^\d+$/.test(table) ? t('Mesa {mesa}', { mesa: table }) : table; byId('table').hidden = false; }

		await new Promise((resolve, reject) => {
			const sdk = document.createElement('script');
			sdk.src = `${platform.origin}/assets/xestando-storefront.js`;
			sdk.onload = resolve;
			sdk.onerror = () => reject(new Error(t('No se pudo conectar con Xestando. Inténtalo más tarde.')));
			document.head.append(sdk);
		});
		const shop = await XestandoStorefront.getCatalog(config);
		const quotesOnly = shop.capabilities.includes('QUOTES') && !shop.capabilities.includes('ORDERS');
		const single = shop.templateType === 'APPOINTMENTS';
		const quantities = ['ONLINE_STORE', 'RESTAURANT_DELIVERY'].includes(shop.templateType);
		let locked = false;
		let checkout = null;
		const cart = new Map();
		const controls = [];
		const cards = new Map();
		document.body.dataset.design = ['CLASSIC', 'EDITORIAL', 'COMPACT'].includes(config.designVariant)
			? config.designVariant : (shop.designVariant || 'CLASSIC');
		function safeImage(value) {
			if (!value) return null;
			const url = new URL(value, platform.origin);
			return url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)) ? url.href : null;
		}
		function setImage(id, url) {
			const image = safeImage(url);
			if (image) { byId(id).src = image; byId(id).hidden = false; }
		}
		function accent(value) {
			if (!/^#[0-9a-f]{6}$/i.test(value || '')) return;
			let rgb = [1, 3, 5].map((start) => parseInt(value.slice(start, start + 2), 16));
			const luminance = () => rgb.reduce((sum, channel, i) => {
				const s = channel / 255;
				return sum + (s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4) * [.2126, .7152, .0722][i];
			}, 0);
			while (1.05 / (luminance() + .05) < 4.5) rgb = rgb.map((channel) => Math.floor(channel * .9));
			document.documentElement.style.setProperty('--accent', `rgb(${rgb.join(',')})`);
		}
		accent(shop.accentColor);
		const shopName = shop.name || config.name;
		byId('name').textContent = shopName;
		byId('brand-name').textContent = shopName;
		document.title = shopName;
		byId('description').textContent = c(shop.description || '');
		document.querySelector('meta[name="description"]').content = c(shop.description || '') || t('Catálogo de {negocio}', { negocio: shopName });
		setImage('logo', shop.logoUrl);
		setImage('cover', shop.backgroundUrl);
		setImage('xestando-logo', `${platform.origin}/assets/svg/xestando-mark-on-light.svg`);
		byId('catalog-title').textContent = shop.templateType === 'RESTAURANT_DELIVERY' ? t('Nuestra carta')
			: quantities ? t('Nuestro catálogo') : t('Nuestros servicios');
		byId('catalog-hint').textContent = single ? t('Elige un servicio. Podrás solicitar día y hora al continuar.')
			: quotesOnly ? t('Selecciona los servicios y cuéntanos qué necesitas para recibir una propuesta.') : t('Elige lo que te interesa y completa tu solicitud.');

		const payload = () => [...cart.values()].map((line) => ({ articleId: line.article.id, quantity: line.quantity,
			options: line.choices.map((choice) => ({ option: choice.option, element: choice.element })) }));
		function syncCart() { if (checkout) checkout.setCart(payload()); }
		function renderCart() {
			byId('cart-items').replaceChildren();
			let total = 0;
			let count = 0;
			for (const [key, line] of cart) {
				const li = element('li', `${line.quantity} × ${c(line.article.name)}`);
				const price = (line.article.price + line.choices.reduce((sum, choice) => sum + choice.price, 0)) * line.quantity;
				total += price;
				count += line.quantity;
				li.append(element('small', [...line.choices.map((choice) => c(choice.element)), ...(!quotesOnly ? [money(price)] : [])].join(' · ')));
				const remove = element('button', t('Quitar'));
				remove.type = 'button';
				remove.disabled = locked;
				remove.setAttribute('aria-label', t('Quitar {producto}', { producto: c(line.article.name) }));
				remove.onclick = () => { cart.delete(key); syncCart(); renderCart(); };
				li.append(remove);
				byId('cart-items').append(li);
			}
			byId('cart-count').textContent = String(count);
			byId('cart-empty').hidden = cart.size > 0;
			byId('total').textContent = cart.size && !quotesOnly ? t('Total orientativo: {total}', { total: money(total) }) : '';
			byId('continue').disabled = locked || (!cart.size && shop.articles.length > 0);
			controls.forEach((control) => { control.disabled = locked; });
		}
		/**
		 * Añade a la selección. El carrito guarda los nombres tal como los publica el negocio —es lo
		 * que entiende el checkout—, aunque en pantalla se vean traducidos.
		 */
		function addToCart(article, choices, units) {
			if (locked) return;
			if (!Number.isInteger(units) || units < 1 || units > 99) throw new Error(t('Elige entre 1 y 99 unidades.'));
			const key = `${article.id}:${JSON.stringify(choices)}`;
			const next = quantities ? (cart.get(key)?.quantity || 0) + units : 1;
			if (next > 99) throw new Error(t('El máximo por producto y opciones es 99 unidades.'));
			if (single) cart.clear();
			if (!cart.has(key) && cart.size >= 100) throw new Error(t('El carrito admite hasta 100 líneas.'));
			cart.set(key, { article, choices, quantity: next }); syncCart(); renderCart(); notice('');
		}

		for (const article of shop.articles) {
			const card = element('article', null, 'product');
			cards.set(article.id, card);
			card.tabIndex = -1;
			const photo = safeImage(article.photoUrl);
			if (photo) {
				const image = element('img', null, 'product__image');
				image.src = photo; image.alt = c(article.name); image.loading = 'lazy'; card.append(image);
			}
			const body = element('div', null, 'product__body');
			if (article.category) body.append(element('span', c(article.category), 'category'));
			body.append(element('h3', c(article.name)), element('p', c(article.description || article.details || '')));
			const price = element('strong');
			body.append(price);
			const selections = [];
			for (const option of article.options || []) {
				const label = element('label', c(option.description) + (option.required ? ` · ${t('obligatorio')}` : ''));
				const select = element('select');
				if (!option.required) select.append(new Option(t('Sin seleccionar'), ''));
				option.elements.forEach((choice, index) => select.append(new Option(c(choice.description) + (!quotesOnly && choice.price ? ` (+${money(choice.price)})` : ''), String(index))));
				select.required = option.required;
				select.onchange = updatePrice;
				selections.push({ option, select }); controls.push(select); label.append(select); body.append(label);
			}
			function selectedChoices() {
				return selections.filter(({ select }) => select.value !== '').map(({ option, select }) => {
					const choice = option.elements[Number(select.value)];
					return { option: option.description, element: choice.description, price: choice.price };
				});
			}
			function updatePrice() {
				price.textContent = quotesOnly ? t('Presupuesto a medida') : money(article.price + selectedChoices().reduce((sum, choice) => sum + choice.price, 0));
			}
			updatePrice();
			const quantity = element('input');
			quantity.type = 'number'; quantity.min = '1'; quantity.max = '99'; quantity.step = '1'; quantity.value = '1';
			if (quantities) { const label = element('label', t('Unidades')); label.append(quantity); body.append(label); controls.push(quantity); }
			const add = element('button', single ? t('Elegir servicio') : quotesOnly ? t('Me interesa') : t('Añadir'));
			add.type = 'button'; controls.push(add);
			add.onclick = () => {
				try {
					if (selections.some(({ option, select }) => option.required && select.value === '')) throw new Error(t('Elige las opciones obligatorias.'));
					addToCart(article, selectedChoices(), quantities ? Number(quantity.value) : 1);
				} catch (error) { notice(error.message); }
			};
			body.append(add); card.append(body); byId('products').append(card);
		}
		if (!shop.articles.length) byId('products').append(element('p', t('El negocio está preparando su catálogo. Puedes continuar para escribirnos.')));
		byId('continue').onclick = () => {
			try {
				// Con mesa, el pedido llega al negocio diciendo adónde llevarlo.
				if (!checkout) checkout = XestandoStorefront.mount({ ...config, ...(table ? { table } : {}), container: '#payment',
					onStateChange(state) { locked = state === 'locked'; renderCart(); },
					onCompleted(result) {
						locked = true; renderCart();
						notice((result.paymentStatus === 'PAID' ? t('Pago confirmado.') : t('Solicitud recibida.'))
							+ ' ' + t('Referencia: {referencia}', { referencia: result.id.slice(0, 8).toUpperCase() }));
					} });
				syncCart(); document.body.dataset.checkoutOpen = 'true';
				byId('checkout').hidden = false; byId('checkout').scrollIntoView({ behavior: 'smooth', block: 'start' });
			} catch (error) { notice(error.message); }
		};

		// Voz, con lo que trae el navegador. Los botones solo aparecen donde se pueden usar.
		const dishes = shop.articles.map((article) => ({ id: article.id, name: c(article.name) }));
		const showCard = (id) => { cards.get(id).scrollIntoView({ behavior: 'smooth', block: 'center' }); cards.get(id).focus({ preventScroll: true }); };
		const say = (sentence) => { if (voice.canSpeak()) voice.speak([sentence], locale); };
		if (voice.canSpeak() && dishes.length) {
			const read = byId('read-menu');
			let reading = false;
			const rest = () => { reading = false; read.textContent = t('Escuchar la carta'); read.setAttribute('aria-pressed', 'false'); };
			rest();
			read.onclick = () => {
				if (reading) { voice.stopSpeaking(); rest(); return; }
				// Por categorías, como se lee una carta: primero el nombre de la sección y después sus platos.
				const sections = new Map();
				for (const article of shop.articles) sections.set(article.category || '', [...(sections.get(article.category || '') || []), article]);
				const sentences = [...sections].flatMap(([category, articles]) => [category ? `${c(category)}.` : '',
					...articles.map((article) => (quotesOnly || !article.price ? `${c(article.name)}.` : `${c(article.name)}, ${money(article.price)}.`))]);
				reading = true; read.textContent = t('Parar la lectura'); read.setAttribute('aria-pressed', 'true');
				voice.speak(sentences, locale, rest);
			};
			read.hidden = false; byId('voice').hidden = false;
		}
		if (voice.canListen() && dishes.length) {
			const order = byId('voice-order');
			const panel = byId('voice-proposal');
			let stop = null;
			const rest = () => { stop = null; order.textContent = t('Pedir por voz'); order.setAttribute('aria-pressed', 'false'); };
			rest();
			/** Lo entendido se enseña y se dice, pero quien lo añade es el cliente. */
			function propose(transcript) {
				const understood = voice.parseOrder(transcript, dishes, language);
				const article = (id) => shop.articles.find((candidate) => candidate.id === id);
				panel.replaceChildren(element('p', t('He oído: «{frase}»', { frase: transcript }), 'proposal__heard'));
				const lines = (single ? understood.lines.slice(0, 1) : understood.lines)
					.map((line) => ({ article: article(line.id), quantity: quantities ? line.quantity : 1 }));
				if (lines.length) {
					const list = element('ul');
					lines.forEach((line) => list.append(element('li', `${line.quantity} × ${c(line.article.name)}`)));
					const accept = element('button', t('Añadir a mi selección'));
					accept.type = 'button';
					accept.onclick = () => {
						try {
							const pending = [];
							for (const line of lines) {
								// Las opciones obligatorias (tamaño, punto…) las elige el cliente en la carta.
								if ((line.article.options || []).some((option) => option.required)) pending.push(line.article);
								else addToCart(line.article, [], line.quantity);
							}
							panel.hidden = true;
							if (pending.length) {
								notice(t('Elige las opciones de {plato} en la carta.', { plato: pending.map((dish) => c(dish.name)).join(', ') }));
								showCard(pending[0].id);
							}
						} catch (error) { notice(error.message); }
					};
					const discard = element('button', t('Descartar'), 'proposal__discard');
					discard.type = 'button';
					discard.onclick = () => { panel.hidden = true; };
					panel.append(list, accept, discard);
					say(t('He entendido: {pedido}. ¿Lo añado?', { pedido: lines.map((line) => `${line.quantity} ${c(line.article.name)}`).join(', ') }));
				}
				if (understood.doubts.length) {
					panel.append(element('p', t('¿Cuál de estos querías?')));
					const options = element('div', null, 'proposal__doubts');
					understood.doubts.forEach((id) => {
						const pick = element('button', c(article(id).name), 'proposal__discard');
						pick.type = 'button';
						pick.onclick = () => showCard(id);
						options.append(pick);
					});
					panel.append(options);
				}
				if (!lines.length && !understood.doubts.length) panel.append(element('p', t('No he encontrado eso en la carta. Prueba con el nombre del plato.')));
				panel.hidden = false;
			}
			order.onclick = () => {
				if (stop) { stop(); return; }
				if (locked) return;
				voice.stopSpeaking();
				order.textContent = t('Escuchando… toca para parar'); order.setAttribute('aria-pressed', 'true');
				notice(t('Di lo que quieres, por ejemplo: «dos {plato}».', { plato: dishes[0].name }));
				stop = voice.listen(locale, {
					onResult(transcript) { notice(''); propose(transcript); },
					onError(code) {
						notice(['not-allowed', 'service-not-allowed'].includes(code) ? t('Permite el micrófono para pedir por voz.')
							: code === 'no-speech' ? t('No se ha oído nada. Inténtalo de nuevo.')
								: code === 'aborted' ? '' : t('No se pudo usar el micrófono. Puedes pedir tocando la carta.'));
					},
					onEnd: rest,
				});
			};
			order.hidden = false; byId('voice').hidden = false; controls.push(order);
		}

		// Horario y contacto, tal como los ha publicado el negocio. Sin datos, el bloque no aparece.
		const hours = Array.isArray(shop.openingHours) ? shop.openingHours : [];
		if (hours.length) {
			// El 1 de enero de 2024 fue lunes: de ahí salen los nombres de los días en cualquier idioma.
			const dayName = (weekday) => new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, weekday)));
			for (let weekday = 1; weekday <= 7; weekday++) {
				const ranges = hours.filter((range) => range.weekday === weekday).map((range) => `${range.from}–${range.to}`).join(' · ');
				const row = element('li');
				row.append(element('span', dayName(weekday)), element('span', ranges || t('Cerrado')));
				byId('hours-list').append(row);
			}
			byId('hours').hidden = false; byId('visit').hidden = false;
		}
		const address = [shop.address, shop.postCode, shop.town, shop.province].filter(Boolean).join(', ');
		if (address || shop.phone || shop.email) {
			byId('address').textContent = address;
			if (shop.phone) { byId('phone').textContent = shop.phone; byId('phone').href = `tel:${shop.phone.trim().startsWith('+') ? '+' : ''}${shop.phone.replace(/\D/g, '')}`; byId('phone').hidden = false; }
			if (shop.email) { byId('email').textContent = shop.email; byId('email').href = `mailto:${shop.email}`; byId('email').hidden = false; }
			byId('contact').hidden = false; byId('visit').hidden = false;
		}
		// Los mismos datos para los buscadores (schema.org). Solo lo que el negocio ha puesto: nada inventado.
		const structured = { '@context': 'https://schema.org', name: shopName, url: `https://${config.customDomain}/`,
			'@type': { ONLINE_STORE: 'Store', RESTAURANT_DELIVERY: 'Restaurant', PROFESSIONAL_SERVICES: 'ProfessionalService' }[shop.templateType] || 'LocalBusiness' };
		if (shop.description) structured.description = shop.description;
		if (address) structured.address = { '@type': 'PostalAddress', ...(shop.address && { streetAddress: shop.address }),
			...(shop.postCode && { postalCode: shop.postCode }), ...(shop.town && { addressLocality: shop.town }), ...(shop.province && { addressRegion: shop.province }) };
		if (shop.phone) structured.telephone = shop.phone;
		if (shop.email) structured.email = shop.email;
		const schemaDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
		const openings = new Map();
		for (const range of hours) {
			const key = `${range.from}-${range.to}`;
			openings.set(key, { '@type': 'OpeningHoursSpecification', opens: range.from, closes: range.to,
				dayOfWeek: [...(openings.get(key)?.dayOfWeek || []), schemaDays[range.weekday - 1]].filter(Boolean) });
		}
		if (openings.size) structured.openingHoursSpecification = [...openings.values()];
		const structuredScript = element('script', JSON.stringify(structured));
		structuredScript.type = 'application/ld+json';
		document.head.append(structuredScript);

		renderCart();
		notice('');
		if (location.protocol === 'https:' && location.hostname !== config.customDomain) {
			notice(t('Vista previa: autoriza {actual} en Xestando o publica esta web en {dominio}.', { actual: location.hostname, dominio: config.customDomain }));
		}
	} catch (error) { notice(error.message || t('No se pudo cargar la tienda.')); }
})();
