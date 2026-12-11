import type {
  BrandConfig,
  DesignStyleId,
  Palette4,
  PostContent,
  StylePreset,
  SvgLayerMeta,
} from '../types/campaign';

export const DEFAULT_LAYER_ORDER: SvgLayerMeta[] = [
  { id: 'bg-canvas', name: 'Background & Geometry', visible: true, order: 0 },
  { id: 'backdrop-blur', name: 'Blurred Backdrop Halo', visible: true, order: 1 },
  { id: 'brand-header', name: 'Brand Header Chrome', visible: true, order: 2 },
  { id: 'product-subject', name: 'Product Cutout / Device', visible: true, order: 3 },
  { id: 'object-overlay', name: 'Attached Object PNGs', visible: true, order: 4 },
  { id: 'headline-group', name: 'Headline & Subcopy', visible: true, order: 5 },
  { id: 'accent-badges', name: 'Feature Badges & Callouts', visible: true, order: 6 },
  { id: 'footer-bar', name: 'Footer Bar & CTA', visible: true, order: 7 },
];

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'tekvora-tech',
    name: 'Tekvora Tech Drop',
    inspirationNote: 'Electric azure & lime tech grid with oversized tight headlines, device close-ups, and locked footer CTA.',
    defaultPalette: ['#0077FF', '#22FF66', '#F4F8FF', '#0B1220'],
    displayFont: 'Bricolage Grotesque',
    bodyFont: 'Plus Jakarta Sans',
    polarities: ['brand', 'light', 'brand', 'dark', 'brand', 'light'],
    layouts: ['hero-center', 'lens-closeup', 'split-diagonal', 'feature-stack', 'promo-spotlight', 'editorial-quote'],
  },
  {
    id: 'sendam-bold',
    name: 'Sendam Bold Utility',
    inspirationNote: 'High-contrast volt lime & deep charcoal alternating cards with sharp grotesque headlines and domain footer.',
    defaultPalette: ['#C8F31D', '#16171A', '#F4F6EE', '#111214'],
    displayFont: 'Bricolage Grotesque',
    bodyFont: 'Plus Jakarta Sans',
    polarities: ['brand', 'dark', 'brand', 'light', 'dark', 'brand'],
    layouts: ['split-diagonal', 'hero-center', 'feature-stack', 'promo-spotlight', 'lens-closeup', 'editorial-quote'],
  },
  {
    id: 'smer-editorial',
    name: 'SMer Editorial Carousel',
    inspirationNote: 'Deep crimson & warm cream storytelling grid with italic serif accents and consistent Swipe CTA.',
    defaultPalette: ['#B80D14', '#E11D24', '#FAF8EE', '#171414'],
    displayFont: 'Plus Jakarta Sans',
    bodyFont: 'Plus Jakarta Sans',
    polarities: ['brand', 'light', 'dark', 'light', 'brand', 'light'],
    layouts: ['editorial-quote', 'feature-stack', 'hero-center', 'split-diagonal', 'promo-spotlight', 'lens-closeup'],
  },
  {
    id: 'ajopro-frame',
    name: 'Ajopro Violet Frame',
    inspirationNote: 'Rich studio violet gradients with mint highlights, crisp white footer strip, and floating product cards.',
    defaultPalette: ['#4C2889', '#2CE59B', '#F2EEFB', '#1B1130'],
    displayFont: 'Plus Jakarta Sans',
    bodyFont: 'Plus Jakarta Sans',
    polarities: ['brand', 'brand', 'light', 'dark', 'brand', 'light'],
    layouts: ['feature-stack', 'hero-center', 'split-diagonal', 'editorial-quote', 'lens-closeup', 'promo-spotlight'],
  },
  {
    id: 'teegar-promo',
    name: 'Teegar Gadget Promo',
    inspirationNote: 'Tangerine orange, warm cream & obsidian tech promo cards with stacked spec badges and dark order bar.',
    defaultPalette: ['#FF6B00', '#FACC15', '#FAF4EA', '#111113'],
    displayFont: 'Bricolage Grotesque',
    bodyFont: 'Plus Jakarta Sans',
    polarities: ['brand', 'light', 'dark', 'light', 'brand', 'dark'],
    layouts: ['promo-spotlight', 'feature-stack', 'hero-center', 'split-diagonal', 'lens-closeup', 'editorial-quote'],
  },
  {
    id: 'cobalt-contrast',
    name: 'Cobalt Contrast Studio',
    inspirationNote: 'Agency cobalt & stone gray grid combining condensed uppercase display with italic serif kickers.',
    defaultPalette: ['#155EEF', '#FACC15', '#E3E4E8', '#0D0E12'],
    displayFont: 'Oswald',
    bodyFont: 'Plus Jakarta Sans',
    polarities: ['brand', 'light', 'brand', 'light', 'dark', 'brand'],
    layouts: ['hero-center', 'editorial-quote', 'lens-closeup', 'feature-stack', 'split-diagonal', 'promo-spotlight'],
  },
];

