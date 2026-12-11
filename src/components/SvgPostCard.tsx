import React, { useMemo, useState } from 'react';
import { Check, Download, Layers, X } from 'lucide-react';
import type { AttachedAsset, BrandConfig, PostContent, SvgLayerId } from '../types/campaign';
import { getDimensionsForAspect, renderPostToSvg } from '../utils/svgEngine';
import { downloadPngFromSvg, downloadSvgFile, sanitizeSvgMarkup } from '../utils/exportHelpers';

interface SvgPostCardProps {
  post: PostContent;
  brand: BrandConfig;
  assets: AttachedAsset[];
  isSelected: boolean;
  isFocusView: boolean;
  hoveredLayerId?: SvgLayerId | null;
  onSelect: () => void;
  onUpdateField: (field: 'kicker' | 'headlineLine1' | 'headlineLine2' | 'subcopy' | 'ctaLabel' | 'website' | 'brandName' | 'handle', value: string) => void;
  onUpdateBadge: (badgeIdx: number, value: string) => void;
  onOpenFocus?: () => void;
}

interface InlineEditState {
  field: string;
  label: string;
  value: string;
  initialValue: string;
}

const SvgPostCardInner: React.FC<SvgPostCardProps> = ({
  post,
  brand,
  assets,
  isSelected,
  isFocusView,
  hoveredLayerId,
  onSelect,
  onUpdateField,
  onUpdateBadge,
  onOpenFocus,
}) => {
  const [inlineEdit, setInlineEdit] = useState<InlineEditState | null>(null);
  const [exportingPng, setExportingPng] = useState(false);

  const sanitizedSvg = useMemo(() => {
    const raw = renderPostToSvg(post, brand, assets);
    return sanitizeSvgMarkup(raw);
  }, [post, brand, assets]);

  const { width, height } = getDimensionsForAspect(brand.aspectRatio);
  const visibleLayersCount = post.layers.filter((l) => l.visible).length;

  const applyFieldValue = (field: string, value: string) => {
    if (field.startsWith('badge-')) {
      const idx = Number(field.replace('badge-', ''));
      onUpdateBadge(idx, value);
    } else {
      onUpdateField(
        field as Parameters<typeof onUpdateField>[0],
        value,
      );
    }
  };

  const handleSvgClick = (e: React.MouseEvent<HTMLDivElement>) => {
    onSelect();
    const target = e.target as HTMLElement | null;
    const editableEl = target?.closest?.('[data-editable]') as HTMLElement | null;
    if (!editableEl) return;

    const field = editableEl.getAttribute('data-editable');
    if (!field) return;

    e.stopPropagation();
    let currentVal = '';
    let label = 'Edit Text';
    if (field === 'headlineLine1') {
      currentVal = post.headlineLine1;
      label = 'Headline Line 1';
    } else if (field === 'headlineLine2') {
      currentVal = post.headlineLine2;
      label = 'Headline Line 2';
    } else if (field === 'kicker') {
      currentVal = post.kicker;
      label = 'Kicker';
    } else if (field === 'subcopy') {
      currentVal = post.subcopy;
      label = 'Subcopy';
    } else if (field === 'ctaLabel') {
      currentVal = post.ctaLabel;
      label = 'CTA Label';
    } else if (field === 'website') {
      currentVal = brand.website;
      label = 'Website';
    } else if (field === 'brandName') {
      currentVal = brand.brandName;
      label = 'Brand Name';
    } else if (field === 'handle') {
      currentVal = brand.handle;
      label = 'Social Handle';
    } else if (field.startsWith('badge-')) {
      const idx = Number(field.replace('badge-', ''));
      currentVal = post.badges[idx] ?? '';
      label = `Badge ${idx + 1}`;
    }

    setInlineEdit({ field, label, value: currentVal, initialValue: currentVal });
  };

  const commitInlineEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inlineEdit) return;
    applyFieldValue(inlineEdit.field, inlineEdit.value);
    setInlineEdit(null);
  };

  const cancelInlineEdit = () => {
    if (inlineEdit && inlineEdit.value !== inlineEdit.initialValue) {
      applyFieldValue(inlineEdit.field, inlineEdit.initialValue);
    }
    setInlineEdit(null);
  };

  const handleDownloadSvg = (e: React.MouseEvent) => {
    e.stopPropagation();
    const raw = renderPostToSvg(post, brand, assets);
    downloadSvgFile(raw, `${brand.brandName.toLowerCase().replace(/\s+/g, '-')}-post-${post.index + 1}.svg`);
  };

  const handleDownloadPng = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setExportingPng(true);
    try {
      const raw = renderPostToSvg(post, brand, assets);
      await downloadPngFromSvg(
        raw,
        width,
        height,
        `${brand.brandName.toLowerCase().replace(/\s+/g, '-')}-post-${post.index + 1}.png`,
      );
    } finally {
      setExportingPng(false);
    }
  };

  return (
    <article
      data-testid={`post-card-${post.index + 1}`}
      onClick={onSelect}
      className={`group relative flex flex-col rounded-xl border bg-white p-3 shadow-xs transition-all dark:bg-[#222831] ${
        isSelected
          ? 'border-[#222831] ring-2 ring-[#222831]/15 dark:border-[#DFD0B8] dark:ring-[#DFD0B8]/20'
          : 'border-neutral-200 hover:border-neutral-400 dark:border-[#393E46] dark:hover:border-[#948979]'
      }`}
    >
      {/* Interactive SVG Canvas */}
      <div
        onClick={handleSvgClick}
        style={{ aspectRatio: `${width} / ${height}` }}
        data-highlight-layer={isSelected && hoveredLayerId ? hoveredLayerId : undefined}
        title="Click any text in the post to edit it directly"
        className={`svg-stage relative w-full overflow-hidden rounded-lg bg-neutral-100 dark:bg-[#181C23] ${
          isFocusView ? 'max-h-[680px] mx-auto' : ''
        }`}
        dangerouslySetInnerHTML={{ __html: sanitizedSvg }}
      />

      {/* Inline Click-to-Edit Popover */}
      {inlineEdit && (
        <form
          onSubmit={commitInlineEdit}
          onClick={(e) => e.stopPropagation()}
          className="mt-2.5 flex items-center gap-2 rounded-lg border border-neutral-300 bg-neutral-50 p-2 dark:border-[#393E46] dark:bg-[#181C23]"
        >
          <label className="sr-only" htmlFor={`inline-edit-${post.id}`}>
            {inlineEdit.label}
          </label>
          <input
            id={`inline-edit-${post.id}`}
            autoFocus
            type="text"
            value={inlineEdit.value}
            onChange={(e) => {
              const nextVal = e.target.value;
              setInlineEdit({ ...inlineEdit, value: nextVal });
              applyFieldValue(inlineEdit.field, nextVal);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                cancelInlineEdit();
              }
            }}
            placeholder={inlineEdit.label}
            className="min-w-0 flex-1 rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-900 focus:border-neutral-950 focus:outline-none dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8] dark:focus:border-[#DFD0B8]"
          />
          <button
            type="submit"
            aria-label="Apply text edit"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-[#DFD0B8] dark:text-[#222831] dark:hover:bg-[#E7DAC5]"
          >
            <Check className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Cancel text edit"
            onClick={cancelInlineEdit}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100 dark:border-[#393E46] dark:bg-[#2A303B] dark:text-[#DFD0B8] dark:hover:bg-[#393E46]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </form>
      )}

      {/* Clean Unboxed Metadata & Action Footer */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 px-0.5">
        <div className="flex items-center gap-1 text-[11px] text-neutral-500 font-mono whitespace-nowrap dark:text-[#948979]">
          <span className="font-semibold text-neutral-900 dark:text-[#DFD0B8]">
            {String(post.index + 1).padStart(2, '0')}
          </span>
          <span aria-hidden="true">·</span>
          <span className="capitalize">{post.polarity}</span>
          <span aria-hidden="true">·</span>
          <span>{visibleLayersCount}/{post.layers.length}</span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {!isFocusView && onOpenFocus && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect();
                onOpenFocus();
              }}
              aria-label={`Inspect layers for post ${post.index + 1}`}
              className="inline-flex items-center gap-1 rounded-md border border-neutral-200 px-1.5 py-1 text-[11px] font-medium text-neutral-700 transition-colors hover:border-neutral-400 hover:text-neutral-950 dark:border-[#393E46] dark:text-[#DFD0B8]/80 dark:hover:border-[#948979] dark:hover:text-[#DFD0B8]"
            >
              <Layers className="h-3 w-3" aria-hidden="true" />
              Focus
            </button>
          )}
          <button
            type="button"
            onClick={handleDownloadSvg}
            aria-label={`Download post ${post.index + 1} as SVG`}
            className="inline-flex items-center gap-1 rounded-md border border-neutral-200 px-1.5 py-1 text-[11px] font-medium text-neutral-700 transition-colors hover:border-neutral-400 hover:text-neutral-950 dark:border-[#393E46] dark:text-[#DFD0B8]/80 dark:hover:border-[#948979] dark:hover:text-[#DFD0B8]"
          >
            <Download className="h-3 w-3" aria-hidden="true" />
            SVG
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={exportingPng}
            aria-label={`Download post ${post.index + 1} as PNG`}
            className="inline-flex items-center rounded-md border border-neutral-200 px-1.5 py-1 text-[11px] font-medium text-neutral-700 transition-colors hover:border-neutral-400 hover:text-neutral-950 disabled:opacity-50 dark:border-[#393E46] dark:text-[#DFD0B8]/80 dark:hover:border-[#948979] dark:hover:text-[#DFD0B8]"
          >
            PNG
          </button>
        </div>
      </div>
    </article>
  );
};

export const SvgPostCard = React.memo(SvgPostCardInner);
