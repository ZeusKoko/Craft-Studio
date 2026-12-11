export type DesignStyleId =
  | 'tekvora-tech'
  | 'sendam-bold'
  | 'smer-editorial'
  | 'ajopro-frame'
  | 'teegar-promo'
  | 'cobalt-contrast';

export type AspectRatioId = '4:5' | '1:1' | '16:9';

export type CardPolarity = 'brand' | 'light' | 'dark';

export type LayoutVariant =
  | 'hero-center'
  | 'split-diagonal'
  | 'lens-closeup'
  | 'feature-stack'
  | 'editorial-quote'
  | 'promo-spotlight';

export type SvgLayerId =
  | 'bg-canvas'
  | 'backdrop-blur'
  | 'brand-header'
  | 'headline-group'
  | 'product-subject'
  | 'object-overlay'
  | 'accent-badges'
  | 'footer-bar';

/** Strictly 4-color brand palette: [primary, accent, canvas, ink] */
export type Palette4 = [string, string, string, string];

export interface SvgLayerMeta {
  id: SvgLayerId;
  name: string;
  visible: boolean;
  order: number;
  colorOverride?: string;
}

export interface AttachedAsset {
  id: string;
  name: string;
  kind: 'product' | 'object';
  dataUrl: string;
  blurBackground: boolean;
  blurRadius: number;
  scale: number;
  offsetX: number;
  offsetY: number;
}

export interface PostContent {
  id: string;
  index: number;
  layoutVariant: LayoutVariant;
  polarity: CardPolarity;
  kicker: string;
  headlineLine1: string;
  headlineLine2: string;
  accentWord: string;
  subcopy: string;
  badges: string[];
  ctaLabel: string;
  productAssetId?: string;
  objectAssetIds: string[];
  layers: SvgLayerMeta[];
}

export interface BrandConfig {
  brandName: string;
  handle: string;
  website: string;
  tagline: string;
  ctaText: string;
  contactPhone: string;
  productName: string;
  productCategory: string;
  displayFont: string;
  bodyFont: string;
  palette: Palette4;
  styleId: DesignStyleId;
  aspectRatio: AspectRatioId;
  postCount: 3 | 4 | 5 | 6;
}

export interface ParsedBrandDoc {
  brandName?: string;
  handle?: string;
  website?: string;
  tagline?: string;
  colors: string[];
  fonts: string[];
  sampleHeadlines: string[];
  warnings: string[];
}

export interface StylePreset {
  id: DesignStyleId;
  name: string;
  inspirationNote: string;
  defaultPalette: Palette4;
  displayFont: string;
  bodyFont: string;
  polarities: CardPolarity[];
  layouts: LayoutVariant[];
}
