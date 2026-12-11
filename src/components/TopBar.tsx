import React from 'react';
import { Download } from 'lucide-react';

export type SidebarTab = 'campaign' | 'brand-doc' | 'assets';

interface TopBarProps {
  activeSection: SidebarTab;
  viewMode: 'grid' | 'focus';
  onSelectNav: (section: SidebarTab, mode?: 'grid' | 'focus') => void;
  onExportAll: () => void;
  postCount: number;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  viewMode,
  onSelectNav,
  onExportAll,
  postCount,
}) => {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-8 border-b border-[#DFD0B8] bg-white/95 px-6 py-3.5 backdrop-blur-sm transition-colors dark:border-[#393E46] dark:bg-[#222831]/95">
      {/* Zone 1: Single text element wordmark */}
      <a
        href="#top"
        onClick={(e) => {
          e.preventDefault();
          onSelectNav('campaign', 'grid');
        }}
        className="font-display text-lg font-extrabold tracking-tight text-[#222831] whitespace-nowrap shrink-0 dark:text-[#DFD0B8]"
      >
        GridCraft Studio
      </a>

      {/* Zone 2: 4 clean single-line navigation links */}
      <nav aria-label="Workspace navigation" className="hidden md:flex items-center gap-7 text-sm font-medium text-[#393E46] dark:text-[#DFD0B8]/70">
        <button
          type="button"
          onClick={() => onSelectNav('campaign', 'grid')}
          className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
            activeSection === 'campaign' && viewMode === 'grid'
              ? 'border-[#222831] text-[#222831] dark:border-[#DFD0B8] dark:text-[#DFD0B8]'
              : 'border-transparent hover:text-[#222831] dark:hover:text-[#DFD0B8]'
          }`}
        >
          Campaign Grid
        </button>
        <button
          type="button"
          onClick={() => onSelectNav('campaign', 'focus')}
          className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
            viewMode === 'focus'
              ? 'border-[#222831] text-[#222831] dark:border-[#DFD0B8] dark:text-[#DFD0B8]'
              : 'border-transparent hover:text-[#222831] dark:hover:text-[#DFD0B8]'
          }`}
        >
          Layer Editor
        </button>
        <button
          type="button"
          onClick={() => onSelectNav('brand-doc')}
          className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
            activeSection === 'brand-doc'
              ? 'border-[#222831] text-[#222831] dark:border-[#DFD0B8] dark:text-[#DFD0B8]'
              : 'border-transparent hover:text-[#222831] dark:hover:text-[#DFD0B8]'
          }`}
        >
          Brand Import
        </button>
        <button
          type="button"
          onClick={() => onSelectNav('assets')}
          className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
            activeSection === 'assets'
              ? 'border-[#222831] text-[#222831] dark:border-[#DFD0B8] dark:text-[#DFD0B8]'
              : 'border-transparent hover:text-[#222831] dark:hover:text-[#DFD0B8]'
          }`}
        >
          PNG Assets
        </button>
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onExportAll}
          className="inline-flex items-center gap-2 rounded-lg bg-[#222831] px-4 py-2 text-xs font-semibold text-[#DFD0B8] transition-colors hover:bg-[#393E46] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#222831] dark:bg-[#DFD0B8] dark:text-[#222831] dark:hover:bg-[#E7DAC5] dark:focus-visible:outline-[#DFD0B8]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export {postCount} SVGs
        </button>
      </div>
    </header>
  );
};
