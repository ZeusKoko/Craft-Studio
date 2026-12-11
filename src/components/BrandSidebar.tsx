import React, { useState } from 'react';
import { FileUp, ImagePlus, Shuffle, Sparkles, Trash2, Upload } from 'lucide-react';
import type {
  AttachedAsset,
  BrandConfig,
  DesignStyleId,
  ParsedBrandDoc,
} from '../types/campaign';
import { CURATED_PALETTES, STYLE_PRESETS } from '../utils/presets';
import { normalizeHex } from '../utils/brandParser';
import type { SidebarTab } from './TopBar';

interface BrandSidebarProps {
  activeTab: SidebarTab;
  onChangeTab: (tab: SidebarTab) => void;
  brand: BrandConfig;
  assets: AttachedAsset[];
  activePostProductAssetId?: string;
  activePostObjectAssetIds: string[];
  onUpdateBrand: (patch: Partial<BrandConfig>) => void;
  onSelectStyle: (styleId: DesignStyleId) => void;
  onUpdatePaletteColor: (index: 0 | 1 | 2 | 3, hex: string) => void;
  onRandomize: () => void;
  onApplyBrandDoc: (doc: ParsedBrandDoc) => void;
  onUploadAssets: (files: FileList, kind: 'product' | 'object') => void;
  onUpdateAsset: (assetId: string, patch: Partial<AttachedAsset>) => void;
  onDeleteAsset: (assetId: string) => void;
  onAssignProductAssetToActive: (assetId: string | undefined) => void;
  onToggleObjectAssetOnActive: (assetId: string) => void;
  onApplyProductAcrossAll: (assetId: string) => void;
  onGenerateAiCopy: () => Promise<void>;
  aiCopyLoading: boolean;
  aiCopyError: string | null;
  parseBrandDocFn: (text: string, fileName?: string) => ParsedBrandDoc;
  hasGeminiKey: boolean;
}

const SAMPLE_BRAND_DOC_AUDIO = `# Lumina Audio
Tagline: Pure Studio Acoustics
Website: lumina-audio.com
Handle: @lumina.sound
--brand-primary: #14532D;
--brand-accent: #F97316;
--brand-canvas: #F3F5F0;
--brand-ink: #0C1710;
font-family: 'Bricolage Grotesque', sans-serif;

- Zero Noise. Pure Detail.
- 42 Hours Of Studio Playback
- Titanium Driver Precision
- Built For Creators On Move`;

const SAMPLE_BRAND_DOC_FINTECH = `# Ajopro Finance
Tagline: Save Smarter Every Month
Website: ajopro.co
Handle: @ajopro.hq
Colors: #4C2889, #2CE59B, #F2EEFB, #1B1130
font-family: 'Plus Jakarta Sans', sans-serif;

- One Plan Changes Everything
- Automate Rent Before Friday
- Split Bills Without Friction
- Real-Time Cashflow Alerts`;

