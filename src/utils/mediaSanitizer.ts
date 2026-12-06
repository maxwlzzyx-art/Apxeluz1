import type { PremiumGame } from '../types/premium';

/**
 * Legacy auto-injected placeholder/stock image signatures that were previously
 * assigned as default values in admin forms, database mappers, and sample seeds.
 */
const LEGACY_PLACEHOLDER_PATTERNS: readonly RegExp[] = [
  /images\.unsplash\.com\/photo-1542751371-adc38448a05e/i,
  /images\.unsplash\.com\/photo-1550745165-9bc0b252726f/i,
  /images\.unsplash\.com\/photo-1579373903781-fd5c0c30c4cd/i,
  /images\.unsplash\.com\/photo-1509198397868-475647b2a1e5/i,
  /images\.unsplash\.com\/photo-1511512578047-dfb367046420/i,
  /images\.unsplash\.com\/photo-1538481199705-c710c4e965fc/i,
  /images\.unsplash\.com\/photo-1500937386664-56d1dfef3854/i,
  /images\.unsplash\.com\/photo-1518709268805-4e9042af9f23/i,
  /(^|\/\/)(via\.)?placeholder\.com\//i,
  /(^|\/\/)picsum\.photos\//i,
];

const LEGACY_SAMPLE_PREMIUM_IDS = new Set([
  'prem-gta-sa',
  'prem-hollow-knight',
  'prem-re4-hd',
]);

const LEGACY_SAMPLE_PREMIUM_SLUGS = new Set([
  'gta-san-andreas-definitive-hd',
  'hollow-knight-voidheart-mobile',
  're4-mobile-remake-hd',
]);

/**
 * Returns true if the URL matches a legacy auto-generated/default placeholder image.
 */
export function isDefaultPlaceholderImageUrl(url?: string | null): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  return LEGACY_PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(trimmed));
}

/**
 * Trims a media URL and strips legacy default placeholder images so only real
 * user-provided images are kept and rendered.
 */
export function sanitizeMediaUrl(url?: string | null): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed || isDefaultPlaceholderImageUrl(trimmed)) return '';
  return trimmed;
}

/**
 * Strips query parameters like `?updatedAt=...` purely for duplicate comparison
 * so an identical banner and screenshot are not shown twice in the gallery strip.
 */
export function normalizeMediaIdentity(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    return `${parsed.origin}${parsed.pathname}`.toLowerCase();
  } catch {
    return trimmed.split('?')[0].split('#')[0].toLowerCase();
  }
}

/**
 * Filters a list of image URLs to unique, valid, non-placeholder URLs.
 */
export function sanitizeMediaList(urls?: readonly (string | null | undefined)[] | null): string[] {
  if (!Array.isArray(urls)) return [];
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of urls) {
    const clean = sanitizeMediaUrl(raw);
    if (!clean) continue;
    const identity = normalizeMediaIdentity(clean);
    if (seen.has(identity)) continue;
    seen.add(identity);
    result.push(clean);
  }

  return result;
}

/**
 * Returns true for old hardcoded sample premium games that shipped with stock Unsplash photos.
 */
export function isLegacySamplePremiumGame(
  game: Pick<PremiumGame, 'id' | 'slug'> | null | undefined
): boolean {
  if (!game) return false;
  if (game.id && LEGACY_SAMPLE_PREMIUM_IDS.has(game.id)) return true;
  if (game.slug && LEGACY_SAMPLE_PREMIUM_SLUGS.has(game.slug.toLowerCase())) return true;
  return false;
}

/**
 * Resolves the real 16:9 banner URL for a premium game.
 * Order: bannerUrl -> coverUrl (when distinct from iconUrl, or sole real cover) -> first screenshot.
 * Never returns a stock/AI placeholder image or stretches a square-only icon into a banner.
 */
export function resolvePremiumBannerUrl(
  game: Pick<PremiumGame, 'bannerUrl' | 'coverUrl' | 'iconUrl' | 'screenshots'>
): string {
  const banner = sanitizeMediaUrl(game.bannerUrl);
  if (banner) return banner;

  const cover = sanitizeMediaUrl(game.coverUrl);
  const icon = sanitizeMediaUrl(game.iconUrl);
  if (cover && (!icon || normalizeMediaIdentity(cover) !== normalizeMediaIdentity(icon))) {
    return cover;
  }

  const shots = sanitizeMediaList(game.screenshots);
  if (shots.length > 0) return shots[0];

  return '';
}

/**
 * Resolves the real 1:1 icon/thumbnail URL for a premium game card and sheet header.
 */
export function resolvePremiumIconUrl(
  game: Pick<PremiumGame, 'iconUrl' | 'coverUrl' | 'bannerUrl'>
): string {
  return (
    sanitizeMediaUrl(game.iconUrl) ||
    sanitizeMediaUrl(game.coverUrl) ||
    sanitizeMediaUrl(game.bannerUrl) ||
    ''
  );
}

/**
 * Builds an ordered, deduplicated list of real 16:9 media slides (banner first, then screenshots)
 * for the premium detail sidepage media stage.
 */
export function buildPremiumMediaGallery(
  game: Pick<PremiumGame, 'bannerUrl' | 'coverUrl' | 'iconUrl' | 'screenshots'>
): string[] {
  const primaryBanner = resolvePremiumBannerUrl(game);
  const shots = sanitizeMediaList(game.screenshots);
  return sanitizeMediaList([primaryBanner, ...shots]);
}

/**
 * Parses raw feature lines submitted by admins (which may include leading bullets
 * like `• Show Roles` or section header lines like `FEATURE VIP`).
 */
export interface ParsedFeatureEntry {
  text: string;
  isHeading: boolean;
}

export function parseFeatureLines(features?: readonly string[] | null): ParsedFeatureEntry[] {
  if (!Array.isArray(features)) return [];
  const entries: ParsedFeatureEntry[] = [];

  for (let i = 0; i < features.length; i++) {
    const raw = (features[i] || '').trim();
    if (!raw) continue;

    const hasBulletPrefix = /^[•\-*▪▸►✓✔→]+\s*/.test(raw);
    const cleaned = raw.replace(/^[•\-*▪▸►✓✔→]+\s*/, '').trim();
    if (!cleaned) continue;

    const looksLikeHeading =
      !hasBulletPrefix &&
      features.length > 1 &&
      i === 0 &&
      /^([A-Z0-9\s/&+-]{3,32}|fitur.*|feature.*):?$/i.test(cleaned) &&
      cleaned === cleaned.toUpperCase() &&
      /^(FEATURE|FITUR)/i.test(cleaned);

    entries.push({
      text: cleaned.replace(/:$/, ''),
      isHeading: looksLikeHeading,
    });
  }

  return entries;
}
