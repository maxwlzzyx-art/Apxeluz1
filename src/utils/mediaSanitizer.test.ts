import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isDefaultPlaceholderImageUrl,
  sanitizeMediaUrl,
  sanitizeMediaList,
  isLegacySamplePremiumGame,
  resolvePremiumBannerUrl,
  resolvePremiumIconUrl,
  buildPremiumMediaGallery,
  parseFeatureLines,
} from './mediaSanitizer';

test('isDefaultPlaceholderImageUrl detects legacy injected Unsplash placeholder URLs', () => {
  assert.equal(
    isDefaultPlaceholderImageUrl(
      'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80'
    ),
    true
  );
  assert.equal(
    isDefaultPlaceholderImageUrl(
      'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=800&q=80'
    ),
    true
  );
  assert.equal(
    isDefaultPlaceholderImageUrl(
      'https://ik.imagekit.io/isiwsywo2/Proyek%20Baru%205.png'
    ),
    false
  );
  assert.equal(
    isDefaultPlaceholderImageUrl(
      'https://cdn.phototourl.com/anon/2026-11-15-c97cf4ec.png'
    ),
    false
  );
});

test('resolvePremiumBannerUrl skips stuck default Unsplash banner and uses real coverUrl', () => {
  const banner = resolvePremiumBannerUrl({
    iconUrl: 'https://ik.imagekit.io/isiwsywo2/icon.webp',
    coverUrl: 'https://ik.imagekit.io/isiwsywo2/real-banner.png',
    bannerUrl:
      'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80',
    screenshots: ['https://ik.imagekit.io/isiwsywo2/shot-1.webp'],
  });
  assert.equal(banner, 'https://ik.imagekit.io/isiwsywo2/real-banner.png');
});

test('resolvePremiumBannerUrl prefers real bannerUrl over coverUrl when set', () => {
  const banner = resolvePremiumBannerUrl({
    iconUrl: 'https://ik.imagekit.io/isiwsywo2/icon.webp',
    coverUrl: 'https://ik.imagekit.io/isiwsywo2/cover.png',
    bannerUrl: 'https://ik.imagekit.io/isiwsywo2/dedicated-banner.png',
    screenshots: [],
  });
  assert.equal(banner, 'https://ik.imagekit.io/isiwsywo2/dedicated-banner.png');
});

test('resolvePremiumBannerUrl returns empty string rather than stretching sole square icon or returning placeholder', () => {
  const banner = resolvePremiumBannerUrl({
    iconUrl: 'https://ik.imagekit.io/isiwsywo2/icon.webp',
    coverUrl: 'https://ik.imagekit.io/isiwsywo2/icon.webp',
    bannerUrl:
      'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80',
    screenshots: [],
  });
  assert.equal(banner, '');
});

test('buildPremiumMediaGallery deduplicates identical URLs ignoring updatedAt query params', () => {
  const gallery = buildPremiumMediaGallery({
    iconUrl: 'https://ik.imagekit.io/isiwsywo2/icon.webp',
    coverUrl: 'https://ik.imagekit.io/isiwsywo2/banner.png',
    bannerUrl:
      'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80',
    screenshots: [
      'https://ik.imagekit.io/isiwsywo2/banner.png?updatedAt=1793636225582',
      'https://ik.imagekit.io/isiwsywo2/shot1.webp?updatedAt=123',
      'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=800&q=80',
    ],
  });
  assert.deepEqual(gallery, [
    'https://ik.imagekit.io/isiwsywo2/banner.png',
    'https://ik.imagekit.io/isiwsywo2/shot1.webp?updatedAt=123',
  ]);
});

test('resolvePremiumIconUrl ignores placeholder defaults and falls back cleanly', () => {
  assert.equal(
    resolvePremiumIconUrl({
      iconUrl: '',
      coverUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800',
      bannerUrl: 'https://ik.imagekit.io/isiwsywo2/real-banner.png',
    }),
    'https://ik.imagekit.io/isiwsywo2/real-banner.png'
  );
  assert.equal(
    resolvePremiumIconUrl({
      iconUrl: '',
      coverUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800',
      bannerUrl: '',
    }),
    ''
  );
});

test('sanitizeMediaUrl and sanitizeMediaList remove empty and placeholder entries', () => {
  assert.equal(sanitizeMediaUrl('  '), '');
  assert.equal(
    sanitizeMediaUrl('https://via.placeholder.com/800x450'),
    ''
  );
  assert.deepEqual(
    sanitizeMediaList([
      'https://ik.imagekit.io/a/1.png',
      'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800',
      'https://ik.imagekit.io/a/1.png?updatedAt=999',
      'https://ik.imagekit.io/a/2.png',
    ]),
    ['https://ik.imagekit.io/a/1.png', 'https://ik.imagekit.io/a/2.png']
  );
});

test('isLegacySamplePremiumGame flags legacy seeded sample records only', () => {
  assert.equal(isLegacySamplePremiumGame({ id: 'prem-gta-sa', slug: 'gta-san-andreas-definitive-hd' }), true);
  assert.equal(isLegacySamplePremiumGame({ id: '187cc627-6f26-4d4f-a1d7-37ea6dded1f7', slug: 'super-sus-vip' }), false);
});

test('parseFeatureLines strips leading bullet symbols and detects FEATURE header lines', () => {
  const parsed = parseFeatureLines([
    'FEATURE VIP',
    '• Show Roles',
    '- Unlimited Gold Star',
    'Aim Control',
  ]);
  assert.deepEqual(parsed, [
    { text: 'FEATURE VIP', isHeading: true },
    { text: 'Show Roles', isHeading: false },
    { text: 'Unlimited Gold Star', isHeading: false },
    { text: 'Aim Control', isHeading: false },
  ]);
});
