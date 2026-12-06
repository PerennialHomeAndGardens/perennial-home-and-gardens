import { diseaseLabels } from './disease-labels.mjs';
import { corroborateDisease, getDiseaseEvidence, matchDiseasePhoto } from './disease-evidence.mjs';

const DAILY_SCANS = 500;
const MAX_BODY = 8 * 1024 * 1024;
const ORIGINS = new Set(['https://perennialhomeandgardens.com', 'https://www.perennialhomeandgardens.com']);

const referenceHosts = new Set(['bs.plantnet.org', 'd.plantnet.org']);
const referenceLicenses = {
  'cc-by': ['CC BY', 'https://creativecommons.org/licenses/by/4.0/'],
  'cc-by-sa': ['CC BY-SA', 'https://creativecommons.org/licenses/by-sa/4.0/'],
  'cc0': ['CC0', 'https://creativecommons.org/publicdomain/zero/1.0/']
};

function referenceUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && referenceHosts.has(url.hostname) && url.pathname.startsWith('/image/') &&
      !url.username && !url.password && !url.search && !url.hash ? url.href : '';
  } catch {
    return '';
  }
}

function referencePhotos(images) {
  if (!Array.isArray(images)) return [];
  return images.flatMap(({url, license, author, organ}) => {
    const credit = referenceLicenses[license?.toLowerCase()];
    const preview = referenceUrl(url?.m || url?.s);
    if (!credit || !preview || typeof author !== 'string' || !author.trim()) return [];
    return [{url: preview, original: referenceUrl(url?.o), author, organ, license: credit[0], licenseUrl: credit[1]}];
  }).slice(0, 2);
}

export class DailyQuota {
  constructor(state) {
    this.storage = state.storage;
  }

  async fetch() {
    const date = new Date().toISOString().slice(0, 10);
    const allowed = await this.storage.transaction(async transaction => {
      const last = await transaction.get('quota');
      const used = last?.date === date ? last.used : 0;
      if (used >= DAILY_SCANS) return false;
      await transaction.put('quota', {date, used: used + 1});
      return true;
    });
    return new Response(null, {status: allowed ? 204 : 429});
  }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    if (!ORIGINS.has(origin)) return new Response(null, {status: 403});
    const headers = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Vary': 'Origin',
      'Cache-Control': 'no-store'
    };
    const reply = (status, value) => Response.json(value, {status, headers});
    const mode = new URL(request.url).pathname.slice(1);
    if (mode !== 'plant' && mode !== 'disease' && mode !== 'disease-evidence' && mode !== 'disease-photo') {
      return reply(404, {error: 'route'});
    }
    if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers});
    if (request.method !== 'POST') return reply(405, {error: 'method'});
    if (!env.PLANTNET_API_KEY || !env.DAILY_QUOTA) return reply(503, {error: 'unavailable'});

    const length = Number(request.headers.get('Content-Length'));
    if (!length || length > MAX_BODY) return reply(413, {error: 'size'});
    if (!request.headers.get('Content-Type')?.startsWith('multipart/form-data;')) {
      return reply(415, {error: 'format'});
    }
    const form = await request.formData().catch(() => null);
    const photos = form?.getAll('images') ?? [];
    if (!photos.length || photos.length > 4 || !photos.every(photo => photo instanceof File &&
      photo.type === 'image/jpeg' && photo.size && photo.size <= 2 * 1024 * 1024)) {
      return reply(400, {error: 'photos'});
    }
    const isDisease = mode !== 'plant';
    const usesEvidence = mode === 'disease-evidence';
    const photoTrial = mode === 'disease-photo';
    const crop = form.get('plant');
    const labels = diseaseLabels.get(crop);
    if (isDisease && !labels) return reply(400, {error: 'plant'});
    if (photoTrial && (crop !== 'Apple' && crop !== 'Tomato')) return reply(400, {error: 'plant'});
    if (photoTrial && photos.length !== 1) return reply(400, {error: 'photos'});
    const observation = usesEvidence && getDiseaseEvidence(crop, form.get('observation'));
    if (usesEvidence && (!observation || photos.length !== 1)) return reply(400, {error: 'observation'});

    const response = await env.DAILY_QUOTA.getByName('shared-photo-scans').fetch('https://quota.internal/');
    if (response.status === 429) return reply(429, {error: 'daily_limit'});
    if (!response.ok) return reply(503, {error: 'unavailable'});

    const target = new URL(isDisease ? '/v2/diseases/identify' : '/v2/identify/all', 'https://my-api.plantnet.org');
    target.searchParams.set('api-key', env.PLANTNET_API_KEY);
    target.searchParams.set('lang', 'en');
    target.searchParams.set('nb-results', isDisease ? '8' : '3');
    if (!isDisease) target.searchParams.set('include-related-images', 'true');
    const body = new FormData();
    for (const photo of photos) body.append('images', photo, 'plant.jpg');
    if (usesEvidence || photoTrial) body.append('organs', 'leaf');
    let upstream;
    try {
      upstream = await fetch(target, {method: 'POST', body, redirect: 'manual', signal: AbortSignal.timeout(15000)});
    } catch {
      return reply(503, {error: 'unavailable'});
    }
    if (upstream.status === 429) return reply(429, {error: 'daily_limit'});
    if (upstream.status === 404 || upstream.status === 422) return reply(200, {matches: []});
    if (!upstream.ok) return reply(503, {error: 'unavailable'});
    const payload = await upstream.json().catch(() => null);
    if (!Array.isArray(payload?.results)) return reply(503, {error: 'unavailable'});
    if (usesEvidence) return reply(200, {matches: corroborateDisease(payload.results, observation)});
    if (photoTrial) return reply(200, {matches: matchDiseasePhoto(payload.results, crop)});
    const matches = isDisease
      ? payload.results.filter(result => labels.has(result.name) && result.score >= .35)
        .map(result => ({name: labels.get(result.name)}))
      : payload.results.filter(result => result.species?.scientificNameWithoutAuthor && result.score >= .10)
        .map(({species, images}) => {
          const photos = referencePhotos(images);
          return {name: species.commonNames?.[0] ?? '', scientificName: species.scientificNameWithoutAuthor, ...(photos.length ? {photos} : {})};
        });
    return reply(200, {matches: matches.slice(0, 3)});
  }
};
