import { useCallback, useDeferredValue, useEffect, useRef, useState } from 'react';
import { Grid, Maximize2, Moon, Redo2, Shuffle, Sun, Undo2 } from 'lucide-react';
import { TopBar, type SidebarTab } from './components/TopBar';
import { BrandSidebar } from './components/BrandSidebar';
import { SvgPostCard } from './components/SvgPostCard';
import { LayerInspector } from './components/LayerInspector';
import type {
  AspectRatioId,
  AttachedAsset,
  BrandConfig,
  DesignStyleId,
  ParsedBrandDoc,
  PostContent,
  SvgLayerId,
} from './types/campaign';
import {
  buildDefaultPostsForBrand,
  DEFAULT_BRAND_CONFIG,
  getStylePreset,
} from './utils/presets';
import { enforceFourColorPalette, parseBrandDocument } from './utils/brandParser';
import { createStarterAssets } from './utils/builtinPngs';
import { movePostLayer, randomizeCampaignConfig, renderPostToSvg } from './utils/svgEngine';
import { downloadSvgFile } from './utils/exportHelpers';

interface CampaignSnapshot {
  brand: BrandConfig;
  posts: PostContent[];
}

const MAX_HISTORY = 30;

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = window.localStorage.getItem('gridcraft_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // Ignore storage access restrictions
    }
    return 'light';
  });

  const [brand, setBrand] = useState<BrandConfig>(DEFAULT_BRAND_CONFIG);
  const [assets, setAssets] = useState<AttachedAsset[]>([]);
  const [posts, setPosts] = useState<PostContent[]>(() =>
    buildDefaultPostsForBrand(DEFAULT_BRAND_CONFIG),
  );
  const [activePostId, setActivePostId] = useState<string>('post-1');
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('campaign');
  const [viewMode, setViewMode] = useState<'grid' | 'focus'>('grid');
  const [hoveredLayerId, setHoveredLayerId] = useState<SvgLayerId | null>(null);
  const [hasGeminiKey, setHasGeminiKey] = useState(false);
  const [aiCopyLoading, setAiCopyLoading] = useState(false);
  const [aiCopyError, setAiCopyError] = useState<string | null>(null);

  // Undo / Redo state
  const [history, setHistory] = useState<CampaignSnapshot[]>(() => [
    { brand: DEFAULT_BRAND_CONFIG, posts: buildDefaultPostsForBrand(DEFAULT_BRAND_CONFIG) },
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const lastCoalesceRef = useRef<{ key: string; ts: number }>({ key: '', ts: 0 });
  const brandRef = useRef(brand);
  const postsRef = useRef(posts);
  brandRef.current = brand;
  postsRef.current = posts;

  // Defer SVG card rendering so form typing stays instantaneous
  const deferredBrand = useDeferredValue(brand);
  const deferredPosts = useDeferredValue(posts);
  const deferredAssets = useDeferredValue(assets);

  // Sync light/dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem('gridcraft_theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const commitCampaign = useCallback(
    (nextBrand: BrandConfig, nextPosts: PostContent[], coalesceKey?: string) => {
      setBrand(nextBrand);
      setPosts(nextPosts);

      const now = Date.now();
      const shouldCoalesce =
        Boolean(coalesceKey) &&
        lastCoalesceRef.current.key === coalesceKey &&
        now - lastCoalesceRef.current.ts < 650;

      lastCoalesceRef.current = { key: coalesceKey || '', ts: now };

      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        if (shouldCoalesce && sliced.length > 1) {
          const updated = [...sliced];
          updated[updated.length - 1] = { brand: nextBrand, posts: nextPosts };
          return updated;
        }
        const appended = [...sliced, { brand: nextBrand, posts: nextPosts }];
        if (appended.length > MAX_HISTORY) {
          const trimmed = appended.slice(appended.length - MAX_HISTORY);
          setHistoryIndex(trimmed.length - 1);
          return trimmed;
        }
        setHistoryIndex(appended.length - 1);
        return appended;
      });
    },
    [historyIndex],
  );

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  const handleUndo = useCallback(() => {
    if (historyIndex <= 0) return;
    const targetIdx = historyIndex - 1;
    const snap = history[targetIdx];
    if (!snap) return;
    setHistoryIndex(targetIdx);
    setBrand(snap.brand);
    setPosts(snap.posts);
  }, [history, historyIndex]);

  const handleRedo = useCallback(() => {
    if (historyIndex >= history.length - 1) return;
    const targetIdx = historyIndex + 1;
    const snap = history[targetIdx];
    if (!snap) return;
    setHistoryIndex(targetIdx);
    setBrand(snap.brand);
    setPosts(snap.posts);
  }, [history, historyIndex]);

  // Global Cmd/Ctrl+Z and Cmd/Ctrl+Shift+Z keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const target = e.target as HTMLElement | null;
      const isTextField =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;
      if (isTextField) return;

      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (
        (e.key.toLowerCase() === 'z' && e.shiftKey) ||
        e.key.toLowerCase() === 'y'
      ) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  // Initialize starter transparent product & object PNGs on mount
  useEffect(() => {
    const starter = createStarterAssets(
      DEFAULT_BRAND_CONFIG.palette[0],
      DEFAULT_BRAND_CONFIG.palette[1],
    );
    setAssets(starter);
    const productIds = starter.filter((a) => a.kind === 'product').map((a) => a.id);
    const objectIds = starter.filter((a) => a.kind === 'object').map((a) => a.id);
    const initializedPosts = buildDefaultPostsForBrand(
      DEFAULT_BRAND_CONFIG,
      productIds,
      objectIds,
    ).map((post, idx) => ({
      ...post,
      productAssetId:
        idx === 0 || idx === 1 ? productIds[idx % productIds.length] : undefined,
      objectAssetIds:
        idx === 2 || idx === 3
          ? [objectIds[idx % objectIds.length]].filter(Boolean)
          : [],
    }));
    setPosts(initializedPosts);
    setHistory([{ brand: DEFAULT_BRAND_CONFIG, posts: initializedPosts }]);
    setHistoryIndex(0);
  }, []);

  // Check server health / Gemini key availability
  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => setHasGeminiKey(Boolean(d.hasGeminiKey)))
      .catch(() => setHasGeminiKey(false));
  }, []);

  const activePost = posts.find((p) => p.id === activePostId) ?? posts[0];

  const handleUpdateBrand = useCallback(
    (patch: Partial<BrandConfig>) => {
      const currBrand = brandRef.current;
      const currPosts = postsRef.current;
      const nextBrand = { ...currBrand, ...patch };
      const nextPosts =
        patch.ctaText !== undefined
          ? currPosts.map((p) => ({ ...p, ctaLabel: patch.ctaText || currBrand.ctaText }))
          : currPosts;
      const key = Object.keys(patch).sort().join(',');
      commitCampaign(nextBrand, nextPosts, `brand:${key}`);
    },
    [commitCampaign],
  );

  const handleChangePostCount = (count: 3 | 4 | 5 | 6) => {
    const nextBrand = { ...brand, postCount: count };
    let nextPosts: PostContent[];

    if (count <= posts.length) {
      nextPosts = posts.slice(0, count);
      if (!nextPosts.some((p) => p.id === activePostId)) {
        setActivePostId(nextPosts[0].id);
      }
    } else {
      const productIds = assets.filter((a) => a.kind === 'product').map((a) => a.id);
      const objectIds = assets.filter((a) => a.kind === 'object').map((a) => a.id);
      const regenerated = buildDefaultPostsForBrand(nextBrand, productIds, objectIds);
      nextPosts = regenerated.map((p, idx) => (idx < posts.length ? posts[idx] : p));
    }
    commitCampaign(nextBrand, nextPosts);
  };

  const handleSelectStyle = (styleId: DesignStyleId) => {
    const preset = getStylePreset(styleId);
    const nextBrand: BrandConfig = {
      ...brand,
      styleId,
      displayFont: preset.displayFont,
      bodyFont: preset.bodyFont,
    };
    const nextPosts = posts.map((post, idx) => ({
      ...post,
      layoutVariant: preset.layouts[idx % preset.layouts.length],
      polarity: preset.polarities[idx % preset.polarities.length],
    }));
    commitCampaign(nextBrand, nextPosts);
  };

  const handleUpdatePaletteColor = (index: 0 | 1 | 2 | 3, hex: string) => {
    const nextPalette = [...brand.palette] as BrandConfig['palette'];
    nextPalette[index] = hex;
    commitCampaign({ ...brand, palette: nextPalette }, posts, `palette:${index}`);
  };

  const handleRandomize = () => {
    const seed = Math.floor(Math.random() * 100000);
    const { brand: nextBrand, posts: nextPosts } = randomizeCampaignConfig(
      brand,
      posts,
      seed,
    );
    commitCampaign(nextBrand, nextPosts);
  };

  const handleApplyBrandDoc = (parsed: ParsedBrandDoc) => {
    const nextPalette =
      parsed.colors.length > 0 ? enforceFourColorPalette(parsed.colors) : brand.palette;
    const nextBrand: BrandConfig = {
      ...brand,
      brandName: parsed.brandName || brand.brandName,
      handle: parsed.handle || brand.handle,
      website: parsed.website || brand.website,
      tagline: parsed.tagline || brand.tagline,
      displayFont: parsed.fonts[0] || brand.displayFont,
      bodyFont: parsed.fonts[1] || brand.bodyFont,
      palette: nextPalette,
    };

    const nextPosts =
      parsed.sampleHeadlines.length > 0
        ? posts.map((post, idx) => {
            const sample = parsed.sampleHeadlines[idx % parsed.sampleHeadlines.length];
            const words = sample.split(/\s+/);
            const splitAt = Math.max(1, Math.ceil(words.length / 2));
            const line1 = words.slice(0, splitAt).join(' ');
            const line2 = words.slice(splitAt).join(' ') || nextBrand.tagline;
            return {
              ...post,
              headlineLine1: line1,
              headlineLine2: line2,
              accentWord: words[words.length - 1] || '',
            };
          })
        : posts;

    commitCampaign(nextBrand, nextPosts);
  };

  const handleUploadAssets = (files: FileList, kind: 'product' | 'object') => {
    Array.from(files).forEach((file, fileIndex) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== 'string') return;
        const newAsset: AttachedAsset = {
          id: `upload-${Date.now()}-${fileIndex}`,
          name: file.name,
          kind,
          dataUrl: reader.result,
          blurBackground: kind === 'product',
          blurRadius: 28,
          scale: 1,
          offsetX: 0,
          offsetY: 0,
        };
        setAssets((prev) => [newAsset, ...prev]);
        setPosts((prev) =>
          prev.map((p) => {
            if (p.id !== activePost?.id) return p;
            if (kind === 'product') {
              return { ...p, productAssetId: newAsset.id };
            }
            return { ...p, objectAssetIds: [...p.objectAssetIds, newAsset.id] };
          }),
        );
      };
      reader.readAsDataURL(file);
    });
  };

  const handleUpdateAsset = (assetId: string, patch: Partial<AttachedAsset>) => {
    setAssets((prev) => prev.map((a) => (a.id === assetId ? { ...a, ...patch } : a)));
  };

  const handleDeleteAsset = (assetId: string) => {
    setAssets((prev) => prev.filter((a) => a.id !== assetId));
    setPosts((prev) =>
      prev.map((p) => ({
        ...p,
        productAssetId: p.productAssetId === assetId ? undefined : p.productAssetId,
        objectAssetIds: p.objectAssetIds.filter((id) => id !== assetId),
      })),
    );
  };

  const handleUpdatePost = useCallback(
    (postId: string, patch: Partial<PostContent>) => {
      const currBrand = brandRef.current;
      const currPosts = postsRef.current;
      const nextPosts = currPosts.map((p) => (p.id === postId ? { ...p, ...patch } : p));
      const key = Object.keys(patch).sort().join(',');
      commitCampaign(currBrand, nextPosts, `post:${postId}:${key}`);
    },
    [commitCampaign],
  );

  const handleToggleLayer = (postId: string, layerId: SvgLayerId) => {
    const nextPosts = posts.map((p) =>
      p.id === postId
        ? {
            ...p,
            layers: p.layers.map((l) =>
              l.id === layerId ? { ...l, visible: !l.visible } : l,
            ),
          }
        : p,
    );
    commitCampaign(brand, nextPosts);
  };

  const handleMoveLayer = (
    postId: string,
    layerId: SvgLayerId,
    direction: 'up' | 'down',
  ) => {
    const nextPosts = posts.map((p) =>
      p.id === postId
        ? { ...p, layers: movePostLayer(p.layers, layerId, direction) }
        : p,
    );
    commitCampaign(brand, nextPosts);
  };

  const handleSetLayerColor = (
    postId: string,
    layerId: SvgLayerId,
    color: string | undefined,
  ) => {
    const nextPosts = posts.map((p) =>
      p.id === postId
        ? {
            ...p,
            layers: p.layers.map((l) =>
              l.id === layerId ? { ...l, colorOverride: color } : l,
            ),
          }
        : p,
    );
    commitCampaign(brand, nextPosts, `layercolor:${postId}:${layerId}`);
  };

  const handleGenerateAiCopy = async () => {
    setAiCopyLoading(true);
    setAiCopyError(null);
    try {
      const styleName = getStylePreset(brand.styleId).name;
      const resp = await fetch('/api/campaign/copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brandName: brand.brandName,
          productName: brand.productName,
          productCategory: brand.productCategory,
          tagline: brand.tagline,
          postCount: brand.postCount,
          styleName,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setAiCopyError(data.error || 'Failed to generate AI campaign copy.');
        return;
      }
      if (Array.isArray(data.posts) && data.posts.length > 0) {
        const nextPosts = posts.map((p, idx) => {
          const gen = data.posts[idx % data.posts.length];
          return {
            ...p,
            kicker: gen.kicker || p.kicker,
            headlineLine1: gen.headlineLine1 || p.headlineLine1,
            headlineLine2: gen.headlineLine2 || p.headlineLine2,
            accentWord: gen.accentWord || p.accentWord,
            subcopy: gen.subcopy || p.subcopy,
            badges:
              Array.isArray(gen.badges) && gen.badges.length > 0
                ? gen.badges.slice(0, 3)
                : p.badges,
          };
        });
        commitCampaign(brand, nextPosts);
      }
    } catch {
      setAiCopyError('Network error while generating campaign copy.');
    } finally {
      setAiCopyLoading(false);
    }
  };

  const handleExportAll = () => {
    posts.forEach((post, i) => {
      setTimeout(() => {
        const svg = renderPostToSvg(post, brand, assets);
        downloadSvgFile(
          svg,
          `${brand.brandName.toLowerCase().replace(/\s+/g, '-')}-post-${post.index + 1}.svg`,
        );
      }, i * 160);
    });
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F5F2EC] text-[#222831] transition-colors dark:bg-[#181C23] dark:text-[#DFD0B8]">
      <TopBar
        activeSection={sidebarTab}
        viewMode={viewMode}
        postCount={posts.length}
        onSelectNav={(section, mode) => {
          setSidebarTab(section);
          if (mode) setViewMode(mode);
        }}
        onExportAll={handleExportAll}
      />

      <div className="flex flex-1 flex-col lg:flex-row lg:overflow-hidden lg:h-[calc(100vh-61px)]">
        {/* Left Controls Rail */}
        <BrandSidebar
          activeTab={sidebarTab}
          onChangeTab={setSidebarTab}
          brand={brand}
          assets={assets}
          activePostProductAssetId={activePost?.productAssetId}
          activePostObjectAssetIds={activePost?.objectAssetIds ?? []}
          onUpdateBrand={handleUpdateBrand}
          onSelectStyle={handleSelectStyle}
          onUpdatePaletteColor={handleUpdatePaletteColor}
          onRandomize={handleRandomize}
          onApplyBrandDoc={handleApplyBrandDoc}
          onUploadAssets={handleUploadAssets}
          onUpdateAsset={handleUpdateAsset}
          onDeleteAsset={handleDeleteAsset}
          onAssignProductAssetToActive={(assetId) =>
            activePost && handleUpdatePost(activePost.id, { productAssetId: assetId })
          }
          onToggleObjectAssetOnActive={(assetId) => {
            if (!activePost) return;
            const exists = activePost.objectAssetIds.includes(assetId);
            const nextIds = exists
              ? activePost.objectAssetIds.filter((id) => id !== assetId)
              : [...activePost.objectAssetIds, assetId];
            handleUpdatePost(activePost.id, { objectAssetIds: nextIds });
          }}
          onApplyProductAcrossAll={(assetId) => {
            const nextPosts = posts.map((p) => ({ ...p, productAssetId: assetId }));
            commitCampaign(brand, nextPosts);
          }}
          onGenerateAiCopy={handleGenerateAiCopy}
          aiCopyLoading={aiCopyLoading}
          aiCopyError={aiCopyError}
          parseBrandDocFn={parseBrandDocument}
          hasGeminiKey={hasGeminiKey}
        />

        {/* Center Campaign Grid / Focus Canvas Stage */}
        <main className="order-1 lg:order-2 flex-1 flex flex-col overflow-y-auto studio-artboard">
          {/* Workspace Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 bg-white/90 px-5 py-2.5 backdrop-blur-xs transition-colors dark:border-[#393E46] dark:bg-[#222831]/90">
            <div className="flex flex-wrap items-center gap-3">
              {/* Post Count (3 to 6) */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-neutral-500 dark:text-[#948979]">Posts</span>
                <div className="flex items-center gap-0.5 rounded-lg bg-neutral-100 p-0.5 dark:bg-[#181C23]">
                  {([3, 4, 5, 6] as const).map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => handleChangePostCount(count)}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold font-mono transition-colors ${
                        brand.postCount === count
                          ? 'bg-white text-neutral-950 shadow-xs dark:bg-[#393E46] dark:text-[#DFD0B8]'
                          : 'text-neutral-600 hover:text-neutral-950 dark:text-[#948979] dark:hover:text-[#DFD0B8]'
                      }`}
                    >
                      {count}
                    </button>
                  ))}
                </div>
              </div>

              {/* Aspect Ratio */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-neutral-500 dark:text-[#948979]">Format</span>
                <div className="flex items-center gap-0.5 rounded-lg bg-neutral-100 p-0.5 dark:bg-[#181C23]">
                  {(['4:5', '1:1', '16:9'] as AspectRatioId[]).map((ratio) => (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() => handleUpdateBrand({ aspectRatio: ratio })}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold font-mono transition-colors whitespace-nowrap ${
                        brand.aspectRatio === ratio
                          ? 'bg-white text-neutral-950 shadow-xs dark:bg-[#393E46] dark:text-[#DFD0B8]'
                          : 'text-neutral-600 hover:text-neutral-950 dark:text-[#948979] dark:hover:text-[#DFD0B8]'
                      }`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Undo / Redo */}
              <div className="flex items-center gap-1 rounded-lg border border-neutral-200 bg-white p-0.5 dark:border-[#393E46] dark:bg-[#181C23]">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={!canUndo}
                  title="Undo (Ctrl/Cmd+Z)"
                  aria-label="Undo last campaign change"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-neutral-700 transition-colors hover:bg-neutral-100 disabled:opacity-35 dark:text-[#DFD0B8] dark:hover:bg-[#393E46]"
                >
                  <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={!canRedo}
                  title="Redo (Ctrl/Cmd+Shift+Z)"
                  aria-label="Redo campaign change"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-neutral-700 transition-colors hover:bg-neutral-100 disabled:opacity-35 dark:text-[#DFD0B8] dark:hover:bg-[#393E46]"
                >
                  <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleRandomize}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-800 transition-colors hover:border-neutral-400 whitespace-nowrap dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8] dark:hover:border-[#948979]"
              >
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                Randomize Consistent Set
              </button>

              <div className="flex items-center gap-0.5 rounded-lg bg-neutral-100 p-0.5 dark:bg-[#181C23]">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                    viewMode === 'grid'
                      ? 'bg-white text-neutral-950 shadow-xs dark:bg-[#393E46] dark:text-[#DFD0B8]'
                      : 'text-neutral-600 hover:text-neutral-950 dark:text-[#948979] dark:hover:text-[#DFD0B8]'
                  }`}
                >
                  <Grid className="h-3 w-3" aria-hidden="true" />
                  Grid
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('focus')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                    viewMode === 'focus'
                      ? 'bg-white text-neutral-950 shadow-xs dark:bg-[#393E46] dark:text-[#DFD0B8]'
                      : 'text-neutral-600 hover:text-neutral-950 dark:text-[#948979] dark:hover:text-[#DFD0B8]'
                  }`}
                >
                  <Maximize2 className="h-3 w-3" aria-hidden="true" />
                  Focus
                </button>
              </div>

              {/* Light / Dark Studio Theme Toggle */}
              <button
                type="button"
                data-testid="theme-toggle"
                onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
                aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
                title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} studio theme`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-neutral-800 transition-colors hover:border-neutral-400 whitespace-nowrap dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8] dark:hover:border-[#948979]"
              >
                {theme === 'light' ? (
                  <>
                    <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Dark</span>
                  </>
                ) : (
                  <>
                    <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Light</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Grid / Focus Viewport */}
          <div className="flex-1 p-5 lg:p-6">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h1 className="font-display text-xl font-bold tracking-tight text-neutral-950 dark:text-[#DFD0B8]">
                  {brand.brandName} · {brand.productName} Campaign
                </h1>
                <p className="text-xs text-neutral-500 dark:text-[#948979]">
                  Click any headline or text on a card to edit live, or select a post to hide, reorder, and restyle SVG layers.
                </p>
              </div>
              <div className="flex items-center gap-1.5" aria-label="Active 4-color brand palette">
                {brand.palette.map((hex, i) => (
                  <span
                    key={i}
                    title={hex}
                    className="h-4 w-4 rounded-full border border-black/15 dark:border-white/20"
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <span className="ml-1 text-xs font-mono text-neutral-600 dark:text-[#948979]">
                  {getStylePreset(brand.styleId).name}
                </span>
              </div>
            </div>

            {viewMode === 'grid' ? (
              <div
                data-testid="campaign-grid"
                className={`grid gap-4 ${
                  deferredBrand.aspectRatio === '16:9'
                    ? 'grid-cols-1 xl:grid-cols-2'
                    : deferredPosts.length <= 4
                      ? 'grid-cols-1 sm:grid-cols-2'
                      : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
                }`}
              >
                {deferredPosts.map((post) => (
                  <SvgPostCard
                    key={post.id}
                    post={post}
                    brand={deferredBrand}
                    assets={deferredAssets}
                    isSelected={post.id === activePost?.id}
                    isFocusView={false}
                    hoveredLayerId={hoveredLayerId}
                    onSelect={() => setActivePostId(post.id)}
                    onOpenFocus={() => setViewMode('focus')}
                    onUpdateField={(field, value) => {
                      if (field === 'website' || field === 'brandName' || field === 'handle') {
                        handleUpdateBrand({ [field]: value });
                      } else {
                        handleUpdatePost(post.id, { [field]: value });
                      }
                    }}
                    onUpdateBadge={(badgeIdx, value) => {
                      const nextBadges = [...post.badges];
                      nextBadges[badgeIdx] = value;
                      handleUpdatePost(post.id, { badges: nextBadges });
                    }}
                  />
                ))}
              </div>
            ) : (
              activePost && (
                <div className="mx-auto max-w-xl space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {posts.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setActivePostId(p.id)}
                          className={`rounded-md px-2.5 py-1 text-xs font-mono font-semibold transition-colors ${
                            p.id === activePost.id
                              ? 'bg-neutral-950 text-white dark:bg-[#DFD0B8] dark:text-[#222831]'
                              : 'bg-white border border-neutral-200 text-neutral-700 hover:border-neutral-400 dark:bg-[#222831] dark:border-[#393E46] dark:text-[#DFD0B8]'
                          }`}
                        >
                          {String(p.index + 1).padStart(2, '0')}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setViewMode('grid')}
                      className="text-xs font-semibold text-neutral-700 hover:text-neutral-950 underline underline-offset-4 dark:text-[#DFD0B8] dark:hover:text-white"
                    >
                      Back to {posts.length}-post grid
                    </button>
                  </div>

                  <SvgPostCard
                    post={activePost}
                    brand={deferredBrand}
                    assets={deferredAssets}
                    isSelected={true}
                    isFocusView={true}
                    hoveredLayerId={hoveredLayerId}
                    onSelect={() => {}}
                    onUpdateField={(field, value) => {
                      if (field === 'website' || field === 'brandName' || field === 'handle') {
                        handleUpdateBrand({ [field]: value });
                      } else {
                        handleUpdatePost(activePost.id, { [field]: value });
                      }
                    }}
                    onUpdateBadge={(badgeIdx, value) => {
                      const nextBadges = [...activePost.badges];
                      nextBadges[badgeIdx] = value;
                      handleUpdatePost(activePost.id, { badges: nextBadges });
                    }}
                  />
                </div>
              )
            )}
          </div>
        </main>

        {/* Right Layer Inspector */}
        {activePost && (
          <LayerInspector
            post={activePost}
            totalPosts={posts.length}
            brand={brand}
            assets={assets}
            onUpdatePost={(patch) => handleUpdatePost(activePost.id, patch)}
            onToggleLayer={(layerId) => handleToggleLayer(activePost.id, layerId)}
            onMoveLayer={(layerId, dir) => handleMoveLayer(activePost.id, layerId, dir)}
            onSetLayerColor={(layerId, color) =>
              handleSetLayerColor(activePost.id, layerId, color)
            }
            onUpdateAssetBlur={(assetId, blurBackground) =>
              handleUpdateAsset(assetId, { blurBackground })
            }
            onHoverLayer={setHoveredLayerId}
          />
        )}
      </div>
    </div>
  );
}
