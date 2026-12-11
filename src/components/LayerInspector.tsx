import React from 'react';
import { ArrowDown, ArrowUp, Download, Eye, EyeOff, RotateCcw } from 'lucide-react';
import type {
  AttachedAsset,
  BrandConfig,
  CardPolarity,
  LayoutVariant,
  PostContent,
  SvgLayerId,
} from '../types/campaign';
import { getDimensionsForAspect, renderPostToSvg } from '../utils/svgEngine';
import { downloadPngFromSvg, downloadSvgFile } from '../utils/exportHelpers';

interface LayerInspectorProps {
  post: PostContent;
  totalPosts: number;
  brand: BrandConfig;
  assets: AttachedAsset[];
  onUpdatePost: (patch: Partial<PostContent>) => void;
  onToggleLayer: (layerId: SvgLayerId) => void;
  onMoveLayer: (layerId: SvgLayerId, direction: 'up' | 'down') => void;
  onSetLayerColor: (layerId: SvgLayerId, color: string | undefined) => void;
  onUpdateAssetBlur: (assetId: string, blurBackground: boolean) => void;
  onHoverLayer?: (layerId: SvgLayerId | null) => void;
}

const LAYOUT_OPTIONS: Array<{ value: LayoutVariant; label: string }> = [
  { value: 'hero-center', label: 'Hero Center' },
  { value: 'lens-closeup', label: 'Camera / Detail Closeup' },
  { value: 'split-diagonal', label: 'Angled Split' },
  { value: 'feature-stack', label: 'Feature Stack' },
  { value: 'editorial-quote', label: 'Editorial Center' },
  { value: 'promo-spotlight', label: 'Promo Spotlight' },
];

