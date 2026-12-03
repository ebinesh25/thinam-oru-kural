import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildCaption, renderEnglish, renderTamil, W, H } from '../../../scripts/poster.js';
import { fetchKural } from '../../../scripts/poster.js';

export const prerender = false;

const here = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(here, '../../../..');
const fontRoot = join(projectRoot, 'node_modules/@fontsource');
for (const weight of ['400', '700']) {
	GlobalFonts.registerFromPath(join(fontRoot, `noto-serif-tamil/files/noto-serif-tamil-tamil-${weight}-normal.woff2`), 'Noto Serif Tamil');
	GlobalFonts.registerFromPath(join(fontRoot, `noto-serif/files/noto-serif-latin-${weight}-normal.woff2`), 'Noto Serif');
}

function json(body, status = 200) {
	return new Response(JSON.stringify(body), {
		status,
		headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
	});
}

export async function GET({ params, request }) {
	const configuredKey = import.meta.env.POSTER_API_KEY ?? process.env.POSTER_API_KEY;
	if (!configuredKey) return json({ error: 'Poster API is not configured.' }, 503);
	const authorization = request.headers.get('authorization') ?? '';
	const suppliedKey = authorization.startsWith('Bearer ') ? authorization.slice(7) : request.headers.get('x-api-key');
	if (suppliedKey !== configuredKey) return json({ error: 'Unauthorized. Provide a valid API key.' }, 401);

	const number = Number(params.number);
	if (!Number.isInteger(number) || number < 1 || number > 1330) {
		return json({ error: 'Kural number must be an integer from 1 to 1330.' }, 400);
	}

	try {
		const reading = await fetchKural(number);
		const portrait = await loadImage(join(projectRoot, 'public/thiruvalluvar.png'));
		const tamil = createCanvas(W, H);
		const english = createCanvas(W, H);
		await renderTamil(tamil.getContext('2d'), reading, portrait);
		await renderEnglish(english.getContext('2d'), reading, portrait);
		return json({
			number,
			description: buildCaption(reading),
			images: {
				tamil: `data:image/png;base64,${tamil.toBuffer('image/png').toString('base64')}`,
				english: `data:image/png;base64,${english.toBuffer('image/png').toString('base64')}`,
			},
		});
	} catch (error) {
		console.error('Poster generation failed:', error);
		return json({ error: 'Could not generate this poster.' }, 502);
	}
}
