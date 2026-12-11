import test from 'node:test';
import assert from 'node:assert/strict';
import {
  enforceFourColorPalette,
  extractColorsFromText,
  getContrastTextColor,
  parseBrandDocument,
} from './brandParser';
import { buildDefaultPostsForBrand, DEFAULT_BRAND_CONFIG } from './presets';
import {
  getDimensionsForAspect,
  movePostLayer,
  randomizeCampaignConfig,
  renderPostToSvg,
  resolveCardTheme,
  wrapTextLines,
} from './svgEngine';
import type { AttachedAsset } from '../types/campaign';

test('resolveCardTheme uses #DFD0B8 light sand background and crisp #222831 ink for ColorHunt palette', () => {
  const brand = {
    ...DEFAULT_BRAND_CONFIG,
    palette: ['#393E46', '#948979', '#DFD0B8', '#222831'] as [string, string, string, string],
  };
  const lightTheme = resolveCardTheme(brand, 'light');
  assert.equal(lightTheme.bg, '#DFD0B8');
  assert.equal(lightTheme.text, '#222831');
  const darkTheme = resolveCardTheme(brand, 'dark');
  assert.equal(darkTheme.bg, '#222831');
  assert.equal(darkTheme.text, '#FFFFFF');
});

test('extractColorsFromText caps extracted colors at 4 unique hex values', () => {
  const doc = `
    Brand colors: #0077ff, #22ff66, #f4f8ff, #0b1220, #ff0099, #123456
    rgb(10, 20, 30)
  `;
  const colors = extractColorsFromText(doc);
  assert.equal(colors.length, 4);
  assert.deepEqual(colors, ['#0077FF', '#22FF66', '#F4F8FF', '#0B1220']);
});

test('parseBrandDocument extracts brand metadata, fonts, colors, and sample headlines', () => {
  const doc = `
    # Solara Mobile
    Tagline: Pure Speed In Titanium
    Website: https://solara.io
    Handle: @solaramobile
    --primary: #155EEF;
    --accent: #FACC15;
    --surface: #F7F7F5;
    --ink: #111214;
    font-family: 'Bricolage Grotesque', sans-serif;

    - Shoot 48MP RAW Anywhere
    - Two-Day Battery Life
    - Aerospace Grade Frame
  `;
  const parsed = parseBrandDocument(doc, 'brand.md');
  assert.equal(parsed.brandName, 'Solara Mobile');
  assert.equal(parsed.website, 'solara.io');
  assert.equal(parsed.handle, '@solaramobile');
  assert.equal(parsed.colors.length, 4);
  assert.ok(parsed.fonts.includes('Bricolage Grotesque'));
  assert.equal(parsed.sampleHeadlines.length, 3);
});

test('enforceFourColorPalette always returns 4 valid hex colors', () => {
  const palette = enforceFourColorPalette(['#ff6b00', '#111113']);
  assert.equal(palette.length, 4);
  assert.equal(palette[0], '#FF6B00');
});

test('getContrastTextColor chooses high-contrast ink for light and dark surfaces', () => {
  assert.equal(getContrastTextColor('#0B1220'), '#FFFFFF');
  assert.equal(getContrastTextColor('#F8FAFC'), '#0F1115');
});

test('buildDefaultPostsForBrand builds 3 to 6 consistent posts', () => {
  const posts6 = buildDefaultPostsForBrand({ ...DEFAULT_BRAND_CONFIG, postCount: 6 });
  assert.equal(posts6.length, 6);
  assert.equal(posts6[0].layers.length, 8);
  const posts3 = buildDefaultPostsForBrand({ ...DEFAULT_BRAND_CONFIG, postCount: 3 });
  assert.equal(posts3.length, 3);
});

test('renderPostToSvg outputs valid layered SVG with editable text, blurred backdrop, and layer visibility', () => {
  const posts = buildDefaultPostsForBrand(DEFAULT_BRAND_CONFIG);
  const productPng: AttachedAsset = {
    id: 'asset-phone',
    name: 'phone.png',
    kind: 'product',
    dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    blurBackground: true,
    blurRadius: 28,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
  };
  const post = { ...posts[0], productAssetId: productPng.id };
  const svg = renderPostToSvg(post, DEFAULT_BRAND_CONFIG, [productPng]);

  assert.ok(svg.startsWith('<svg '));
  assert.ok(svg.includes('data-layer-id="headline-group"'));
  assert.ok(svg.includes('data-layer-id="product-subject"'));
  assert.ok(svg.includes('feGaussianBlur stdDeviation="28"'));
  assert.ok(svg.includes('data-editable="headlineLine1"'));

  // Hiding footer-bar removes it from rendered SVG
  const hiddenPost = {
    ...post,
    layers: post.layers.map((l) => (l.id === 'footer-bar' ? { ...l, visible: false } : l)),
  };
  const svgWithoutFooter = renderPostToSvg(hiddenPost, DEFAULT_BRAND_CONFIG, [productPng]);
  assert.ok(!svgWithoutFooter.includes('data-layer-id="footer-bar"'));
});

test('movePostLayer swaps z-order cleanly', () => {
  const posts = buildDefaultPostsForBrand(DEFAULT_BRAND_CONFIG);
  const reordered = movePostLayer(posts[0].layers, 'bg-canvas', 'up');
  const bg = reordered.find((l) => l.id === 'bg-canvas');
  assert.equal(bg?.order, 1);
});

test('randomizeCampaignConfig preserves post count while keeping style & palette unified', () => {
  const posts = buildDefaultPostsForBrand({ ...DEFAULT_BRAND_CONFIG, postCount: 5 });
  const result = randomizeCampaignConfig(DEFAULT_BRAND_CONFIG, posts, 42);
  assert.equal(result.posts.length, 5);
  assert.equal(result.brand.palette.length, 4);
});

test('getDimensionsForAspect maps 4:5, 1:1, and 16:9 accurately', () => {
  assert.deepEqual(getDimensionsForAspect('4:5'), { width: 1080, height: 1350 });
  assert.deepEqual(getDimensionsForAspect('1:1'), { width: 1080, height: 1080 });
  assert.deepEqual(getDimensionsForAspect('16:9'), { width: 1200, height: 675 });
});

test('wrapTextLines wraps subcopy onto 2 clean lines without trailing ellipsis when within budget', () => {
  const shortTwoLine = wrapTextLines(
    'Zero shutter lag across ultra-wide and telephoto lenses.',
    34,
    2,
  );
  assert.equal(shortTwoLine.length, 2);
  assert.ok(!shortTwoLine.join(' ').includes('…'));

  const longOverflow = wrapTextLines(
    'Every single detail of this next generation flagship smartphone delivers studio performance for creators everywhere.',
    28,
    2,
  );
  assert.equal(longOverflow.length, 2);
  assert.ok(longOverflow[1].endsWith('…'));
});