export const CURATED_PALETTES: Array<{ name: string; colors: Palette4 }> = [
  { name: 'Slate & Warm Sand', colors: ['#393E46', '#948979', '#DFD0B8', '#222831'] },
  { name: 'Tekvora Azure & Neon', colors: ['#0077FF', '#22FF66', '#F4F8FF', '#0B1220'] },
  { name: 'Sendam Volt & Obsidian', colors: ['#C8F31D', '#141518', '#F4F6EE', '#111214'] },
  { name: 'SMer Crimson & Ivory', colors: ['#B80D14', '#F59E0B', '#FAF8EE', '#171414'] },
  { name: 'Ajopro Violet & Mint', colors: ['#4C2889', '#2CE59B', '#F2EEFB', '#1B1130'] },
  { name: 'Teegar Amber & Charcoal', colors: ['#FF6B00', '#FACC15', '#FAF4EA', '#111113'] },
  { name: 'Cobalt & Warm Stone', colors: ['#155EEF', '#22C55E', '#E3E4E8', '#0D0E12'] },
  { name: 'Forest & Copper', colors: ['#14532D', '#F97316', '#F3F5F0', '#0C1710'] },
];

export const DEFAULT_BRAND_CONFIG: BrandConfig = {
  brandName: 'Tekvora',
  handle: '@tekvora.tech',
  website: 'tekvora.store',
  tagline: 'Flagship Series',
  ctaText: 'Order Now',
  contactPhone: '+1 (800) 555-0194',
  productName: 'AeroPhone X1',
  productCategory: 'Smartphone',
  displayFont: 'Bricolage Grotesque',
  bodyFont: 'Plus Jakarta Sans',
  palette: ['#393E46', '#948979', '#DFD0B8', '#222831'],
  styleId: 'tekvora-tech',
  aspectRatio: '4:5',
  postCount: 4,
};

export function getStylePreset(styleId: DesignStyleId): StylePreset {
  return STYLE_PRESETS.find((s) => s.id === styleId) ?? STYLE_PRESETS[0];
}

export function buildDefaultPostsForBrand(
  brand: BrandConfig,
  productAssetIds: string[] = [],
  objectAssetIds: string[] = [],
  seedOffset = 0,
): PostContent[] {
  const preset = getStylePreset(brand.styleId);
  const product = brand.productName.trim() || 'AeroPhone X1';
  const count = brand.postCount;

  const angleTemplates = [
    {
      kicker: `${brand.tagline || 'New Arrival'}`,
      headlineLine1: 'Power Your',
      headlineLine2: 'Perspective',
      accentWord: 'Power',
      subcopy: `Meet ${product} — flagship speed and aerospace titanium in one hand.`,
      badges: ['A18 Neural Chip', '120Hz OLED', 'All-Day Battery'],
    },
    {
      kicker: 'Precision Optics',
      headlineLine1: 'Every Lens',
      headlineLine2: 'Tells a Story',
      accentWord: 'Lens',
      subcopy: `Capture razor-sharp 48MP low-light portraits with ${product}.`,
      badges: ['48MP ProRAW', '5x Optical Zoom', 'Night Mode'],
    },
    {
      kicker: 'Built For Speed',
      headlineLine1: 'Sleek Form.',
      headlineLine2: 'Zero Lag.',
      accentWord: 'Zero Lag.',
      subcopy: `Render, game, and shoot 4K60 HDR without thermal throttling.`,
      badges: ['Wi-Fi 7 Ready', 'Vapor Cooled', '256GB NVMe'],
    },
    {
      kicker: 'Daily Ergonomics',
      headlineLine1: 'All Power',
      headlineLine2: 'In One Hand',
      accentWord: 'Power',
      subcopy: `Ultra-thin 7.4mm bezel profile designed for creators on the move.`,
      badges: ['178g Featherlight', 'IP68 Sealed', 'MagCharge'],
    },
    {
      kicker: 'Limited Drop Offer',
      headlineLine1: 'Trade Up',
      headlineLine2: 'Save 30% Today',
      accentWord: 'Save 30%',
      subcopy: `Instant trade-in credit and same-day dispatch on ${product}.`,
      badges: ['Free Express Ship', '2-Yr Care', '0% Split Pay'],
    },
    {
      kicker: 'Verified Creators',
      headlineLine1: 'Trusted By',
      headlineLine2: '40,000+ Makers',
      accentWord: '40,000+',
      subcopy: `Switch to ${brand.brandName} and shoot studio-grade content anywhere.`,
      badges: ['4.9★ Rated', 'Creator Kit', 'In Stock Now'],
    },
  ];

  const posts: PostContent[] = [];
  for (let i = 0; i < count; i++) {
    const template = angleTemplates[(i + seedOffset) % angleTemplates.length];
    const layoutVariant = preset.layouts[(i + seedOffset) % preset.layouts.length];
    const polarity = preset.polarities[(i + seedOffset) % preset.polarities.length];

    const assignedProduct =
      productAssetIds.length > 0 ? productAssetIds[i % productAssetIds.length] : undefined;
    const assignedObjects =
      objectAssetIds.length > 0 ? [objectAssetIds[i % objectAssetIds.length]] : [];

    posts.push({
      id: `post-${i + 1}`,
      index: i,
      layoutVariant,
      polarity,
      kicker: template.kicker,
      headlineLine1: template.headlineLine1,
      headlineLine2: template.headlineLine2,
      accentWord: template.accentWord,
      subcopy: template.subcopy,
      badges: [...template.badges],
      ctaLabel: brand.ctaText || 'Order Now',
      productAssetId: assignedProduct,
      objectAssetIds: assignedObjects,
      layers: DEFAULT_LAYER_ORDER.map((l) => ({ ...l })),
    });
  }

  return posts;
}
