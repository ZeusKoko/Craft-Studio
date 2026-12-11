import type {
  AspectRatioId,
  AttachedAsset,
  BrandConfig,
  CardPolarity,
  LayoutVariant,
  PostContent,
  SvgLayerId,
  SvgLayerMeta,
} from '../types/campaign';
import { getContrastTextColor, hexToLuminance } from './brandParser';
import { CURATED_PALETTES, getStylePreset, STYLE_PRESETS } from './presets';

export function getDimensionsForAspect(aspect: AspectRatioId): { width: number; height: number } {
  switch (aspect) {
    case '1:1':
      return { width: 1080, height: 1080 };
    case '16:9':
      return { width: 1200, height: 675 };
    case '4:5':
    default:
      return { width: 1080, height: 1350 };
  }
}

export function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Wraps copy cleanly on word boundaries across at most `maxLines` lines,
 * adding an ellipsis only if the copy exceeds the total line budget.
 */
export function wrapTextLines(
  text: string,
  maxCharsPerLine: number,
  maxLines: number = 2,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];

  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine || !current) {
      current = candidate;
    } else {
      lines.push(current);
      if (lines.length === maxLines) {
        const lastIdx = lines.length - 1;
        const base = lines[lastIdx].slice(0, Math.max(1, maxCharsPerLine - 1)).trimEnd();
        lines[lastIdx] = `${base}…`;
        return lines;
      }
      current = word;
    }
  }

  if (current) {
    if (lines.length < maxLines) {
      lines.push(current);
    } else {
      const lastIdx = lines.length - 1;
      const base = lines[lastIdx].slice(0, Math.max(1, maxCharsPerLine - 1)).trimEnd();
      lines[lastIdx] = `${base}…`;
    }
  }

  return lines;
}

interface ResolvedCardTheme {
  bg: string;
  bgSecondary: string;
  text: string;
  mutedText: string;
  accent: string;
  surface: string;
  footerBg: string;
  footerText: string;
  ctaBg: string;
  ctaText: string;
}

export function resolveCardTheme(brand: BrandConfig, polarity: CardPolarity): ResolvedCardTheme {
  const [primary, accent, canvas, ink] = brand.palette;

  if (polarity === 'brand') {
    const lum = hexToLuminance(primary);
    const isLightPrimary = lum > 0.38;
    const text = isLightPrimary ? ink : '#FFFFFF';
    const footerBg = isLightPrimary ? ink : canvas;
    const footerText = isLightPrimary ? '#FFFFFF' : ink;
    const accentLum = hexToLuminance(accent);
    const canvasLum = hexToLuminance(canvas);
    const resolvedAccent = isLightPrimary
      ? accentLum < 0.35
        ? accent
        : ink
      : accentLum > 0.3
        ? accent
        : canvasLum > 0.4
          ? canvas
          : '#FFFFFF';

    return {
      bg: primary,
      bgSecondary: accent,
      text,
      mutedText: isLightPrimary ? 'rgba(15,17,21,0.78)' : 'rgba(255,255,255,0.86)',
      accent: resolvedAccent,
      surface: isLightPrimary ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.14)',
      footerBg,
      footerText,
      ctaBg: primary,
      ctaText: isLightPrimary ? ink : '#FFFFFF',
    };
  }

  if (polarity === 'dark') {
    const bg = hexToLuminance(ink) < 0.25 ? ink : '#111216';
    const darkSurface = hexToLuminance(primary) < 0.22 ? primary : '#2E333B';
    return {
      bg,
      bgSecondary: primary,
      text: '#FFFFFF',
      mutedText: 'rgba(255,255,255,0.82)',
      accent: hexToLuminance(accent) > 0.24 ? accent : canvas,
      surface: 'rgba(255,255,255,0.1)',
      footerBg: darkSurface,
      footerText: '#FFFFFF',
      ctaBg: hexToLuminance(accent) > 0.2 ? accent : canvas,
      ctaText: getContrastTextColor(
        hexToLuminance(accent) > 0.2 ? accent : canvas,
        '#FFFFFF',
        bg,
      ),
    };
  }

  // 'light' polarity
  const lightBg = hexToLuminance(canvas) > 0.45 ? canvas : '#F5F6F8';
  const darkInk = hexToLuminance(ink) < 0.3 ? ink : '#0F1115';
  return {
    bg: lightBg,
    bgSecondary: primary,
    text: darkInk,
    mutedText: 'rgba(15,17,21,0.74)',
    accent: primary,
    surface: 'rgba(15,17,21,0.07)',
    footerBg: darkInk,
    footerText: '#FFFFFF',
    ctaBg: accent,
    ctaText: getContrastTextColor(accent, '#FFFFFF', darkInk),
  };
}

