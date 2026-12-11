import type { Palette4, ParsedBrandDoc } from '../types/campaign';

const KNOWN_FONTS = [
  'Bricolage Grotesque',
  'Plus Jakarta Sans',
  'Oswald',
  'Playfair Display',
  'DM Sans',
  'Outfit',
  'Manrope',
  'Barlow Condensed',
  'Anton',
  'Montserrat',
  'Poppins',
  'Lora',
  'Fraunces',
  'Space Mono',
  'JetBrains Mono',
];

export function normalizeHex(raw: string): string | null {
  const cleaned = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const [r, g, b] = cleaned.split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned}`.toUpperCase();
  }
  return null;
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const toHex = (n: number) => clamp(n).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHex(hex) ?? '#141413';
  const num = parseInt(norm.slice(1), 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function hexToLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const srgb = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
}

export function hexToSaturation(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  if (max === min) return 0;
  const l = (max + min) / 2;
  return l > 0.5 ? (max - min) / (2 - max - min) : (max - min) / (max + min);
}

export function getContrastRatio(hex1: string, hex2: string): number {
  const l1 = hexToLuminance(hex1);
  const l2 = hexToLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function getContrastTextColor(bgHex: string, lightOption = '#FFFFFF', darkOption = '#0F1115'): string {
  const lightRatio = getContrastRatio(bgHex, lightOption);
  const darkRatio = getContrastRatio(bgHex, darkOption);
  return lightRatio >= darkRatio ? lightOption : darkOption;
}

export function extractColorsFromText(text: string): string[] {
  const found: string[] = [];
  const seen = new Set<string>();

  const pushColor = (hex: string | null) => {
    if (!hex) return;
    if (!seen.has(hex)) {
      seen.add(hex);
      found.push(hex);
    }
  };

  // Match hex colors (#RGB or #RRGGBB)
  const hexMatches = text.match(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g) ?? [];
  for (const match of hexMatches) {
    pushColor(normalizeHex(match));
  }

  // Match rgb(r, g, b)
  const rgbRegex = /rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/gi;
  let rgbMatch: RegExpExecArray | null;
  while ((rgbMatch = rgbRegex.exec(text)) !== null) {
    pushColor(rgbToHex(Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])));
  }

  return found.slice(0, 4);
}

/**
 * Organizes up to 4 arbitrary colors into [primary, accent, canvas, ink].
 */
export function enforceFourColorPalette(colors: string[]): Palette4 {
  const valid = colors
    .map((c) => normalizeHex(c))
    .filter((c): c is string => Boolean(c));

  const unique: string[] = [];
  for (const c of valid) {
    if (!unique.includes(c)) unique.push(c);
    if (unique.length === 4) break;
  }

  if (unique.length === 0) {
    return ['#0077FF', '#22FF66', '#F4F7FB', '#0B1220'];
  }

  const sortedBySat = [...unique].sort((a, b) => hexToSaturation(b) - hexToSaturation(a));
  const sortedByLum = [...unique].sort((a, b) => hexToLuminance(b) - hexToLuminance(a));

  const primary = sortedBySat[0];
  const accent = sortedBySat[1] ?? (hexToLuminance(primary) > 0.5 ? '#0B1220' : '#22FF66');
  const canvas =
    unique.find((c) => c !== primary && c !== accent && hexToLuminance(c) > 0.72) ??
    (hexToLuminance(sortedByLum[0]) > 0.7 ? sortedByLum[0] : '#F7F7F5');
  const ink =
    unique.find((c) => c !== primary && c !== accent && c !== canvas && hexToLuminance(c) < 0.25) ??
    (hexToLuminance(sortedByLum[sortedByLum.length - 1]) < 0.25
      ? sortedByLum[sortedByLum.length - 1]
      : '#0F1115');

  return [primary, accent, canvas, ink];
}

export function parseBrandDocument(rawText: string, fileName?: string): ParsedBrandDoc {
  const text = rawText.trim();
  const warnings: string[] = [];

  if (!text) {
    return {
      colors: [],
      fonts: [],
      sampleHeadlines: [],
      warnings: ['Document is empty. Paste brand guidelines, CSS/JSON tokens, or sample copy.'],
    };
  }

  let brandName: string | undefined;
  let handle: string | undefined;
  let website: string | undefined;
  let tagline: string | undefined;
  const sampleHeadlines: string[] = [];
  const fonts: string[] = [];

  // Try JSON parse first if applicable
  if (fileName?.endsWith('.json') || text.startsWith('{')) {
    try {
      const parsed = JSON.parse(text) as Record<string, unknown>;
      if (typeof parsed.brandName === 'string') brandName = parsed.brandName;
      if (typeof parsed.name === 'string' && !brandName) brandName = parsed.name;
      if (typeof parsed.handle === 'string') handle = parsed.handle;
      if (typeof parsed.website === 'string') website = parsed.website;
      if (typeof parsed.tagline === 'string') tagline = parsed.tagline;
      if (Array.isArray(parsed.headlines)) {
        for (const h of parsed.headlines) {
          if (typeof h === 'string' && h.trim()) sampleHeadlines.push(h.trim());
        }
      }
      if (Array.isArray(parsed.fonts)) {
        for (const f of parsed.fonts) {
          if (typeof f === 'string' && f.trim()) fonts.push(f.trim());
        }
      }
    } catch {
      // Fall back to structured text parsing
    }
  }

  const colors = extractColorsFromText(text);

  // Extract handle (@brand)
  if (!handle) {
    const handleMatch = text.match(/@([a-zA-Z0-9._-]{2,30})/);
    if (handleMatch) handle = `@${handleMatch[1]}`;
  }

  // Extract website
  if (!website) {
    const urlMatch = text.match(/\b((?:https?:\/\/)?(?:www\.)?[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(?:\/[^\s,)]*)?)/i);
    if (urlMatch && !urlMatch[1].includes('@')) {
      website = urlMatch[1].replace(/^https?:\/\//i, '');
    }
  }

  // Extract brand name from key: value or markdown H1
  if (!brandName) {
    const nameMatch = text.match(/(?:brand\s*name|brand|company|client)\s*[:=-]\s*([^\n\r]+)/i);
    const h1Match = text.match(/^#\s+([^\n\r]+)/m);
    if (nameMatch) brandName = nameMatch[1].trim().replace(/['"]/g, '');
    else if (h1Match) brandName = h1Match[1].trim();
  }

  // Extract tagline
  if (!tagline) {
    const tagMatch = text.match(/(?:tagline|slogan|positioning)\s*[:=-]\s*([^\n\r]+)/i);
    if (tagMatch) tagline = tagMatch[1].trim().replace(/['"]/g, '');
  }

  // Extract known fonts or CSS font-family declarations
  for (const known of KNOWN_FONTS) {
    if (new RegExp(`\\b${known}\\b`, 'i').test(text) && !fonts.includes(known)) {
      fonts.push(known);
    }
  }
  const cssFontRegex = /font-family\s*:\s*['"]?([a-zA-Z0-9\s-]+)['"]?/gi;
  let fontMatch: RegExpExecArray | null;
  while ((fontMatch = cssFontRegex.exec(text)) !== null) {
    const candidate = fontMatch[1].trim();
    if (candidate && !fonts.includes(candidate)) fonts.push(candidate);
  }

  // Extract sample headlines from bullet lines or quoted lines
  if (sampleHeadlines.length === 0) {
    const lines = text.split(/\r?\n/);
    for (const line of lines) {
      const cleaned = line.replace(/^[-*•\d.)\s]+/, '').trim();
      if (
        cleaned.length >= 10 &&
        cleaned.length <= 68 &&
        !cleaned.includes('#') &&
        !cleaned.includes(':') &&
        !cleaned.startsWith('{') &&
        !cleaned.startsWith('--')
      ) {
        sampleHeadlines.push(cleaned.replace(/^["']|["']$/g, ''));
      }
      if (sampleHeadlines.length >= 6) break;
    }
  }

  if (colors.length === 0) {
    warnings.push('No hex or RGB colors found in document; keeping current 4-color palette.');
  }

  return {
    brandName,
    handle,
    website,
    tagline,
    colors,
    fonts: fonts.slice(0, 2),
    sampleHeadlines,
    warnings,
  };
}