export const BrandSidebar: React.FC<BrandSidebarProps> = ({
  activeTab,
  onChangeTab,
  brand,
  assets,
  activePostProductAssetId,
  activePostObjectAssetIds,
  onUpdateBrand,
  onSelectStyle,
  onUpdatePaletteColor,
  onRandomize,
  onApplyBrandDoc,
  onUploadAssets,
  onUpdateAsset,
  onDeleteAsset,
  onAssignProductAssetToActive,
  onToggleObjectAssetOnActive,
  onApplyProductAcrossAll,
  onGenerateAiCopy,
  aiCopyLoading,
  aiCopyError,
  parseBrandDocFn,
  hasGeminiKey,
}) => {
  const [docText, setDocText] = useState(SAMPLE_BRAND_DOC_AUDIO);
  const [docFeedback, setDocFeedback] = useState<string | null>(null);
  const [docAnalyzing, setDocAnalyzing] = useState(false);

  const paletteLabels = ['Primary', 'Accent', 'Canvas', 'Ink'] as const;

  const handleBrandDocFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setDocText(text);
    const parsed = parseBrandDocFn(text, file.name);
    onApplyBrandDoc(parsed);
    setDocFeedback(
      parsed.warnings.length > 0
        ? parsed.warnings[0]
        : `Imported ${parsed.colors.length} colors and ${parsed.sampleHeadlines.length} headlines from ${file.name}.`,
    );
    e.target.value = '';
  };

  const handleApplyDocText = () => {
    const parsed = parseBrandDocFn(docText);
    onApplyBrandDoc(parsed);
    setDocFeedback(
      parsed.warnings.length > 0
        ? parsed.warnings[0]
        : `Applied ${parsed.colors.length} colors${parsed.brandName ? ` for ${parsed.brandName}` : ''}.`,
    );
  };

  const handleAiAnalyzeDoc = async () => {
    setDocAnalyzing(true);
    setDocFeedback(null);
    try {
      const resp = await fetch('/api/brand/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentText: docText }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setDocFeedback(data.error || 'Unable to analyze brand document.');
        return;
      }
      onApplyBrandDoc({
        brandName: data.brandName,
        handle: data.handle,
        website: data.website,
        tagline: data.tagline,
        colors: Array.isArray(data.colors) ? data.colors.slice(0, 4) : [],
        fonts: Array.isArray(data.fonts) ? data.fonts.slice(0, 2) : [],
        sampleHeadlines: Array.isArray(data.sampleHeadlines) ? data.sampleHeadlines : [],
        warnings: [],
      });
      setDocFeedback('Brand tokens extracted and applied across all posts.');
    } catch {
      setDocFeedback('Network error analyzing brand document.');
    } finally {
      setDocAnalyzing(false);
    }
  };

  return (
    <aside
      aria-label="Campaign & Brand Controls"
      className="order-2 lg:order-1 flex w-full flex-col border-b border-neutral-200 bg-white transition-colors lg:w-[296px] xl:w-[314px] lg:shrink-0 lg:border-r lg:border-b-0 dark:border-[#393E46] dark:bg-[#222831]"
    >
      {/* Segmented Rail Tabs */}
      <div className="border-b border-neutral-200 p-3 dark:border-[#393E46]">
        <div role="tablist" aria-label="Studio controls" className="grid grid-cols-3 gap-1 rounded-lg bg-neutral-100 p-1 dark:bg-[#181C23]">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'campaign'}
            onClick={() => onChangeTab('campaign')}
            className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'campaign'
                ? 'bg-white text-neutral-950 shadow-xs dark:bg-[#393E46] dark:text-[#DFD0B8]'
                : 'text-neutral-600 hover:text-neutral-950 dark:text-[#948979] dark:hover:text-[#DFD0B8]'
            }`}
          >
            Campaign
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'brand-doc'}
            onClick={() => onChangeTab('brand-doc')}
            className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'brand-doc'
                ? 'bg-white text-neutral-950 shadow-xs dark:bg-[#393E46] dark:text-[#DFD0B8]'
                : 'text-neutral-600 hover:text-neutral-950 dark:text-[#948979] dark:hover:text-[#DFD0B8]'
            }`}
          >
            Brand Doc
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'assets'}
            onClick={() => onChangeTab('assets')}
            className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'assets'
                ? 'bg-white text-neutral-950 shadow-xs dark:bg-[#393E46] dark:text-[#DFD0B8]'
                : 'text-neutral-600 hover:text-neutral-950 dark:text-[#948979] dark:hover:text-[#DFD0B8]'
            }`}
          >
            PNG Assets
          </button>
        </div>
      </div>

      {/* Tab Panels */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {activeTab === 'campaign' && (
          <>
            {/* Product & Brand Brief */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-neutral-950 dark:text-[#DFD0B8]">Product &amp; Brand Brief</h2>
                <button
                  type="button"
                  onClick={onRandomize}
                  className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-xs font-semibold text-neutral-800 transition-colors hover:border-neutral-400 hover:bg-neutral-100 whitespace-nowrap dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8] dark:hover:border-[#948979]"
                >
                  <Shuffle className="h-3 w-3" aria-hidden="true" />
                  Randomize
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="brand-name-input" className="block text-xs font-medium text-neutral-600 mb-1 dark:text-[#DFD0B8]/70">
                    Brand Name
                  </label>
                  <input
                    id="brand-name-input"
                    type="text"
                    value={brand.brandName}
                    onChange={(e) => onUpdateBrand({ brandName: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-900 focus:border-neutral-950 focus:outline-none dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8] dark:focus:border-[#DFD0B8]"
                  />
                </div>
                <div>
                  <label htmlFor="product-name-input" className="block text-xs font-medium text-neutral-600 mb-1 dark:text-[#DFD0B8]/70">
                    Product Name
                  </label>
                  <input
                    id="product-name-input"
                    type="text"
                    value={brand.productName}
                    onChange={(e) => onUpdateBrand({ productName: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-900 focus:border-neutral-950 focus:outline-none dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8] dark:focus:border-[#DFD0B8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="brand-handle-input" className="block text-xs font-medium text-neutral-600 mb-1 dark:text-[#DFD0B8]/70">
                    Social Handle
                  </label>
                  <input
                    id="brand-handle-input"
                    type="text"
                    value={brand.handle}
                    onChange={(e) => onUpdateBrand({ handle: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-900 focus:border-neutral-950 focus:outline-none dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8] dark:focus:border-[#DFD0B8]"
                  />
                </div>
                <div>
                  <label htmlFor="brand-website-input" className="block text-xs font-medium text-neutral-600 mb-1 dark:text-[#DFD0B8]/70">
                    Website
                  </label>
                  <input
                    id="brand-website-input"
                    type="text"
                    value={brand.website}
                    onChange={(e) => onUpdateBrand({ website: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-900 focus:border-neutral-950 focus:outline-none dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8] dark:focus:border-[#DFD0B8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2">
                <div className="col-span-5">
                  <label htmlFor="brand-cta-input" className="block text-xs font-medium text-neutral-600 mb-1 dark:text-[#DFD0B8]/70">
                    Footer CTA
                  </label>
                  <input
                    id="brand-cta-input"
                    type="text"
                    value={brand.ctaText}
                    onChange={(e) => onUpdateBrand({ ctaText: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-900 focus:border-neutral-950 focus:outline-none dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8] dark:focus:border-[#DFD0B8]"
                  />
                </div>
                <div className="col-span-7">
                  <label htmlFor="brand-phone-input" className="block text-xs font-medium text-neutral-600 mb-1 dark:text-[#DFD0B8]/70">
                    Contact Number
                  </label>
                  <input
                    id="brand-phone-input"
                    type="text"
                    value={brand.contactPhone}
                    onChange={(e) => onUpdateBrand({ contactPhone: e.target.value })}
                    className="w-full rounded-lg border border-neutral-200 bg-white px-2 py-1.5 text-[11px] font-mono text-neutral-900 focus:border-neutral-950 focus:outline-none dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8] dark:focus:border-[#DFD0B8]"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={onGenerateAiCopy}
                disabled={aiCopyLoading || !hasGeminiKey}
                title={
                  hasGeminiKey
                    ? 'Generate tailored copy across all posts in this campaign'
                    : 'Configure GEMINI_API_KEY in Settings > Secrets to enable AI copywriting'
                }
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-xs font-semibold text-neutral-900 transition-colors hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-55 dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8] dark:hover:bg-[#393E46]"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {aiCopyLoading
                  ? 'Writing Campaign Posts...'
                  : hasGeminiKey
                    ? `Rewrite ${brand.postCount} Posts with AI`
                    : 'AI Copywriter (Requires API Key)'}
              </button>
              {aiCopyError && (
                <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-2.5 py-1.5 dark:bg-red-950/50 dark:border-red-900 dark:text-red-300">
                  {aiCopyError}
                </p>
              )}
            </section>

            {/* 4-Color Palette (Max 4 Colors) */}
            <section className="space-y-3 border-t border-neutral-200 pt-4 dark:border-[#393E46]">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-neutral-950 dark:text-[#DFD0B8]">Brand Palette</h2>
                <span className="text-xs text-neutral-500 font-mono dark:text-[#948979]">4 colors max</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {paletteLabels.map((label, idx) => {
                  const colorIdx = idx as 0 | 1 | 2 | 3;
                  const hex = brand.palette[colorIdx];
                  return (
                    <div
                      key={label}
                      className="flex items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50/70 p-1.5 dark:border-[#393E46] dark:bg-[#2A303B]/70"
                    >
                      <input
                        type="color"
                        aria-label={`${label} color picker`}
                        value={hex}
                        onChange={(e) => onUpdatePaletteColor(colorIdx, e.target.value.toUpperCase())}
                        className="h-7 w-7 cursor-pointer rounded border border-neutral-300 bg-transparent p-0 dark:border-[#393E46]"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="block text-[11px] font-medium text-neutral-500 dark:text-[#948979]">{label}</span>
                        <input
                          type="text"
                          aria-label={`${label} hex value`}
                          value={hex}
                          onChange={(e) => {
                            const norm = normalizeHex(e.target.value);
                            if (norm) onUpdatePaletteColor(colorIdx, norm);
                          }}
                          className="w-full bg-transparent text-xs font-mono font-semibold text-neutral-900 focus:outline-none dark:text-[#DFD0B8]"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-neutral-500 dark:text-[#948979]">Quick Palettes</span>
                <div className="grid grid-cols-4 gap-1.5">
                  {CURATED_PALETTES.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      title={preset.name}
                      aria-label={`Apply ${preset.name} palette`}
                      onClick={() => onUpdateBrand({ palette: [...preset.colors] })}
                      className="flex h-7 overflow-hidden rounded-md border border-neutral-200 transition-transform hover:scale-[1.03] dark:border-[#393E46]"
                    >
                      {preset.colors.map((c, i) => (
                        <span key={i} className="h-full flex-1" style={{ backgroundColor: c }} />
                      ))}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Design Style Presets */}
            <section className="space-y-2 border-t border-neutral-200 pt-4 dark:border-[#393E46]">
              <h2 className="text-sm font-bold text-neutral-950 dark:text-[#DFD0B8]">Campaign Design Style</h2>
              <div className="space-y-1.5">
                {STYLE_PRESETS.map((preset) => {
                  const active = brand.styleId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectStyle(preset.id)}
                      className={`w-full rounded-lg border px-2.5 py-2 text-left transition-colors ${
                        active
                          ? 'border-neutral-950 bg-neutral-50 dark:border-[#DFD0B8] dark:bg-[#2A303B]'
                          : 'border-neutral-200 bg-white hover:border-neutral-400 dark:border-[#393E46] dark:bg-[#1E232B] dark:hover:border-[#948979]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-neutral-950 dark:text-[#DFD0B8]">{preset.name}</span>
                        <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                          {preset.defaultPalette.map((c, idx) => (
                            <span
                              key={idx}
                              className="h-2.5 w-2.5 rounded-full border border-black/10 dark:border-white/20"
                              style={{ backgroundColor: c }}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-neutral-600 dark:text-[#948979]">
                        {preset.inspirationNote}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {activeTab === 'brand-doc' && (
          <section className="space-y-4">
            <div>
              <h2 className="text-sm font-bold text-neutral-950 dark:text-[#DFD0B8]">Import Brand Document</h2>
              <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-[#948979]">
                Upload a brand brief, CSS tokens, JSON theme, or paste guidelines and sample post headlines. Up to 4 colors and fonts are extracted automatically.
              </p>
            </div>

            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-neutral-300 bg-neutral-50 px-3 py-3 text-xs font-semibold text-neutral-700 transition-colors hover:border-neutral-500 hover:bg-neutral-100 dark:border-[#393E46] dark:bg-[#2A303B]/60 dark:text-[#DFD0B8] dark:hover:border-[#948979]">
              <FileUp className="h-4 w-4" aria-hidden="true" />
              <span>Upload .txt, .md, .json, .css, or .svg</span>
              <input
                type="file"
                accept=".txt,.md,.json,.css,.svg"
                onChange={handleBrandDocFile}
                className="sr-only"
              />
            </label>

            <div className="space-y-1.5">
              <label htmlFor="brand-doc-textarea" className="block text-xs font-medium text-neutral-700 dark:text-[#DFD0B8]/80">
                Brand Guidelines / Sample Work Text
              </label>
              <textarea
                id="brand-doc-textarea"
                rows={9}
                value={docText}
                onChange={(e) => setDocText(e.target.value)}
                className="w-full rounded-lg border border-neutral-200 bg-neutral-50 p-2.5 text-xs font-mono text-neutral-900 focus:border-neutral-950 focus:bg-white focus:outline-none dark:border-[#393E46] dark:bg-[#181C23] dark:text-[#DFD0B8] dark:focus:border-[#DFD0B8]"
              />
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleApplyDocText}
                className="w-full rounded-lg bg-neutral-950 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 dark:bg-[#DFD0B8] dark:text-[#222831] dark:hover:bg-[#E7DAC5]"
              >
                Apply Brand Tokens
              </button>
              {hasGeminiKey && (
                <button
                  type="button"
                  onClick={handleAiAnalyzeDoc}
                  disabled={docAnalyzing}
                  className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs font-semibold text-neutral-900 transition-colors hover:bg-neutral-50 disabled:opacity-50 dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8] dark:hover:bg-[#393E46]"
                >
                  {docAnalyzing ? 'Analyzing Document...' : 'Smart Extract with AI'}
                </button>
              )}
            </div>

            {docFeedback && (
              <p className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-800 dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8]">
                {docFeedback}
              </p>
            )}

            <div className="border-t border-neutral-200 pt-4 space-y-2 dark:border-[#393E46]">
              <span className="block text-xs font-medium text-neutral-500 dark:text-[#948979]">Sample Brand Documents</span>
              <div className="grid grid-cols-1 gap-1.5">
                <button
                  type="button"
                  onClick={() => setDocText(SAMPLE_BRAND_DOC_AUDIO)}
                  className="rounded-md border border-neutral-200 px-2.5 py-1.5 text-left text-xs font-medium text-neutral-700 hover:border-neutral-400 dark:border-[#393E46] dark:text-[#DFD0B8]/80 dark:hover:border-[#948979]"
                >
                  Load Lumina Audio Brief (.md)
                </button>
                <button
                  type="button"
                  onClick={() => setDocText(SAMPLE_BRAND_DOC_FINTECH)}
                  className="rounded-md border border-neutral-200 px-2.5 py-1.5 text-left text-xs font-medium text-neutral-700 hover:border-neutral-400 dark:border-[#393E46] dark:text-[#DFD0B8]/80 dark:hover:border-[#948979]"
                >
                  Load Ajopro Finance Guidelines (.txt)
                </button>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'assets' && (
          <section className="space-y-4">
            <div>
              <h2 className="text-sm font-bold text-neutral-950 dark:text-[#DFD0B8]">Product &amp; Object PNGs</h2>
              <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-[#948979]">
                Attach transparent product cutouts or photos with a blurred backdrop halo, plus floating object PNGs for your posts.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-neutral-300 bg-neutral-50 p-3 text-center text-xs font-semibold text-neutral-800 hover:border-neutral-500 hover:bg-neutral-100 dark:border-[#393E46] dark:bg-[#2A303B]/60 dark:text-[#DFD0B8] dark:hover:border-[#948979]">
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>Add Product PNG</span>
                <input
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    if (e.target.files?.length) onUploadAssets(e.target.files, 'product');
                    e.target.value = '';
                  }}
                  className="sr-only"
                />
              </label>

              <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-neutral-300 bg-neutral-50 p-3 text-center text-xs font-semibold text-neutral-800 hover:border-neutral-500 hover:bg-neutral-100 dark:border-[#393E46] dark:bg-[#2A303B]/60 dark:text-[#DFD0B8] dark:hover:border-[#948979]">
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                <span>Add Object PNG</span>
                <input
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    if (e.target.files?.length) onUploadAssets(e.target.files, 'object');
                    e.target.value = '';
                  }}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="space-y-3">
              {assets.length === 0 ? (
                <p className="rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-center text-xs text-neutral-500 dark:border-[#393E46] dark:bg-[#181C23] dark:text-[#948979]">
                  No PNG assets loaded. Upload a product photo or switch back to vector device mockups.
                </p>
              ) : (
                assets.map((asset) => {
                  const isActiveProduct = activePostProductAssetId === asset.id;
                  const isActiveObject = activePostObjectAssetIds.includes(asset.id);
                  return (
                    <div
                      key={asset.id}
                      className="rounded-lg border border-neutral-200 bg-white p-2.5 space-y-2.5 dark:border-[#393E46] dark:bg-[#1E232B]"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-md border border-neutral-200 bg-neutral-100 p-1 dark:border-[#393E46] dark:bg-[#181C23]">
                          <img
                            src={asset.dataUrl}
                            alt={asset.name}
                            className="h-full w-full object-contain"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-neutral-900 dark:text-[#DFD0B8]">
                            {asset.name}
                          </p>
                          <p className="text-[11px] text-neutral-500 capitalize dark:text-[#948979]">
                            {asset.kind} asset
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteAsset(asset.id)}
                          aria-label={`Remove ${asset.name}`}
                          className="rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-red-600 dark:text-[#948979] dark:hover:bg-[#2A303B] dark:hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {asset.kind === 'product' ? (
                        <>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                onAssignProductAssetToActive(isActiveProduct ? undefined : asset.id)
                              }
                              className={`flex-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors ${
                                isActiveProduct
                                  ? 'border-neutral-950 bg-neutral-950 text-white dark:border-[#DFD0B8] dark:bg-[#DFD0B8] dark:text-[#222831]'
                                  : 'border-neutral-200 bg-neutral-50 text-neutral-800 hover:border-neutral-400 dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8]'
                              }`}
                            >
                              {isActiveProduct ? 'Active On Post' : 'Use On Selected'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onApplyProductAcrossAll(asset.id)}
                              className="rounded-md border border-neutral-200 px-2 py-1 text-[11px] font-semibold text-neutral-700 hover:border-neutral-400 dark:border-[#393E46] dark:text-[#DFD0B8]/80 dark:hover:border-[#948979]"
                            >
                              All Posts
                            </button>
                          </div>

                          <div className="space-y-1.5 border-t border-neutral-100 pt-2 dark:border-[#393E46]">
                            <label className="flex items-center justify-between text-[11px] font-medium text-neutral-700 dark:text-[#DFD0B8]/80">
                              <span>Blurred Background Halo</span>
                              <input
                                type="checkbox"
                                checked={asset.blurBackground}
                                onChange={(e) =>
                                  onUpdateAsset(asset.id, { blurBackground: e.target.checked })
                                }
                                className="h-3.5 w-3.5 accent-neutral-950 dark:accent-[#DFD0B8]"
                              />
                            </label>
                            {asset.blurBackground && (
                              <label className="flex items-center gap-2 text-[11px] text-neutral-500 dark:text-[#948979]">
                                <span className="w-14 shrink-0">Blur {asset.blurRadius}px</span>
                                <input
                                  type="range"
                                  min={8}
                                  max={56}
                                  value={asset.blurRadius}
                                  onChange={(e) =>
                                    onUpdateAsset(asset.id, { blurRadius: Number(e.target.value) })
                                  }
                                  className="w-full accent-neutral-950 dark:accent-[#DFD0B8]"
                                />
                              </label>
                            )}
                            <label className="flex items-center gap-2 text-[11px] text-neutral-500 dark:text-[#948979]">
                              <span className="w-14 shrink-0">Scale {asset.scale.toFixed(1)}x</span>
                              <input
                                type="range"
                                min={0.6}
                                max={1.4}
                                step={0.05}
                                value={asset.scale}
                                onChange={(e) =>
                                  onUpdateAsset(asset.id, { scale: Number(e.target.value) })
                                }
                                className="w-full accent-neutral-950 dark:accent-[#DFD0B8]"
                              />
                            </label>
                          </div>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onToggleObjectAssetOnActive(asset.id)}
                          className={`w-full rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors ${
                            isActiveObject
                              ? 'border-neutral-950 bg-neutral-950 text-white dark:border-[#DFD0B8] dark:bg-[#DFD0B8] dark:text-[#222831]'
                              : 'border-neutral-200 bg-neutral-50 text-neutral-800 hover:border-neutral-400 dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8]'
                          }`}
                        >
                          {isActiveObject ? 'Attached To Active Post' : 'Attach Object To Post'}
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>
        )}
      </div>
    </aside>
  );
};
