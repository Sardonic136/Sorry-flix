import type { Episode, SorryflixManifest } from '../types/sorryflix';

export interface FilenameSuggestion {
  extension: string;
  cleanTitle: string;
  suggestedEpisodeNumber: string | null;
  suggestedCategory: 'main' | 'finale' | 'bts';
  confidenceLabel: string;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return '0:00';
  }
  const total = Math.round(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function parseExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  if (idx === -1 || idx === fileName.length - 1) return '';
  return fileName.slice(idx + 1).toLowerCase();
}

export function suggestEpisodeFromFilename(fileName: string): FilenameSuggestion {
  const extension = parseExtension(fileName);
  const base = fileName.replace(/\.[^/.]+$/, '');
  const lower = base.toLowerCase();

  let suggestedEpisodeNumber: string | null = null;
  let suggestedCategory: 'main' | 'finale' | 'bts' = 'main';
  let confidenceLabel = 'Review suggested slot';

  if (/(bts|blooper|outtake|behind|fail|funny|laugh|mistake)/i.test(lower)) {
    suggestedCategory = 'bts';
    confidenceLabel = 'Matched behind-the-scenes keywords';
  } else if (/(ep[\s_-]*0?1|flower|rose|petal|bouquet)/i.test(lower)) {
    suggestedEpisodeNumber = '01';
    confidenceLabel = 'Matched Episode 01 cue';
  } else if (/(ep[\s_-]*0?2|nature|leaf|leaves|soil|garden|plant)/i.test(lower)) {
    suggestedEpisodeNumber = '02';
    confidenceLabel = 'Matched Episode 02 cue';
  } else if (/(ep[\s_-]*0?3|written|letter|paper|handwrit|note|pen)/i.test(lower)) {
    suggestedEpisodeNumber = '03';
    confidenceLabel = 'Matched Episode 03 cue';
  } else if (/(ep[\s_-]*0?5|heart|speak|talk|direct|sincere)/i.test(lower)) {
    suggestedEpisodeNumber = '05';
    confidenceLabel = 'Matched Episode 05 cue';
  } else if (/(ep[\s_-]*0?6|light|playful|origami|smile|cute|joke)/i.test(lower)) {
    suggestedEpisodeNumber = '06';
    confidenceLabel = 'Matched Episode 06 cue';
  } else if (/(ep[\s_-]*0?7|word|mean|account|honest|reflect)/i.test(lower)) {
    suggestedEpisodeNumber = '07';
    confidenceLabel = 'Matched Episode 07 cue';
  } else if (/(ep[\s_-]*0?8|final|ending|last|close|outro|conclusion)/i.test(lower)) {
    suggestedEpisodeNumber = '08';
    suggestedCategory = 'finale';
    confidenceLabel = 'Matched Episode 08 finale cue';
  }

  const cleaned = base
    .replace(/[_-]+/g, ' ')
    .replace(/\b(ep|episode)\s*\d+\b/gi, '')
    .replace(/\b(final|v\d+|draft|edit|export|1080p|4k|hdr)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  const cleanTitle =
    cleaned.length > 0
      ? cleaned.replace(/\b\w/g, (c) => c.toUpperCase())
      : 'Untitled Clip';

  return {
    extension,
    cleanTitle,
    suggestedEpisodeNumber,
    suggestedCategory,
    confidenceLabel,
  };
}

export function reorderEpisodes(
  episodes: Episode[],
  episodeId: string,
  direction: 'up' | 'down'
): Episode[] {
  const sorted = [...episodes].sort((a, b) => a.order - b.order);
  const index = sorted.findIndex((ep) => ep.id === episodeId);
  if (index === -1) return sorted;

  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= sorted.length) return sorted;

  const swapped = [...sorted];
  const temp = swapped[index];
  swapped[index] = swapped[targetIndex];
  swapped[targetIndex] = temp;

  return swapped.map((ep, i) => ({
    ...ep,
    order: i + 1,
  }));
}

export function computeWatchPercent(positionSec: number, durationSec: number): number {
  if (!Number.isFinite(durationSec) || durationSec <= 0) return 0;
  const pct = (positionSec / durationSec) * 100;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

export interface BtsVisibilitySample {
  id: string;
  intersectionRatio: number;
  centerDistancePx: number;
}

export function selectActiveBtsId(samples: BtsVisibilitySample[]): string | null {
  const eligible = samples.filter((s) => s.intersectionRatio >= 0.38);
  if (eligible.length === 0) return null;

  eligible.sort((a, b) => {
    const ratioDiff = b.intersectionRatio - a.intersectionRatio;
    if (Math.abs(ratioDiff) > 0.12) return ratioDiff;
    return a.centerDistancePx - b.centerDistancePx;
  });

  return eligible[0].id;
}

export function findForbiddenCopyWord(text: string): string | null {
  const match = text.match(/\bfriends?\b/i);
  return match ? match[0] : null;
}

export function validateManifestCopy(manifest: SorryflixManifest): string[] {
  const issues: string[] = [];
  const check = (label: string, value?: string) => {
    if (!value) return;
    const found = findForbiddenCopyWord(value);
    if (found) issues.push(`${label} contains forbidden word "${found}"`);
  };

  check('Hero heading', manifest.hero.heading);
  check('Hero supporting text', manifest.hero.supportingText);

  for (const ep of manifest.episodes) {
    check(`Episode ${ep.number} title`, ep.title);
    check(`Episode ${ep.number} description`, ep.description);
    check(`Episode ${ep.number} note`, ep.longNote);
  }

  for (const bts of manifest.btsEntries) {
    check(`BTS ${bts.order} heading`, bts.heading);
    check(`BTS ${bts.order} description`, bts.description);
  }

  check('Letter salutation', manifest.finalLetter.salutation);
  manifest.finalLetter.paragraphs.forEach((p, idx) =>
    check(`Letter paragraph ${idx + 1}`, p)
  );
  check('Letter closing', manifest.finalLetter.closing);
  check('Letter postscript', manifest.finalLetter.postscript);

  return issues;
}

export function exportManifestJson(manifest: SorryflixManifest): string {
  return JSON.stringify(
    {
      ...manifest,
      updatedAt: new Date().toISOString(),
    },
    null,
    2
  );
}

export function parseImportedManifestJson(
  raw: string
): { ok: true; manifest: SorryflixManifest } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw) as Partial<SorryflixManifest>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Manifest must be a JSON object.' };
    }
    if (!Array.isArray(parsed.episodes) || parsed.episodes.length === 0) {
      return { ok: false, error: 'Manifest must include at least one episode.' };
    }
    if (!parsed.hero || !parsed.finalLetter || !Array.isArray(parsed.btsEntries)) {
      return {
        ok: false,
        error: 'Manifest is missing hero, finalLetter, or btsEntries sections.',
      };
    }
    return {
      ok: true,
      manifest: {
        version: typeof parsed.version === 'number' ? parsed.version : 1,
        updatedAt: new Date().toISOString(),
        hero: parsed.hero,
        episodes: parsed.episodes,
        btsEntries: parsed.btsEntries,
        finalLetter: parsed.finalLetter,
        btsInvitation: parsed.btsInvitation ?? {
          heading: 'Behind the Scenes',
          subtitle: 'The unedited takes, fallen petals, and quiet laughs.',
          note: 'A few honest moments from putting all of this together.',
          ctaLabel: 'Open Behind the Scenes',
        },
      },
    };
  } catch {
    return { ok: false, error: 'Could not parse JSON file.' };
  }
}