export const LayerInspector: React.FC<LayerInspectorProps> = ({
  post,
  totalPosts,
  brand,
  assets,
  onUpdatePost,
  onToggleLayer,
  onMoveLayer,
  onSetLayerColor,
  onUpdateAssetBlur,
  onHoverLayer,
}) => {
  const { width, height } = getDimensionsForAspect(brand.aspectRatio);
  const productAssets = assets.filter((a) => a.kind === 'product');
  const activeProductAsset = productAssets.find((a) => a.id === post.productAssetId);

  // Display layers top-most first (highest order at top of list)
  const layersTopDown = [...post.layers].sort((a, b) => b.order - a.order);

  const handleDownloadSvg = () => {
    const raw = renderPostToSvg(post, brand, assets);
    downloadSvgFile(raw, `${brand.brandName.toLowerCase().replace(/\s+/g, '-')}-post-${post.index + 1}.svg`);
  };

  const handleDownloadPng = async () => {
    const raw = renderPostToSvg(post, brand, assets);
    await downloadPngFromSvg(
      raw,
      width,
      height,
      `${brand.brandName.toLowerCase().replace(/\s+/g, '-')}-post-${post.index + 1}.png`,
    );
  };

  return (
    <aside
      aria-label="Selected Post Layer Inspector"
      className="order-3 flex w-full flex-col border-t border-neutral-200 bg-white transition-colors lg:w-[296px] xl:w-[314px] lg:shrink-0 lg:border-t-0 lg:border-l dark:border-[#393E46] dark:bg-[#222831]"
    >
      <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 dark:border-[#393E46]">
        <div>
          <h2 className="text-sm font-bold text-neutral-950 dark:text-[#DFD0B8]">
            Post {String(post.index + 1).padStart(2, '0')} Inspector
          </h2>
          <p className="text-[11px] font-mono text-neutral-500 dark:text-[#948979]">
            {post.index + 1} of {totalPosts} · {width}×{height}px
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="inline-flex items-center gap-1 rounded-md bg-neutral-950 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800 dark:bg-[#DFD0B8] dark:text-[#222831] dark:hover:bg-[#E7DAC5]"
          >
            <Download className="h-3 w-3" aria-hidden="true" />
            SVG
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center rounded-md border border-neutral-300 px-2.5 py-1.5 text-xs font-semibold text-neutral-800 hover:border-neutral-500 dark:border-[#393E46] dark:text-[#DFD0B8] dark:hover:border-[#948979]"
          >
            PNG
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* Copy & Typography Editing */}
        <section className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-[#948979]">
            Live Post Copy
          </h3>

          <div>
            <label htmlFor="inspector-kicker" className="block text-xs font-medium text-neutral-600 mb-1 dark:text-[#DFD0B8]/70">
              Kicker
            </label>
            <input
              id="inspector-kicker"
              type="text"
              value={post.kicker}
              onChange={(e) => onUpdatePost({ kicker: e.target.value })}
              className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-900 focus:border-neutral-950 focus:outline-none dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8] dark:focus:border-[#DFD0B8]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="inspector-h1" className="block text-xs font-medium text-neutral-600 mb-1 dark:text-[#DFD0B8]/70">
                Headline Line 1
              </label>
              <input
                id="inspector-h1"
                type="text"
                value={post.headlineLine1}
                onChange={(e) => onUpdatePost({ headlineLine1: e.target.value })}
                className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-neutral-900 focus:border-neutral-950 focus:outline-none dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8] dark:focus:border-[#DFD0B8]"
              />
            </div>
            <div>
              <label htmlFor="inspector-h2" className="block text-xs font-medium text-neutral-600 mb-1 dark:text-[#DFD0B8]/70">
                Headline Line 2
              </label>
              <input
                id="inspector-h2"
                type="text"
                value={post.headlineLine2}
                onChange={(e) => onUpdatePost({ headlineLine2: e.target.value })}
                className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-neutral-900 focus:border-neutral-950 focus:outline-none dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8] dark:focus:border-[#DFD0B8]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="inspector-accent-word" className="block text-xs font-medium text-neutral-600 mb-1 dark:text-[#DFD0B8]/70">
                Highlighted Word
              </label>
              <input
                id="inspector-accent-word"
                type="text"
                value={post.accentWord}
                onChange={(e) => onUpdatePost({ accentWord: e.target.value })}
                className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-900 focus:border-neutral-950 focus:outline-none dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8] dark:focus:border-[#DFD0B8]"
              />
            </div>
            <div>
              <label htmlFor="inspector-cta" className="block text-xs font-medium text-neutral-600 mb-1 dark:text-[#DFD0B8]/70">
                CTA Button
              </label>
              <input
                id="inspector-cta"
                type="text"
                value={post.ctaLabel}
                onChange={(e) => onUpdatePost({ ctaLabel: e.target.value })}
                className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-900 focus:border-neutral-950 focus:outline-none dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8] dark:focus:border-[#DFD0B8]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="inspector-subcopy" className="block text-xs font-medium text-neutral-600 mb-1 dark:text-[#DFD0B8]/70">
              Subcopy
            </label>
            <textarea
              id="inspector-subcopy"
              rows={2}
              value={post.subcopy}
              onChange={(e) => onUpdatePost({ subcopy: e.target.value })}
              className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs text-neutral-900 focus:border-neutral-950 focus:outline-none dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8] dark:focus:border-[#DFD0B8]"
            />
          </div>

          <div>
            <label htmlFor="inspector-badges" className="block text-xs font-medium text-neutral-600 mb-1 dark:text-[#DFD0B8]/70">
              Feature Badges (comma separated)
            </label>
            <input
              id="inspector-badges"
              type="text"
              value={post.badges.join(', ')}
              onChange={(e) =>
                onUpdatePost({
                  badges: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .slice(0, 3),
                })
              }
              className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs text-neutral-900 focus:border-neutral-950 focus:outline-none dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8] dark:focus:border-[#DFD0B8]"
            />
          </div>
        </section>

        {/* Polarity, Layout & Product PNG Assignment */}
        <section className="space-y-3 border-t border-neutral-200 pt-4 dark:border-[#393E46]">
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-[#948979]">
            Composition &amp; Subject
          </h3>

          <div>
            <span className="block text-xs font-medium text-neutral-600 mb-1 dark:text-[#DFD0B8]/70">Card Surface</span>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-neutral-100 p-1 dark:bg-[#181C23]">
              {(['brand', 'light', 'dark'] as CardPolarity[]).map((pol) => (
                <button
                  key={pol}
                  type="button"
                  onClick={() => onUpdatePost({ polarity: pol })}
                  className={`rounded-md py-1 text-xs font-semibold capitalize transition-colors ${
                    post.polarity === pol
                      ? 'bg-white text-neutral-950 shadow-xs dark:bg-[#393E46] dark:text-[#DFD0B8]'
                      : 'text-neutral-600 hover:text-neutral-950 dark:text-[#948979] dark:hover:text-[#DFD0B8]'
                  }`}
                >
                  {pol}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="inspector-layout" className="block text-xs font-medium text-neutral-600 mb-1 dark:text-[#DFD0B8]/70">
              Layout Variant
            </label>
            <select
              id="inspector-layout"
              value={post.layoutVariant}
              onChange={(e) => onUpdatePost({ layoutVariant: e.target.value as LayoutVariant })}
              className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-900 focus:border-neutral-950 focus:outline-none dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8] dark:focus:border-[#DFD0B8]"
            >
              {LAYOUT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="inspector-product-png" className="block text-xs font-medium text-neutral-600 mb-1 dark:text-[#DFD0B8]/70">
              Product PNG / Subject
            </label>
            <select
              id="inspector-product-png"
              value={post.productAssetId ?? ''}
              onChange={(e) =>
                onUpdatePost({ productAssetId: e.target.value || undefined })
              }
              className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-900 focus:border-neutral-950 focus:outline-none dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8] dark:focus:border-[#DFD0B8]"
            >
              <option value="">Built-in Vector Device</option>
              {productAssets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          {activeProductAsset && (
            <label className="flex items-center justify-between rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-medium text-neutral-800 dark:border-[#393E46] dark:bg-[#2A303B]/70 dark:text-[#DFD0B8]">
              <span>Blurred Background Behind PNG</span>
              <input
                type="checkbox"
                checked={activeProductAsset.blurBackground}
                onChange={(e) => onUpdateAssetBlur(activeProductAsset.id, e.target.checked)}
                className="h-3.5 w-3.5 accent-neutral-950 dark:accent-[#DFD0B8]"
              />
            </label>
          )}
        </section>

        {/* Editable <g> SVG Layer Stack */}
        <section className="space-y-2.5 border-t border-neutral-200 pt-4 dark:border-[#393E46]">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-[#948979]">
              SVG Layer Stack
            </h3>
            <span className="text-[11px] font-mono text-neutral-500 dark:text-[#948979]">
              {post.layers.filter((l) => l.visible).length}/{post.layers.length} active
            </span>
          </div>

          <div className="space-y-1.5">
            {layersTopDown.map((layer, stackIdx) => (
              <div
                key={layer.id}
                data-testid={`layer-row-${layer.id}`}
                onMouseEnter={() => onHoverLayer?.(layer.id)}
                onMouseLeave={() => onHoverLayer?.(null)}
                className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 transition-colors ${
                  layer.visible
                    ? 'border-neutral-200 bg-white hover:border-neutral-400 dark:border-[#393E46] dark:bg-[#1E232B] dark:hover:border-[#948979]'
                    : 'border-neutral-200/70 bg-neutral-50 opacity-60 dark:border-[#393E46]/60 dark:bg-[#181C23]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleLayer(layer.id)}
                    aria-label={`${layer.visible ? 'Hide' : 'Show'} ${layer.name}`}
                    className="rounded p-1 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950 dark:text-[#948979] dark:hover:bg-[#2A303B] dark:hover:text-[#DFD0B8]"
                  >
                    {layer.visible ? (
                      <Eye className="h-3.5 w-3.5" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <span className="truncate text-xs font-medium text-neutral-900 dark:text-[#DFD0B8]">
                    {layer.name}
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <input
                    type="color"
                    aria-label={`Restyle ${layer.name} color`}
                    value={layer.colorOverride ?? brand.palette[0]}
                    onChange={(e) => onSetLayerColor(layer.id, e.target.value.toUpperCase())}
                    title="Override layer color"
                    className="h-5 w-5 cursor-pointer rounded border border-neutral-300 bg-transparent p-0 dark:border-[#393E46]"
                  />
                  {layer.colorOverride && (
                    <button
                      type="button"
                      onClick={() => onSetLayerColor(layer.id, undefined)}
                      aria-label={`Reset ${layer.name} color`}
                      title="Reset layer color"
                      className="rounded p-1 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-950 dark:text-[#948979] dark:hover:bg-[#2A303B] dark:hover:text-[#DFD0B8]"
                    >
                      <RotateCcw className="h-3 w-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={stackIdx === 0}
                    onClick={() => onMoveLayer(layer.id, 'up')}
                    aria-label={`Move ${layer.name} up`}
                    className="rounded p-1 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950 disabled:opacity-30 dark:text-[#948979] dark:hover:bg-[#2A303B] dark:hover:text-[#DFD0B8]"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={stackIdx === layersTopDown.length - 1}
                    onClick={() => onMoveLayer(layer.id, 'down')}
                    aria-label={`Move ${layer.name} down`}
                    className="rounded p-1 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950 disabled:opacity-30 dark:text-[#948979] dark:hover:bg-[#2A303B] dark:hover:text-[#DFD0B8]"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </aside>
  );
};
