/* Códigos QR sin dependencias para los carteles de mesa: modo byte, corrección M, versiones 1 a 10. */
(function (global) {
	'use strict';
	// Por versión y para el nivel M: [bytes de corrección por bloque, bloques, datos por bloque, bloques largos, datos por bloque largo].
	const BLOCKS = [null, [10, 1, 16, 0, 0], [16, 1, 28, 0, 0], [26, 1, 44, 0, 0], [18, 2, 32, 0, 0], [24, 2, 43, 0, 0],
		[16, 4, 27, 0, 0], [18, 4, 31, 0, 0], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44]];
	const ALIGNMENT = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
	const MASKS = [
		(x, y) => (x + y) % 2 === 0,
		(x, y) => y % 2 === 0,
		(x) => x % 3 === 0,
		(x, y) => (x + y) % 3 === 0,
		(x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
		(x, y) => (x * y) % 2 + (x * y) % 3 === 0,
		(x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0,
		(x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0,
	];

	// Aritmética del cuerpo de 256 elementos que usa la corrección de errores (Reed-Solomon).
	const EXP = new Uint8Array(512);
	const LOG = new Uint8Array(256);
	for (let i = 0, value = 1; i < 255; i++) {
		EXP[i] = value;
		LOG[value] = i;
		value <<= 1;
		if (value & 0x100) value ^= 0x11d;
	}
	for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
	const multiply = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

	function correction(data, length) {
		let generator = [1];
		for (let i = 0; i < length; i++) {
			const next = new Array(generator.length + 1).fill(0);
			generator.forEach((coefficient, index) => {
				next[index] ^= coefficient;
				next[index + 1] ^= multiply(coefficient, EXP[i]);
			});
			generator = next;
		}
		const remainder = new Array(length).fill(0);
		for (const byte of data) {
			const factor = byte ^ remainder.shift();
			remainder.push(0);
			for (let i = 0; i < length; i++) remainder[i] ^= multiply(generator[i + 1], factor);
		}
		return remainder;
	}

	const dataCapacity = (version) => BLOCKS[version][1] * BLOCKS[version][2] + BLOCKS[version][3] * BLOCKS[version][4];

	/** Los bytes del texto con su cabecera y el relleno, repartidos en bloques y entrelazados con su corrección. */
	function codewords(bytes, version) {
		const capacity = dataCapacity(version);
		const bits = [];
		const push = (value, length) => { for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1); };
		push(4, 4);
		push(bytes.length, version < 10 ? 8 : 16);
		bytes.forEach((byte) => push(byte, 8));
		push(0, Math.min(4, capacity * 8 - bits.length));
		while (bits.length % 8) bits.push(0);
		const data = [];
		for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
		for (let pad = 0xec; data.length < capacity; pad ^= 0xec ^ 0x11) data.push(pad);

		const [ecLength, shortBlocks, shortData, longBlocks, longData] = BLOCKS[version];
		const blocks = [];
		let offset = 0;
		for (let i = 0; i < shortBlocks + longBlocks; i++) {
			const size = i < shortBlocks ? shortData : longData;
			const block = data.slice(offset, offset + size);
			blocks.push({ data: block, ec: correction(block, ecLength) });
			offset += size;
		}
		const result = [];
		for (let i = 0; i < Math.max(shortData, longData); i++) blocks.forEach((block) => { if (i < block.data.length) result.push(block.data[i]); });
		for (let i = 0; i < ecLength; i++) blocks.forEach((block) => result.push(block.ec[i]));
		return result;
	}

	function penalty(modules) {
		const size = modules.length;
		let score = 0;
		let dark = 0;
		const line = (get) => {
			let run = 1;
			for (let i = 1; i <= size; i++) {
				if (i < size && get(i) === get(i - 1)) { run++; continue; }
				if (run >= 5) score += run - 2;
				run = 1;
			}
			for (let i = 0; i + 10 < size; i++) {
				const pattern = Array.from({ length: 11 }, (_unused, k) => (get(i + k) ? '1' : '0')).join('');
				if (pattern === '10111010000' || pattern === '00001011101') score += 40;
			}
		};
		for (let i = 0; i < size; i++) {
			line((k) => modules[i][k]);
			line((k) => modules[k][i]);
		}
		for (let y = 0; y < size; y++) {
			for (let x = 0; x < size; x++) {
				if (modules[y][x]) dark++;
				if (x + 1 < size && y + 1 < size && modules[y][x] === modules[y][x + 1]
					&& modules[y][x] === modules[y + 1][x] && modules[y][x] === modules[y + 1][x + 1]) score += 3;
			}
		}
		return score + Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
	}

	/**
	 * La matriz del código: `modules[fila][columna]` es true en los módulos oscuros. `mask` se elige
	 * sola (la de menor penalización) salvo que se pida una, que es como la contrastan las pruebas.
	 */
	function matrix(text, options) {
		const bytes = [...new TextEncoder().encode(String(text))];
		let version = 1;
		while (version <= 10 && bytes.length > dataCapacity(version) - (version < 10 ? 2 : 3)) version++;
		if (version > 10) throw new Error('El texto es demasiado largo para el código QR: acorta la dirección.');
		const size = 17 + 4 * version;
		const modules = Array.from({ length: size }, () => new Array(size).fill(false));
		const fixed = Array.from({ length: size }, () => new Array(size).fill(false));
		const set = (x, y, isDark) => { modules[y][x] = isDark; fixed[y][x] = true; };

		for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
		for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
			for (let dy = -4; dy <= 4; dy++) {
				for (let dx = -4; dx <= 4; dx++) {
					const distance = Math.max(Math.abs(dx), Math.abs(dy));
					const x = cx + dx;
					const y = cy + dy;
					if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, distance !== 2 && distance !== 4);
				}
			}
		}
		const positions = ALIGNMENT[version];
		positions.forEach((cy, row) => positions.forEach((cx, column) => {
			const last = positions.length - 1;
			if ((row === 0 && column === 0) || (row === 0 && column === last) || (row === last && column === 0)) return;
			for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
		}));
		const formatBits = (mask) => {
			let remainder = mask;
			for (let i = 0; i < 10; i++) remainder = (remainder << 1) ^ ((remainder >>> 9) * 0x537);
			const bits = ((mask << 10) | remainder) ^ 0x5412;
			const bit = (i) => ((bits >>> i) & 1) === 1;
			for (let i = 0; i <= 5; i++) set(8, i, bit(i));
			set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
			for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
			for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
			for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
			set(8, size - 8, true);
		};
		formatBits(0); // Reserva el sitio antes de colocar los datos.
		if (version >= 7) {
			let remainder = version;
			for (let i = 0; i < 12; i++) remainder = (remainder << 1) ^ ((remainder >>> 11) * 0x1f25);
			const bits = (version << 12) | remainder;
			for (let i = 0; i < 18; i++) {
				const isDark = ((bits >>> i) & 1) === 1;
				const a = size - 11 + (i % 3);
				const b = Math.floor(i / 3);
				set(a, b, isDark); set(b, a, isDark);
			}
		}

		const data = codewords(bytes, version);
		let index = 0;
		for (let right = size - 1; right >= 1; right -= 2) {
			if (right === 6) right = 5;
			for (let vertical = 0; vertical < size; vertical++) {
				for (let j = 0; j < 2; j++) {
					const x = right - j;
					const y = ((right + 1) & 2) === 0 ? size - 1 - vertical : vertical;
					if (!fixed[y][x] && index < data.length * 8) {
						modules[y][x] = ((data[index >>> 3] >>> (7 - (index & 7))) & 1) === 1;
						index++;
					}
				}
			}
		}

		const apply = (mask) => {
			for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fixed[y][x] && MASKS[mask](x, y)) modules[y][x] = !modules[y][x];
		};
		let mask = options && Number.isInteger(options.mask) ? options.mask : -1;
		if (mask < 0 || mask > 7) {
			let best = Infinity;
			for (let candidate = 0; candidate < 8; candidate++) {
				apply(candidate);
				formatBits(candidate);
				const score = penalty(modules);
				if (score < best) { best = score; mask = candidate; }
				apply(candidate);
			}
		}
		apply(mask);
		formatBits(mask);
		return { version, mask, size, modules };
	}

	/** El código como SVG, con el margen claro que necesitan los lectores. */
	function svg(text, options) {
		const { size, modules } = matrix(text, options);
		const margin = 4;
		let path = '';
		modules.forEach((row, y) => row.forEach((isDark, x) => { if (isDark) path += `M${x + margin},${y + margin}h1v1h-1z`; }));
		const side = size + margin * 2;
		return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}" shape-rendering="crispEdges" role="img">`
			+ `<rect width="${side}" height="${side}" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
	}

	global.XestandoQr = Object.freeze({ matrix, svg });
})(typeof window === 'undefined' ? globalThis : window);
