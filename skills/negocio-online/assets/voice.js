/* Voz con las API del propio navegador: leer la carta en alto (speechSynthesis) y pedir hablando (SpeechRecognition). */
(function (global) {
	'use strict';
	// Cantidades que se dicen con palabras. En los demás idiomas vale la cifra, que es además como
	// suelen escribirla los reconocedores («2 croquetas»).
	const NUMBERS = {
		es: { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 },
		gl: { un: 1, unha: 1, dous: 2, duas: 2, tres: 3, catro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10 },
		ca: { un: 1, una: 1, dos: 2, dues: 2, tres: 3, quatre: 4, cinc: 5, sis: 6, set: 7, vuit: 8, nou: 9, deu: 10 },
		en: { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 },
		fr: { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10 },
		de: { ein: 1, eine: 1, einen: 1, zwei: 2, drei: 3, vier: 4, funf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10 },
		it: { un: 1, una: 1, uno: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10 },
		pt: { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10 },
	};
	// Palabras que unen el nombre de un plato pero no lo distinguen de otro.
	const FILLERS = new Set(['con', 'del', 'los', 'las', 'una', 'the', 'and', 'with', 'und', 'mit', 'der', 'die', 'das', 'des', 'les',
		'aux', 'avec', 'per', 'com', 'alla', 'dei']);
	const MAX_UNITS = 99;

	/** En minúsculas, sin tildes ni signos: «¡Dos cañas!» y «dos canas» son lo mismo para comparar. */
	function words(text) {
		return String(text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
			.replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean);
	}

	/** Singular y plural valen igual: «croqueta» pide «Croquetas» y «dos cafés», «Café». */
	const plural = (word, other) => other === `${word}s` || other === `${word}es`;
	const same = (left, right) => left === right || plural(left, right) || plural(right, left);

	/** Las palabras que identifican a un plato. Si su nombre solo tiene palabras cortas («Té»), todas. */
	function keywords(name) {
		const all = words(name);
		const significant = all.filter((word) => word.length > 2 && !FILLERS.has(word));
		return significant.length ? significant : all;
	}

	/**
	 * Lo que se ha pedido en una frase. Devuelve las líneas que se entienden sin duda —plato y
	 * cantidad— y, aparte, los platos que la frase nombra a medias («unas croquetas» cuando hay dos
	 * tipos), para preguntar en vez de adivinar. Nunca añade nada por su cuenta: quien llama enseña
	 * la propuesta y es el cliente quien la confirma.
	 */
	function parseOrder(transcript, dishes, language) {
		const spoken = words(transcript);
		const used = new Array(spoken.length).fill(false);
		const numbers = NUMBERS[language] || {};
		const quantityAt = (index) => {
			if (index < 0 || used[index]) return 0;
			if (/^\d{1,2}$/.test(spoken[index])) return Number(spoken[index]);
			return numbers[spoken[index]] || 0;
		};
		const candidates = [];
		for (const dish of dishes) {
			const keys = keywords(dish.name);
			if (!keys.length) continue;
			const needed = Math.max(1, Math.ceil(keys.length * 0.6));
			// Un nombre de dos letras («Té») es también una palabra corriente («te traigo…»): solo
			// cuenta como plato si va con su cantidad delante («un té»).
			const short = keys.every((key) => key.length <= 2);
			for (let start = 0; start < spoken.length; start++) {
				// Vale empezar por cualquier palabra del nombre: «un pulpo» o «unos cachelos con pulpo».
				const first = keys.findIndex((key) => same(spoken[start], key));
				if (first < 0 || (short && !quantityAt(start - 1))) continue;
				const positions = [start];
				for (let key = first + 1, from = start + 1; key < keys.length; key++) {
					// Entre dos palabras del nombre caben las de enlace («pulpo [a la] feira»), y
					// alguna puede no decirse («pulpo con cachelos»).
					let found = -1;
					for (let index = from; index < Math.min(spoken.length, from + 3) && found < 0; index++) if (same(spoken[index], keys[key])) found = index;
					if (found < 0) continue;
					positions.push(found);
					from = found + 1;
				}
				if (positions.length >= needed) candidates.push({ dish, positions, ratio: positions.length / keys.length });
			}
		}
		// Primero quien nombra el plato entero y con más palabras: «café con leche» gana a «café».
		candidates.sort((left, right) => right.ratio - left.ratio || right.positions.length - left.positions.length
			|| left.positions[0] - right.positions[0]);
		const lines = new Map();
		for (const candidate of candidates) {
			if (candidate.positions.some((position) => used[position])) continue;
			candidate.positions.forEach((position) => { used[position] = true; });
			const start = candidate.positions[0];
			let quantity = 1;
			for (const index of [start - 1, start - 2]) {
				const value = quantityAt(index);
				if (value) { quantity = value; used[index] = true; break; }
			}
			const line = lines.get(candidate.dish.id) || { id: candidate.dish.id, quantity: 0, said: start };
			lines.set(line.id, { ...line, quantity: Math.min(MAX_UNITS, line.quantity + quantity), said: Math.min(line.said, start) });
		}
		// Platos que la frase nombra a medias. Los de nombre muy corto no entran: «te» casi nunca es un té.
		const doubts = dishes.filter((dish) => !lines.has(dish.id) && keywords(dish.name)
			.some((key) => key.length > 2 && spoken.some((word, index) => !used[index] && same(word, key))));
		return {
			// En el orden en que se dijo, que es como se lee de vuelta para confirmarlo.
			lines: [...lines.values()].sort((left, right) => left.said - right.said).map(({ id, quantity }) => ({ id, quantity })),
			doubts: doubts.slice(0, 6).map((dish) => dish.id),
		};
	}

	const Recognition = global.SpeechRecognition || global.webkitSpeechRecognition;
	const canListen = () => typeof Recognition === 'function';
	const canSpeak = () => typeof global.speechSynthesis === 'object' && typeof global.SpeechSynthesisUtterance === 'function';

	/**
	 * Escucha una frase. Hay que llamarla desde un toque del visitante: el navegador pide entonces
	 * permiso para el micrófono. Devuelve la función que deja de escuchar.
	 */
	function listen(speechLocale, handlers) {
		const recognition = new Recognition();
		recognition.lang = speechLocale;
		recognition.interimResults = false;
		recognition.maxAlternatives = 1;
		recognition.onresult = (event) => handlers.onResult(event.results[0][0].transcript);
		recognition.onerror = (event) => handlers.onError(event.error);
		recognition.onend = () => handlers.onEnd();
		recognition.start();
		return () => recognition.abort();
	}

	/** Lee en alto una lista de frases, una detrás de otra, con una voz del idioma si el aparato la tiene. */
	function speak(sentences, speechLocale, onEnd) {
		global.speechSynthesis.cancel();
		const language = speechLocale.split('-')[0];
		const voices = global.speechSynthesis.getVoices();
		const voice = voices.find((candidate) => candidate.lang === speechLocale)
			|| voices.find((candidate) => candidate.lang.split(/[-_]/)[0] === language);
		sentences.filter(Boolean).forEach((sentence, index, all) => {
			const utterance = new global.SpeechSynthesisUtterance(sentence);
			utterance.lang = speechLocale;
			if (voice) utterance.voice = voice;
			if (index === all.length - 1 && onEnd) utterance.onend = onEnd;
			global.speechSynthesis.speak(utterance);
		});
	}

	const stopSpeaking = () => { if (canSpeak()) global.speechSynthesis.cancel(); };

	global.XestandoStarter = Object.assign(global.XestandoStarter || {}, {
		voice: { parseOrder, words, canListen, canSpeak, listen, speak, stopSpeaking },
	});
})(typeof window === 'undefined' ? globalThis : window);