function renderHeadlineWithAccent(
  text: string,
  accentWord: string,
  baseFill: string,
  accentFill: string,
  editableKey: 'headlineLine1' | 'headlineLine2',
): string {
  const safeText = escapeXml(text);
  const safeAccent = accentWord.trim();
  if (!safeAccent) return safeText;
  const idx = text.toLowerCase().indexOf(safeAccent.toLowerCase());
  if (idx === -1) return safeText;

  const before = escapeXml(text.slice(0, idx));
  const match = escapeXml(text.slice(idx, idx + safeAccent.length));
  const after = escapeXml(text.slice(idx + safeAccent.length));
  return `${before}<tspan fill="${accentFill}" data-editable="${editableKey}">${match}</tspan>${after}`;
}

function renderVectorDevice(
  variant: LayoutVariant,
  x: number,
  y: number,
  w: number,
  h: number,
  theme: ResolvedCardTheme,
  brand: BrandConfig,
): string {
  const productLabel = escapeXml(brand.productName || 'AeroPhone X1');
  if (variant === 'lens-closeup') {
    // Macro camera island inspired by Tekvora grid center tile
    const cx = x + w * 0.5;
    const cy = y + h * 0.52;
    const frameW = Math.min(w * 0.84, 520);
    const frameH = Math.min(h * 0.88, 560);
    const fx = cx - frameW * 0.5;
    const fy = cy - frameH * 0.5;
    return `
      <g filter="url(#subject-shadow-${escapeXml(brand.styleId)})">
        <rect x="${fx}" y="${fy}" width="${frameW}" height="${frameH}" rx="64" fill="#181B22" stroke="rgba(255,255,255,0.22)" stroke-width="4" />
        <rect x="${fx + 22}" y="${fy + 22}" width="${frameW - 44}" height="${frameH - 44}" rx="48" fill="#0F1116" stroke="rgba(255,255,255,0.1)" stroke-width="2" />
        <circle cx="${fx + frameW * 0.34}" cy="${fy + frameH * 0.32}" r="${frameW * 0.17}" fill="#08090C" stroke="#374151" stroke-width="8" />
        <circle cx="${fx + frameW * 0.34}" cy="${fy + frameH * 0.32}" r="${frameW * 0.1}" fill="#1E3A8A" opacity="0.85" />
        <circle cx="${fx + frameW * 0.32}" cy="${fy + frameH * 0.3}" r="${frameW * 0.03}" fill="#93C5FD" opacity="0.9" />
        <circle cx="${fx + frameW * 0.34}" cy="${fy + frameH * 0.68}" r="${frameW * 0.17}" fill="#08090C" stroke="#374151" stroke-width="8" />
        <circle cx="${fx + frameW * 0.34}" cy="${fy + frameH * 0.68}" r="${frameW * 0.1}" fill="#0F172A" />
        <circle cx="${fx + frameW * 0.32}" cy="${fy + frameH * 0.66}" r="${frameW * 0.03}" fill="#60A5FA" opacity="0.8" />
        <circle cx="${fx + frameW * 0.69}" cy="${fy + frameH * 0.5}" r="${frameW * 0.16}" fill="#08090C" stroke="#4B5563" stroke-width="8" />
        <circle cx="${fx + frameW * 0.69}" cy="${fy + frameH * 0.5}" r="${frameW * 0.09}" fill="${theme.accent}" opacity="0.35" />
        <circle cx="${fx + frameW * 0.69}" cy="${fy + frameH * 0.24}" r="18" fill="#FEF08A" />
      </g>
    `;
  }

  // Sleek flagship smartphone vector mockup (angled or centered depending on variant)
  const angle = variant === 'split-diagonal' ? -11 : variant === 'promo-spotlight' ? 8 : 0;
  const phoneW = Math.min(w * 0.58, 340);
  const phoneH = Math.min(h * 0.9, 640);
  const px = x + (w - phoneW) / 2;
  const py = y + (h - phoneH) / 2;
  const cx = px + phoneW / 2;
  const cy = py + phoneH / 2;

  return `
    <g transform="rotate(${angle} ${cx} ${cy})" filter="url(#subject-shadow-${escapeXml(brand.styleId)})">
      <rect x="${px}" y="${py}" width="${phoneW}" height="${phoneH}" rx="46" fill="#0D0F14" stroke="rgba(255,255,255,0.28)" stroke-width="4" />
      <rect x="${px + 14}" y="${py + 14}" width="${phoneW - 28}" height="${phoneH - 28}" rx="34" fill="#161B26" />
      <rect x="${px + 18}" y="${py + 18}" width="${phoneW - 36}" height="${phoneH - 36}" rx="30" fill="url(#screen-grad-${escapeXml(brand.styleId)})" />
      <rect x="${cx - 46}" y="${py + 28}" width="92" height="22" rx="11" fill="#090A0D" />
      <circle cx="${cx + 26}" cy="${py + 39}" r="5" fill="#1D4ED8" />
      <text x="${cx}" y="${py + phoneH * 0.42}" text-anchor="middle" fill="#FFFFFF" font-family="${escapeXml(brand.displayFont)}, sans-serif" font-weight="800" font-size="30">${productLabel}</text>
      <text x="${cx}" y="${py + phoneH * 0.49}" text-anchor="middle" fill="rgba(255,255,255,0.8)" font-family="${escapeXml(brand.bodyFont)}, sans-serif" font-weight="500" font-size="16">${escapeXml(brand.brandName)} Edition</text>
      <rect x="${px + 42}" y="${py + phoneH * 0.58}" width="${phoneW - 84}" height="64" rx="16" fill="rgba(255,255,255,0.16)" />
      <circle cx="${px + 72}" cy="${py + phoneH * 0.58 + 32}" r="14" fill="${theme.accent}" />
      <rect x="${px + 98}" y="${py + phoneH * 0.58 + 18}" width="${phoneW - 158}" height="10" rx="5" fill="#FFFFFF" opacity="0.88" />
      <rect x="${px + 98}" y="${py + phoneH * 0.58 + 36}" width="${(phoneW - 158) * 0.65}" height="8" rx="4" fill="#FFFFFF" opacity="0.52" />
      <rect x="${cx - 56}" y="${py + phoneH - 34}" width="112" height="6" rx="3" fill="rgba(255,255,255,0.65)" />
    </g>
  `;
}

export function renderPostToSvg(
  post: PostContent,
  brand: BrandConfig,
  assets: AttachedAsset[],
): string {
  const { width, height } = getDimensionsForAspect(brand.aspectRatio);
  const isWide = brand.aspectRatio === '16:9';
  const theme = resolveCardTheme(brand, post.polarity);
  const uid = `${brand.styleId}-${post.id}`.replace(/[^a-zA-Z0-9_-]/g, '');

  const productAsset = post.productAssetId
    ? assets.find((a) => a.id === post.productAssetId)
    : assets.find((a) => a.kind === 'product');

  const objectAssets = post.objectAssetIds
    .map((id) => assets.find((a) => a.id === id))
    .filter((a): a is AttachedAsset => Boolean(a));

  const layerColor = (id: SvgLayerId): string | undefined =>
    post.layers.find((l) => l.id === id)?.colorOverride;

  const bgFill = layerColor('bg-canvas') || theme.bg;
  const headlineBaseFill = layerColor('headline-group') || theme.text;
  const badgeFill = layerColor('accent-badges') || theme.accent;
  const footerBgOverride = layerColor('footer-bar') || theme.footerBg;
  const brandHeaderColor = layerColor('brand-header') || theme.text;

  // Layout geometry calculation
  const padX = isWide ? 64 : 68;
  const headerY = isWide ? 56 : 72;
  const footerH = isWide ? 76 : 108;
  const footerY = height - footerH - (brand.styleId === 'smer-editorial' ? 28 : 24);

  const subjectBox = isWide
    ? { x: width * 0.54, y: 88, w: width * 0.4, h: height - footerH - 118 }
    : post.layoutVariant === 'editorial-quote'
      ? { x: width * 0.24, y: height * 0.41, w: width * 0.52, h: height * 0.41 }
      : post.layoutVariant === 'split-diagonal'
        ? { x: width * 0.43, y: height * 0.34, w: width * 0.51, h: height * 0.49 }
        : post.layoutVariant === 'feature-stack'
          ? { x: width * 0.4, y: height * 0.34, w: width * 0.53, h: height * 0.49 }
          : { x: width * 0.22, y: height * 0.35, w: width * 0.56, h: height * 0.48 };

  const headlineStartX =
    !isWide && (post.layoutVariant === 'hero-center' || post.layoutVariant === 'editorial-quote')
      ? width / 2
      : padX;
  const headlineAnchor =
    !isWide && (post.layoutVariant === 'hero-center' || post.layoutVariant === 'editorial-quote')
      ? 'middle'
      : 'start';
  const headlineY = isWide ? 162 : 206;
  const headlineSize = isWide ? 64 : 80;
  const kickerSize = isWide ? 22 : 25;

  // Render each semantic <g> layer builder
  const renderers: Record<SvgLayerId, () => string> = {
    'bg-canvas': () => {
      const waveSplit =
        brand.styleId === 'ajopro-frame' || brand.styleId === 'teegar-promo' || post.layoutVariant === 'split-diagonal'
          ? `<path d="M 0 ${height * 0.62} Q ${width * 0.45} ${height * 0.48} ${width} ${height * 0.68} L ${width} ${height} L 0 ${height} Z" fill="${theme.bgSecondary}" opacity="0.16" />`
          : '';
      const subtleGrid =
        brand.styleId === 'cobalt-contrast'
          ? `<g opacity="0.08" stroke="${theme.text}" stroke-width="1.5">
              <line x1="${width * 0.33}" y1="0" x2="${width * 0.33}" y2="${height}" />
              <line x1="${width * 0.66}" y1="0" x2="${width * 0.66}" y2="${height}" />
              <line x1="0" y1="${height * 0.5}" x2="${width}" y2="${height * 0.5}" />
            </g>`
          : '';
      return `
        <g id="layer-bg-canvas" data-layer-id="bg-canvas" data-layer-name="Background &amp; Geometry">
          <rect width="${width}" height="${height}" fill="${bgFill}" />
          <radialGradient id="ambient-glow-${uid}" cx="70%" cy="48%" r="65%">
            <stop offset="0%" stop-color="${theme.accent}" stop-opacity="0.22" />
            <stop offset="100%" stop-color="${bgFill}" stop-opacity="0" />
          </radialGradient>
          <rect width="${width}" height="${height}" fill="url(#ambient-glow-${uid})" />
          ${waveSplit}
          ${subtleGrid}
        </g>
      `;
    },

    'backdrop-blur': () => {
      const haloColor = layerColor('backdrop-blur') || theme.accent;
      const cx = subjectBox.x + subjectBox.w * 0.5;
      const cy = subjectBox.y + subjectBox.h * 0.5;

      const blurredImage =
        productAsset && productAsset.blurBackground
          ? `<image href="${escapeXml(productAsset.dataUrl)}" x="${subjectBox.x - 45}" y="${subjectBox.y - 45}" width="${subjectBox.w + 90}" height="${subjectBox.h + 90}" preserveAspectRatio="xMidYMid meet" filter="url(#backdrop-blur-filter-${uid})" opacity="0.62" />`
          : '';

      return `
        <g id="layer-backdrop-blur" data-layer-id="backdrop-blur" data-layer-name="Blurred Backdrop Halo">
          <ellipse cx="${cx}" cy="${cy}" rx="${subjectBox.w * 0.56}" ry="${subjectBox.h * 0.48}" fill="${haloColor}" opacity="0.24" filter="url(#backdrop-blur-filter-${uid})" />
          ${blurredImage}
          <ellipse cx="${cx}" cy="${subjectBox.y + subjectBox.h * 0.94}" rx="${subjectBox.w * 0.36}" ry="24" fill="#000000" opacity="0.26" filter="url(#floor-shadow-${uid})" />
        </g>
      `;
    },

    'brand-header': () => {
      const brandLabel = escapeXml(brand.brandName || 'Tekvora');
      const handleLabel = escapeXml(brand.handle || '@tekvora.tech');
      return `
        <g id="layer-brand-header" data-layer-id="brand-header" data-layer-name="Brand Header Chrome">
          <rect x="${padX}" y="${headerY - 22}" width="32" height="32" rx="8" fill="${theme.accent}" />
          <path d="M ${padX + 9} ${headerY - 6} L ${padX + 16} ${headerY - 13} L ${padX + 23} ${headerY - 6} L ${padX + 16} ${headerY + 1} Z" fill="${getContrastTextColor(theme.accent)}" />
          <text x="${padX + 44}" y="${headerY + 2}" fill="${brandHeaderColor}" font-family="${escapeXml(brand.displayFont)}, sans-serif" font-weight="800" font-size="28" letter-spacing="-0.02em" data-editable="brandName">${brandLabel}</text>
          <text x="${width - padX}" y="${headerY + 1}" text-anchor="end" fill="${brandHeaderColor}" opacity="0.86" font-family="${escapeXml(brand.bodyFont)}, sans-serif" font-weight="600" font-size="21" data-editable="handle">${handleLabel}</text>
        </g>
      `;
    },

    'product-subject': () => {
      if (productAsset) {
        const variantScale = post.layoutVariant === 'lens-closeup' ? 1.12 : 1;
        const scale = (productAsset.scale || 1) * variantScale;
        const sw = subjectBox.w * scale;
        const sh = subjectBox.h * scale;
        const sx = subjectBox.x + (subjectBox.w - sw) / 2 + (productAsset.offsetX || 0);
        const sy = subjectBox.y + (subjectBox.h - sh) / 2 + (productAsset.offsetY || 0);
        const cx = sx + sw / 2;
        const cy = sy + sh / 2;
        const angle =
          post.layoutVariant === 'split-diagonal'
            ? -9
            : post.layoutVariant === 'promo-spotlight'
              ? 7
              : 0;
        const transformAttr = angle !== 0 ? ` transform="rotate(${angle} ${cx} ${cy})"` : '';
        return `
          <g id="layer-product-subject" data-layer-id="product-subject" data-layer-name="Product Cutout / Device"${transformAttr}>
            <image href="${escapeXml(productAsset.dataUrl)}" x="${sx}" y="${sy}" width="${sw}" height="${sh}" preserveAspectRatio="xMidYMid meet" filter="url(#subject-shadow-${escapeXml(brand.styleId)})" />
          </g>
        `;
      }

      return `
        <g id="layer-product-subject" data-layer-id="product-subject" data-layer-name="Product Cutout / Device">
          ${renderVectorDevice(post.layoutVariant, subjectBox.x, subjectBox.y, subjectBox.w, subjectBox.h, theme, brand)}
        </g>
      `;
    },

    'object-overlay': () => {
      if (objectAssets.length === 0) {
        return `<g id="layer-object-overlay" data-layer-id="object-overlay" data-layer-name="Attached Object PNGs"></g>`;
      }
      const items = objectAssets
        .map((asset, idx) => {
          const size = isWide ? 140 : 170;
          const ox = idx % 2 === 0 ? padX + 12 : width - padX - size - 12;
          const oy = isWide ? height - footerH - size - 48 : height * 0.62 + idx * 120;
          return `
            <g filter="url(#subject-shadow-${escapeXml(brand.styleId)})">
              <image href="${escapeXml(asset.dataUrl)}" x="${ox + (asset.offsetX || 0)}" y="${oy + (asset.offsetY || 0)}" width="${size * (asset.scale || 1)}" height="${size * (asset.scale || 1)}" preserveAspectRatio="xMidYMid meet" />
            </g>
          `;
        })
        .join('\n');
      return `
        <g id="layer-object-overlay" data-layer-id="object-overlay" data-layer-name="Attached Object PNGs">
          ${items}
        </g>
      `;
    },

    'headline-group': () => {
      const kickerFont =
        brand.styleId === 'smer-editorial' || brand.styleId === 'cobalt-contrast'
          ? 'Playfair Display, Georgia, serif'
          : `${brand.bodyFont}, sans-serif`;
      const kickerStyle =
        brand.styleId === 'smer-editorial' || brand.styleId === 'cobalt-contrast' ? 'italic' : 'normal';
      const line1Markup = renderHeadlineWithAccent(
        post.headlineLine1,
        post.accentWord,
        headlineBaseFill,
        theme.accent,
        'headlineLine1',
      );
      const line2Markup = renderHeadlineWithAccent(
        post.headlineLine2,
        post.accentWord,
        headlineBaseFill,
        theme.accent,
        'headlineLine2',
      );
      const subY = headlineY + headlineSize * 1.54;
      const maxSubChars = isWide ? 42 : 52;
      const subLines = wrapTextLines(post.subcopy, maxSubChars, 2);
      const subLineHeight = isWide ? 28 : 32;
      const subMarkup = subLines
        .map(
          (line, idx) =>
            `<tspan x="${headlineStartX}" dy="${idx === 0 ? 0 : subLineHeight}">${escapeXml(line)}</tspan>`,
        )
        .join('');

      return `
        <g id="layer-headline-group" data-layer-id="headline-group" data-layer-name="Headline &amp; Subcopy">
          <text x="${headlineStartX}" y="${headlineY - headlineSize - 6}" text-anchor="${headlineAnchor}" fill="${theme.accent}" font-family="${escapeXml(kickerFont)}" font-style="${kickerStyle}" font-weight="600" font-size="${kickerSize}" data-editable="kicker">${escapeXml(post.kicker)}</text>
          <text x="${headlineStartX}" y="${headlineY}" text-anchor="${headlineAnchor}" fill="${headlineBaseFill}" font-family="${escapeXml(brand.displayFont)}, sans-serif" font-weight="800" font-size="${headlineSize}" letter-spacing="-0.025em" data-editable="headlineLine1">${line1Markup}</text>
          <text x="${headlineStartX}" y="${headlineY + headlineSize * 0.96}" text-anchor="${headlineAnchor}" fill="${headlineBaseFill}" font-family="${escapeXml(brand.displayFont)}, sans-serif" font-weight="800" font-size="${headlineSize}" letter-spacing="-0.025em" data-editable="headlineLine2">${line2Markup}</text>
          <text x="${headlineStartX}" y="${subY}" text-anchor="${headlineAnchor}" fill="${theme.mutedText}" font-family="${escapeXml(brand.bodyFont)}, sans-serif" font-weight="500" font-size="${isWide ? 21 : 24}" data-editable="subcopy">${subMarkup}</text>
        </g>
      `;
    },

    'accent-badges': () => {
      const badges = post.badges.slice(0, 3);
      if (badges.length === 0) {
        return `<g id="layer-accent-badges" data-layer-id="accent-badges" data-layer-name="Feature Badges &amp; Callouts"></g>`;
      }
      const badgeInk = getContrastTextColor(badgeFill, '#FFFFFF', '#0F1115');
      const items = badges
        .map((label, idx) => {
          const bw = Math.min(250, Math.max(160, label.length * 12.5 + 42));
          const bh = 44;
          let bx = padX;
          let by = isWide ? height - footerH - 86 - idx * 56 : height * 0.44 + idx * 62;
          if (!isWide && post.layoutVariant === 'hero-center') {
            bx = idx % 2 === 0 ? padX : width - padX - bw;
            by = height * 0.46 + Math.floor(idx / 2) * 160;
          } else if (!isWide && (post.layoutVariant === 'feature-stack' || post.layoutVariant === 'split-diagonal')) {
            bx = padX;
            by = height * 0.44 + idx * 62;
          } else if (!isWide) {
            bx = idx === 1 ? width - padX - bw : padX;
            by = height * 0.5 + idx * 68;
          }
          return `
            <g>
              <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="12" fill="${badgeFill}" />
              <text x="${bx + bw / 2}" y="${by + 28}" text-anchor="middle" fill="${badgeInk}" font-family="${escapeXml(brand.bodyFont)}, sans-serif" font-weight="700" font-size="19" data-editable="badge-${idx}">${escapeXml(label)}</text>
            </g>
          `;
        })
        .join('\n');

      return `
        <g id="layer-accent-badges" data-layer-id="accent-badges" data-layer-name="Feature Badges &amp; Callouts">
          ${items}
        </g>
      `;
    },

    'footer-bar': () => {
      const ctaText = escapeXml(post.ctaLabel || brand.ctaText || 'Order Now');
      const siteText = escapeXml(brand.website || 'tekvora.store');
      const phoneText = escapeXml(brand.contactPhone || '');

      if (brand.styleId === 'smer-editorial') {
        const pillW = 200;
        const pillH = 54;
        const px = width - padX - pillW;
        const py = height - pillH - 38;
        return `
          <g id="layer-footer-bar" data-layer-id="footer-bar" data-layer-name="Footer Bar &amp; CTA">
            <text x="${padX}" y="${py + 35}" fill="${theme.text}" opacity="0.78" font-family="${escapeXml(brand.bodyFont)}, sans-serif" font-weight="600" font-size="22" data-editable="website">${siteText}</text>
            <rect x="${px}" y="${py}" width="${pillW}" height="${pillH}" rx="27" fill="${theme.ctaBg}" />
            <text x="${px + pillW / 2}" y="${py + 35}" text-anchor="middle" fill="${theme.ctaText}" font-family="${escapeXml(brand.bodyFont)}, sans-serif" font-weight="700" font-size="22" data-editable="ctaLabel">${ctaText} →</text>
          </g>
        `;
      }

      const barX = 28;
      const barW = width - 56;
      const ctaW = isWide ? 185 : 210;
      const ctaH = isWide ? 48 : 62;
      const ctaX = barX + 20;
      const ctaY = footerY + (footerH - ctaH) / 2;

      return `
        <g id="layer-footer-bar" data-layer-id="footer-bar" data-layer-name="Footer Bar &amp; CTA">
          <rect x="${barX}" y="${footerY}" width="${barW}" height="${footerH}" rx="22" fill="${footerBgOverride}" />
          <rect x="${ctaX}" y="${ctaY}" width="${ctaW}" height="${ctaH}" rx="${ctaH / 2}" fill="${theme.ctaBg}" />
          <text x="${ctaX + ctaW / 2}" y="${ctaY + ctaH * 0.63}" text-anchor="middle" fill="${theme.ctaText}" font-family="${escapeXml(brand.bodyFont)}, sans-serif" font-weight="800" font-size="${isWide ? 20 : 22}" data-editable="ctaLabel">${ctaText}</text>
          <text x="${ctaX + ctaW + 28}" y="${footerY + footerH * 0.56}" fill="${theme.footerText}" font-family="${escapeXml(brand.bodyFont)}, sans-serif" font-weight="700" font-size="${isWide ? 20 : 23}" data-editable="website">${siteText}</text>
          ${phoneText ? `<text x="${barX + barW - 24}" y="${footerY + footerH * 0.56}" text-anchor="end" fill="${theme.footerText}" opacity="0.78" font-family="JetBrains Mono, monospace" font-weight="500" font-size="${isWide ? 18 : 20}">${phoneText}</text>` : ''}
        </g>
      `;
    },
  };

  const orderedVisibleLayers = [...post.layers]
    .sort((a, b) => a.order - b.order)
    .filter((l) => l.visible)
    .map((l) => renderers[l.id]())
    .join('\n');

  const [primary, accent] = brand.palette;
  const blurStd = productAsset ? Math.max(8, productAsset.blurRadius) : 34;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" data-post-id="${escapeXml(post.id)}">
  <defs>
    <linearGradient id="screen-grad-${escapeXml(brand.styleId)}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${primary}" />
      <stop offset="100%" stop-color="${accent}" />
    </linearGradient>
    <filter id="subject-shadow-${escapeXml(brand.styleId)}" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="22" stdDeviation="20" flood-color="#000000" flood-opacity="0.28" />
    </filter>
    <filter id="floor-shadow-${uid}" x="-30%" y="-40%" width="160%" height="180%">
      <feGaussianBlur stdDeviation="12" />
    </filter>
    <filter id="backdrop-blur-filter-${uid}" x="-35%" y="-35%" width="170%" height="170%">
      <feGaussianBlur stdDeviation="${blurStd}" />
    </filter>
  </defs>
  ${orderedVisibleLayers}
</svg>`;
}

/**
 * Randomizes style, palette, and layout variations while keeping all 3-6 posts in one cohesive campaign.
 */
export function randomizeCampaignConfig(
  currentBrand: BrandConfig,
  currentPosts: PostContent[],
  seed: number = Date.now(),
): { brand: BrandConfig; posts: PostContent[] } {
  const styleIdx = Math.abs(seed) % STYLE_PRESETS.length;
  const paletteIdx = Math.abs(seed >> 3) % CURATED_PALETTES.length;
  const nextStyle = STYLE_PRESETS[styleIdx];
  const nextPalette = CURATED_PALETTES[paletteIdx].colors;

  const nextBrand: BrandConfig = {
    ...currentBrand,
    styleId: nextStyle.id,
    displayFont: nextStyle.displayFont,
    bodyFont: nextStyle.bodyFont,
    palette: [...nextPalette] as BrandConfig['palette'],
  };

  const nextPosts = currentPosts.map((post, idx) => {
    const layoutIdx = (idx + Math.abs(seed >> 2)) % nextStyle.layouts.length;
    const polIdx = (idx + Math.abs(seed >> 1)) % nextStyle.polarities.length;
    return {
      ...post,
      layoutVariant: nextStyle.layouts[layoutIdx],
      polarity: nextStyle.polarities[polIdx],
    };
  });

  return { brand: nextBrand, posts: nextPosts };
}

/**
 * Reorders a layer inside a PostContent's layers array cleanly.
 */
export function movePostLayer(
  layers: SvgLayerMeta[],
  layerId: SvgLayerId,
  direction: 'up' | 'down',
): SvgLayerMeta[] {
  const sorted = [...layers].sort((a, b) => a.order - b.order);
  const idx = sorted.findIndex((l) => l.id === layerId);
  if (idx === -1) return layers;

  // 'up' raises z-index (higher order), 'down' lowers z-index (lower order)
  const swapIdx = direction === 'up' ? idx + 1 : idx - 1;
  if (swapIdx < 0 || swapIdx >= sorted.length) return layers;

  const next = [...sorted];
  const temp = next[idx];
  next[idx] = next[swapIdx];
  next[swapIdx] = temp;

  return next.map((l, i) => ({ ...l, order: i }));
}
