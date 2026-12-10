// SPDX-License-Identifier: AGPL-3.0-or-later

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  ChevronDown,
  GripVertical,
  Search,
  Star,
  X,
} from 'lucide-react';
import {
  CONFUSED_PROPERTIES,
  ConfusedProperty,
  SUGGESTED_RESOURCES,
  SuggestedResource,
} from '../data/properties';
import {
  FAVORITES_COOKIE_VERSION,
  FavoriteToken,
  parseFavoriteToken,
} from '../utils/favoritesCookie';

export interface FavoritesOutOfDateInfo {
  cookieVersion: number | null;
}

interface FavoritesSectionProps {
  favoriteTokens: FavoriteToken[];
  outOfDateInfo: FavoritesOutOfDateInfo | null;
  onDismissOutOfDate: () => void;
  onToggleFavoriteApp: (id: string, anchorEl?: HTMLElement | null) => void;
  onToggleFavoriteResource: (url: string, anchorEl?: HTMLElement | null) => void;
  onReorderFavorites: (nextTokens: FavoriteToken[]) => void;
  onClearFavorites: () => void;
}

type TypeFilter = 'all' | 'app' | 'resource';

type FavoriteEntry =
  | {
      kind: 'app';
      token: FavoriteToken;
      key: string;
      orderIndex: number;
      category: string;
      app: ConfusedProperty;
    }
  | {
      kind: 'resource';
      token: FavoriteToken;
      key: string;
      orderIndex: number;
      category: string;
      resource: SuggestedResource;
    };

function compileSearchRegex(raw: string): { regex: RegExp | null; error: string | null } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { regex: null, error: null };
  }

  try {
    const literalMatch = trimmed.match(/^\/(.+)\/([dgimsuvy]*)$/);
    if (literalMatch) {
      const safeFlags = literalMatch[2].replace(/[gy]/g, '');
      return { regex: new RegExp(literalMatch[1], safeFlags), error: null };
    }
    return { regex: new RegExp(trimmed, 'i'), error: null };
  } catch {
    return { regex: null, error: 'Invalid regex' };
  }
}

function reorderTokenArray(
  tokens: FavoriteToken[],
  fromIndex: number,
  toIndex: number
): FavoriteToken[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= tokens.length ||
    toIndex >= tokens.length
  ) {
    return tokens;
  }
  const next = [...tokens];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export const FavoritesSection: React.FC<FavoritesSectionProps> = ({
  favoriteTokens,
  outOfDateInfo,
  onDismissOutOfDate,
  onToggleFavoriteApp,
  onToggleFavoriteResource,
  onReorderFavorites,
  onClearFavorites,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const filterGroupRef = useRef<HTMLDivElement | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [openDropdown, setOpenDropdown] = useState<'type' | 'category' | null>(null);
  const [isModifying, setIsModifying] = useState(false);
  const [draggedToken, setDraggedToken] = useState<FavoriteToken | null>(null);
  const [dragOverToken, setDragOverToken] = useState<FavoriteToken | null>(null);

  useEffect(() => {
    if (!openDropdown) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (
        filterGroupRef.current &&
        !filterGroupRef.current.contains(e.target as Node)
      ) {
        setOpenDropdown(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openDropdown]);

  const entries = useMemo<FavoriteEntry[]>(() => {
    const appMap = new Map(CONFUSED_PROPERTIES.map((item) => [item.id, item]));
    const resourceMap = new Map(
      SUGGESTED_RESOURCES.map((item) => [item.url, item])
    );

    const items: FavoriteEntry[] = [];

    for (const token of favoriteTokens) {
      const parsed = parseFavoriteToken(token);
      if (!parsed) continue;

      if (parsed.kind === 'app') {
        const app = appMap.get(parsed.id);
        if (app) {
          items.push({
            kind: 'app',
            token,
            key: `app:${app.id}`,
            orderIndex: items.length,
            category: app.category,
            app,
          });
        }
      } else {
        const resource = resourceMap.get(parsed.url);
        if (resource) {
          items.push({
            kind: 'resource',
            token,
            key: `res:${resource.url}`,
            orderIndex: items.length,
            category: resource.category,
            resource,
          });
        }
      }
    }

    return items;
  }, [favoriteTokens]);

  const availableCategories = useMemo(() => {
    const categories = new Set<string>();
    for (const entry of entries) {
      if (typeFilter === 'all' || entry.kind === typeFilter) {
        categories.add(entry.category);
      }
    }
    return Array.from(categories).sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: 'base' })
    );
  }, [entries, typeFilter]);

  const activeCategoryFilter =
    categoryFilter === 'all' || availableCategories.includes(categoryFilter)
      ? categoryFilter
      : 'all';

  const { regex, error: regexError } = useMemo(
    () => compileSearchRegex(searchQuery),
    [searchQuery]
  );

  const isSearchActive = searchQuery.trim().length > 0;
  const isAllActive = typeFilter === 'all' && activeCategoryFilter === 'all';
  const isFiltered = !isAllActive || isSearchActive;

  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      if (typeFilter !== 'all' && entry.kind !== typeFilter) {
        return false;
      }

      if (
        activeCategoryFilter !== 'all' &&
        entry.category !== activeCategoryFilter
      ) {
        return false;
      }

      if (!regex) {
        return true;
      }

      if (entry.kind === 'app') {
        const { app } = entry;
        return (
          regex.test('app') ||
          regex.test(app.title) ||
          regex.test(app.subdomain) ||
          regex.test(app.modulePath) ||
          regex.test(app.category) ||
          regex.test(app.summary) ||
          regex.test(app.url)
        );
      }

      const { resource } = entry;
      return (
        regex.test('resource') ||
        regex.test(resource.title) ||
        regex.test(resource.domain) ||
        regex.test(resource.url) ||
        regex.test(resource.category) ||
        regex.test(resource.note)
      );
    });
  }, [entries, typeFilter, activeCategoryFilter, regex]);

  if (entries.length === 0) {
    if (!outOfDateInfo) {
      return null;
    }

    return (
      <section
        ref={sectionRef}
        id="favorites-warning"
        role="alert"
        aria-labelledby="favorites-out-of-date-heading"
        className="relative z-20 max-w-6xl mx-auto px-4 sm:px-6 pt-24 pb-4 scroll-mt-0"
      >
        <div className="border border-[#383838] bg-[#141414]/88 backdrop-blur-[2px]">
          <div className="h-[2px] w-full bg-[#c36a00]" />
          <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <AlertTriangle
                className="w-4 h-4 text-[#c36a00] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2 font-mono text-[11px] leading-4 font-bold uppercase tracking-wider text-[#c36a00] mb-1">
                  <span className="w-1.5 h-1.5 bg-[#c36a00] shrink-0" />
                  <h2 id="favorites-out-of-date-heading">
                    Favorites Out of Date
                  </h2>
                </div>
                <p className="text-xs leading-5 text-[#8c8c8c]">
                  {outOfDateInfo.cookieVersion !== null
                    ? `Saved favorites cookie (v${outOfDateInfo.cookieVersion}) does not match the current site catalog version (v${FAVORITES_COOKIE_VERSION}) and was not loaded.`
                    : `Saved favorites cookie does not match the current site catalog version (v${FAVORITES_COOKIE_VERSION}) and was not loaded.`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onDismissOutOfDate}
              className="px-3 py-1.5 min-h-[34px] text-[11px] leading-4 font-mono font-bold uppercase tracking-wider bg-[#0d0d0d] hover:bg-[#262626] text-[#8c8c8c] hover:text-[#f0f0f0] border border-[#383838] hover:border-[#c36a00] rounded-none transition-colors whitespace-nowrap shrink-0 cursor-pointer w-fit"
            >
              Dismiss
            </button>
          </div>
        </div>
      </section>
    );
  }

  const canReorder = isModifying && !isFiltered && entries.length > 1;

  const resetAllFilters = () => {
    setTypeFilter('all');
    setCategoryFilter('all');
    setSearchQuery('');
    setOpenDropdown(null);
  };

  const handleToggleModify = () => {
    setDraggedToken(null);
    setDragOverToken(null);
    setOpenDropdown(null);
    setIsModifying((prev) => !prev);
  };

  const handleSelectType = (nextType: TypeFilter) => {
    setTypeFilter(nextType);
    if (nextType !== 'all' && categoryFilter !== 'all') {
      const stillValid = entries.some(
        (entry) =>
          entry.kind === nextType && entry.category === categoryFilter
      );
      if (!stillValid) {
        setCategoryFilter('all');
      }
    }
    setOpenDropdown(null);
  };

  const handleSelectCategory = (nextCategory: string) => {
    setCategoryFilter(nextCategory);
    setOpenDropdown(null);
  };

  const handleDragStart = (
    e: React.DragEvent<HTMLElement>,
    token: FavoriteToken
  ) => {
    if (!canReorder) {
      e.preventDefault();
      return;
    }
    setDraggedToken(token);
    setDragOverToken(token);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', token);
  };

  const handleDragOver = (
    e: React.DragEvent<HTMLElement>,
    token: FavoriteToken
  ) => {
    if (!canReorder || !draggedToken) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverToken !== token) {
      setDragOverToken(token);
    }
  };

  const handleDrop = (
    e: React.DragEvent<HTMLElement>,
    targetToken: FavoriteToken
  ) => {
    e.preventDefault();
    if (!canReorder) {
      setDraggedToken(null);
      setDragOverToken(null);
      return;
    }

    const sourceToken =
      draggedToken || (e.dataTransfer.getData('text/plain') as FavoriteToken);
    const orderedTokens = entries.map((item) => item.token);
    const fromIndex = orderedTokens.indexOf(sourceToken);
    const toIndex = orderedTokens.indexOf(targetToken);

    setDraggedToken(null);
    setDragOverToken(null);

    if (fromIndex !== -1 && toIndex !== -1 && fromIndex !== toIndex) {
      onReorderFavorites(reorderTokenArray(orderedTokens, fromIndex, toIndex));
    }
  };

  const handleDragEnd = () => {
    setDraggedToken(null);
    setDragOverToken(null);
  };

  const handleRemoveApp = (id: string) => {
    if (!isModifying) return;
    if (entries.length <= 1) {
      setIsModifying(false);
      resetAllFilters();
    }
    onToggleFavoriteApp(id, sectionRef.current);
  };

  const handleRemoveResource = (url: string) => {
    if (!isModifying) return;
    if (entries.length <= 1) {
      setIsModifying(false);
      resetAllFilters();
    }
    onToggleFavoriteResource(url, sectionRef.current);
  };

  const hasOddTail = filteredEntries.length % 2 === 1;

  const typeButtonLabel =
    typeFilter === 'app'
      ? 'Type: Apps'
      : typeFilter === 'resource'
      ? 'Type: Resources'
      : 'Type';

  const categoryButtonLabel =
    activeCategoryFilter === 'all'
      ? 'Category'
      : `Category: ${activeCategoryFilter}`;

  return (
    <section
      ref={sectionRef}
      id="favorites"
      aria-labelledby="favorites-heading"
      className="relative z-20 max-w-6xl mx-auto px-4 sm:px-6 pt-24 pb-10 scroll-mt-0"
    >
      <div className="border border-[#383838] bg-[#141414]/88 backdrop-blur-[2px]">
        <div className="h-[2px] w-full bg-gradient-to-r from-[#c30800] via-[#c300bb] to-[#bbc300]" />

        <div className="p-6 backdrop-blur-sm bg-gradient-to-r from-[#c30800]/10 via-transparent to-transparent border-b border-[#2e2e2e] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs leading-4 text-[#8c8c8c] mb-1.5">
              Saved Applications &amp; Resources
            </p>
            <h2
              id="favorites-heading"
              className="text-xl sm:text-2xl leading-7 sm:leading-8 font-bold tracking-tight text-[#f0f0f0]"
            >
              00. Favorites
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isModifying && (
              <button
                type="button"
                onClick={() => {
                  setIsModifying(false);
                  resetAllFilters();
                  setDraggedToken(null);
                  setDragOverToken(null);
                  onClearFavorites();
                }}
                className="px-3 py-1.5 min-h-[34px] text-[11px] leading-4 font-mono font-bold uppercase tracking-wider bg-[#0d0d0d] hover:bg-[#262626] text-[#8c8c8c] hover:text-[#f0f0f0] border border-[#383838] hover:border-[#c30800] rounded-none transition-colors whitespace-nowrap shrink-0 cursor-pointer w-fit"
              >
                Clear All
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleModify}
              aria-pressed={isModifying}
              className={`px-3 py-1.5 min-h-[34px] text-[11px] leading-4 font-mono font-bold uppercase tracking-wider border rounded-none transition-colors whitespace-nowrap shrink-0 cursor-pointer w-fit ${
                isModifying
                  ? 'bg-[#262626] border-[#c30800] text-[#f0f0f0]'
                  : 'bg-[#0d0d0d] hover:bg-[#262626] border-[#383838] hover:border-[#c30800] text-[#8c8c8c] hover:text-[#f0f0f0]'
              }`}
            >
              {isModifying ? 'Done' : 'Modify Favorites'}
            </button>
          </div>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="relative z-20 px-6 py-3.5 border-b border-[#2e2e2e] bg-[#0d0d0d]/70 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div
            ref={filterGroupRef}
            className="flex flex-wrap items-center gap-1.5"
          >
            <span className="font-mono text-[11px] leading-4 uppercase tracking-wider text-[#737373] mr-1">
              Filter
            </span>

            <button
              type="button"
              onClick={() => {
                setTypeFilter('all');
                setCategoryFilter('all');
                setOpenDropdown(null);
              }}
              aria-pressed={isAllActive}
              className={`px-2.5 py-1.5 min-h-[34px] rounded-none text-[11px] leading-4 font-mono font-bold uppercase tracking-wider border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isAllActive
                  ? 'bg-[#262626] border-[#c30800] text-[#f0f0f0]'
                  : 'bg-[#141414] border-[#2e2e2e] text-[#8c8c8c] hover:text-[#f0f0f0] hover:bg-[#1a1a1a] hover:border-[#383838]'
              }`}
            >
              All
            </button>

            {/* Type Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown((prev) => (prev === 'type' ? null : 'type'))
                }
                aria-haspopup="listbox"
                aria-expanded={openDropdown === 'type'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-none text-[11px] leading-4 font-mono font-bold uppercase tracking-wider border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  typeFilter !== 'all' || openDropdown === 'type'
                    ? 'bg-[#262626] border-[#c30800] text-[#f0f0f0]'
                    : 'bg-[#141414] border-[#2e2e2e] text-[#8c8c8c] hover:text-[#f0f0f0] hover:bg-[#1a1a1a] hover:border-[#383838]'
                }`}
              >
                <span>{typeButtonLabel}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    openDropdown === 'type' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {openDropdown === 'type' && (
                <div
                  role="listbox"
                  aria-label="Filter favorites by type"
                  className="absolute left-0 top-full mt-1 z-30 min-w-[168px] bg-[#141414] border border-[#383838] rounded-none py-1"
                >
                  {(
                    [
                      { value: 'all', label: 'All Types' },
                      { value: 'app', label: 'Apps' },
                      { value: 'resource', label: 'Resources' },
                    ] as const
                  ).map((option) => {
                    const selected = typeFilter === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => handleSelectType(option.value)}
                        className={`w-full text-left px-3 py-2 text-[11px] leading-4 font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                          selected
                            ? 'bg-[#262626] text-[#f0f0f0]'
                            : 'text-[#8c8c8c] hover:bg-[#1a1a1a] hover:text-[#f0f0f0]'
                        }`}
                      >
                        <span>{option.label}</span>
                        {selected && (
                          <span className="w-1.5 h-1.5 bg-[#c30800] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Category Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown((prev) =>
                    prev === 'category' ? null : 'category'
                  )
                }
                disabled={availableCategories.length === 0}
                aria-haspopup="listbox"
                aria-expanded={openDropdown === 'category'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-none text-[11px] leading-4 font-mono font-bold uppercase tracking-wider border transition-colors whitespace-nowrap shrink-0 ${
                  availableCategories.length === 0
                    ? 'opacity-40 cursor-not-allowed bg-[#141414] border-[#2e2e2e] text-[#737373]'
                    : activeCategoryFilter !== 'all' ||
                      openDropdown === 'category'
                    ? 'cursor-pointer bg-[#262626] border-[#c30800] text-[#f0f0f0]'
                    : 'cursor-pointer bg-[#141414] border-[#2e2e2e] text-[#8c8c8c] hover:text-[#f0f0f0] hover:bg-[#1a1a1a] hover:border-[#383838]'
                }`}
              >
                <span>{categoryButtonLabel}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    openDropdown === 'category' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {openDropdown === 'category' && (
                <div
                  role="listbox"
                  aria-label="Filter favorites by category"
                  className="absolute left-0 top-full mt-1 z-30 min-w-[210px] max-h-64 overflow-y-auto custom-scrollbar bg-[#141414] border border-[#383838] rounded-none py-1"
                >
                  <button
                    type="button"
                    role="option"
                    aria-selected={activeCategoryFilter === 'all'}
                    onClick={() => handleSelectCategory('all')}
                    className={`w-full text-left px-3 py-2 text-[11px] leading-4 font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                      activeCategoryFilter === 'all'
                        ? 'bg-[#262626] text-[#f0f0f0]'
                        : 'text-[#8c8c8c] hover:bg-[#1a1a1a] hover:text-[#f0f0f0]'
                    }`}
                  >
                    <span>All Categories</span>
                    {activeCategoryFilter === 'all' && (
                      <span className="w-1.5 h-1.5 bg-[#c30800] shrink-0" />
                    )}
                  </button>

                  {availableCategories.map((category) => {
                    const selected = activeCategoryFilter === category;
                    return (
                      <button
                        key={category}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => handleSelectCategory(category)}
                        className={`w-full text-left px-3 py-2 text-[11px] leading-4 font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                          selected
                            ? 'bg-[#262626] text-[#f0f0f0]'
                            : 'text-[#8c8c8c] hover:bg-[#1a1a1a] hover:text-[#f0f0f0]'
                        }`}
                      >
                        <span className="truncate">{category}</span>
                        {selected && (
                          <span className="w-1.5 h-1.5 bg-[#c30800] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="w-full lg:w-72 xl:w-80 shrink-0">
            <div
              className={`flex items-center bg-[#141414] border rounded-none transition-colors ${
                regexError
                  ? 'border-[#c3005a]'
                  : 'border-[#383838] focus-within:border-[#c30800]'
              }`}
            >
              <Search
                className="w-3.5 h-3.5 text-[#737373] ml-2.5 shrink-0"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search favorites"
                aria-invalid={Boolean(regexError)}
                placeholder="Search favorites"
                spellCheck={false}
                autoComplete="off"
                className="w-full bg-transparent px-2.5 py-1.5 min-h-[34px] text-xs leading-4 font-mono text-[#f0f0f0] focus:outline-none rounded-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear favorites search"
                  className="px-2 min-h-[34px] flex items-center justify-center text-[#8c8c8c] hover:text-[#f0f0f0] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            {regexError && (
              <div className="font-mono text-[11px] leading-4 text-[#c3005a] mt-1">
                {regexError}
              </div>
            )}
          </div>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="p-8 text-center bg-[#141414]/75">
            <p className="font-mono text-xs leading-4 text-[#8c8c8c]">
              No favorites match the current filter.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-3 px-3 py-1.5 text-[11px] leading-4 font-mono font-bold uppercase tracking-wider bg-[#0d0d0d] hover:bg-[#262626] text-[#f0f0f0] border border-[#383838] hover:border-[#c30800] rounded-none transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2">
            {filteredEntries.map((entry, idx) => {
              const isLast = idx === filteredEntries.length - 1;
              const isBottomRowDesktop =
                idx >= filteredEntries.length - (hasOddTail ? 1 : 2);
              const isLeftColumn = idx % 2 === 0;
              const spanFullRow = hasOddTail && isLast;

              const orderLabel = String(entry.orderIndex + 1).padStart(2, '0');
              const isDragged = draggedToken === entry.token;
              const isDragTarget =
                dragOverToken === entry.token &&
                draggedToken !== null &&
                draggedToken !== entry.token;

              const cellBorderClass = `${!isLast ? 'border-b' : ''} ${
                !isBottomRowDesktop ? 'md:border-b' : 'md:border-b-0'
              } ${isLeftColumn && !spanFullRow ? 'md:border-r' : ''} ${
                spanFullRow ? 'md:col-span-2' : ''
              }`;

              const dragStateClass = isDragTarget
                ? 'outline-1 -outline-offset-1 outline-[#c30800] bg-[#1a1a1a]'
                : isDragged
                ? 'opacity-50'
                : '';

              if (entry.kind === 'app') {
                const { app } = entry;
                const hasActions = isModifying || !app.comingSoon;
                return (
                  <div
                    key={entry.key}
                    draggable={canReorder}
                    onDragStart={(e) => handleDragStart(e, entry.token)}
                    onDragOver={(e) => handleDragOver(e, entry.token)}
                    onDrop={(e) => handleDrop(e, entry.token)}
                    onDragEnd={handleDragEnd}
                    className={`group p-5 bg-[#141414]/75 hover:bg-[#1a1a1a]/90 transition-colors flex items-start justify-between gap-4 border-[#2e2e2e] ${cellBorderClass} ${dragStateClass}`}
                  >
                    {app.comingSoon ? (
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-xs leading-4 mb-1.5">
                          {canReorder && (
                            <GripVertical
                              className="w-3.5 h-3.5 text-[#737373] group-hover:text-[#8c8c8c] shrink-0 cursor-grab active:cursor-grabbing"
                              aria-hidden="true"
                            />
                          )}
                          <span className="text-[#737373] font-bold">
                            {orderLabel}.
                          </span>
                          <span className="text-[#f0f0f0] font-bold">APP</span>
                          <span aria-hidden="true" className="text-[#383838]">·</span>
                          <span className="text-[#8c8c8c]">{app.modulePath}</span>
                          <span aria-hidden="true" className="text-[#383838]">·</span>
                          <span className="text-[#737373] text-[11px] leading-4">
                            Coming Soon
                          </span>
                        </div>

                        <h3 className="text-sm sm:text-base leading-5 sm:leading-6 font-bold text-[#f0f0f0]">
                          {app.title}
                        </h3>

                        <p className="text-xs leading-5 text-[#8c8c8c] mt-1">
                          {app.summary}
                        </p>
                      </div>
                    ) : (
                      <a
                        href={app.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        draggable={false}
                        className="min-w-0 flex-1 block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c30800]"
                      >
                        <div className="flex flex-wrap items-center gap-2 font-mono text-xs leading-4 mb-1.5">
                          {canReorder && (
                            <GripVertical
                              className="w-3.5 h-3.5 text-[#737373] group-hover:text-[#8c8c8c] shrink-0 cursor-grab active:cursor-grabbing"
                              aria-hidden="true"
                            />
                          )}
                          <span className="text-[#737373] font-bold">
                            {orderLabel}.
                          </span>
                          <span className="text-[#f0f0f0] font-bold">APP</span>
                          <span aria-hidden="true" className="text-[#383838]">·</span>
                          <span className="text-[#c30800] truncate">
                            {app.subdomain}
                          </span>
                          <span aria-hidden="true" className="text-[#383838]">·</span>
                          <span className="text-[#737373] text-[11px] leading-4">
                            {app.category}
                          </span>
                        </div>

                        <h3 className="text-sm sm:text-base leading-5 sm:leading-6 font-bold text-[#f0f0f0] group-hover:text-[#ffffff] transition-colors">
                          {app.title}
                        </h3>

                        <p className="text-xs leading-5 text-[#8c8c8c] mt-1">
                          {app.summary}
                        </p>
                      </a>
                    )}

                    {hasActions && (
                      <div className="flex items-center gap-2 shrink-0 mt-0.5">
                        {isModifying && (
                          <button
                            type="button"
                            onClick={() => handleRemoveApp(app.id)}
                            aria-label={`Remove ${app.modulePath} from favorites`}
                            aria-pressed="true"
                            className="w-8 h-8 flex items-center justify-center bg-[#0d0d0d] border border-[#c30800] hover:bg-[#262626] text-[#c30800] transition-colors cursor-pointer"
                          >
                            <Star className="w-3.5 h-3.5 fill-current" />
                          </button>
                        )}

                        {!app.comingSoon && (
                          <a
                            href={app.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            draggable={false}
                            aria-label={`Open ${app.subdomain}`}
                            className="w-8 h-8 flex items-center justify-center bg-[#0d0d0d] border border-[#383838] group-hover:border-[#c30800] group-hover:bg-[#262626] text-[#8c8c8c] group-hover:text-[#f0f0f0] transition-colors"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                );
              }

              const { resource } = entry;
              return (
                <div
                  key={entry.key}
                  draggable={canReorder}
                  onDragStart={(e) => handleDragStart(e, entry.token)}
                  onDragOver={(e) => handleDragOver(e, entry.token)}
                  onDrop={(e) => handleDrop(e, entry.token)}
                  onDragEnd={handleDragEnd}
                  className={`group p-5 bg-[#141414]/75 hover:bg-[#1a1a1a]/90 transition-colors flex items-start justify-between gap-4 border-[#2e2e2e] ${cellBorderClass} ${dragStateClass}`}
                >
                  <a
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    draggable={false}
                    className="min-w-0 flex-1 block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c30800]"
                  >
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs leading-4 mb-1.5">
                      {canReorder && (
                        <GripVertical
                          className="w-3.5 h-3.5 text-[#737373] group-hover:text-[#8c8c8c] shrink-0 cursor-grab active:cursor-grabbing"
                          aria-hidden="true"
                        />
                      )}
                      <span className="text-[#737373] font-bold">
                        {orderLabel}.
                      </span>
                      <span className="text-[#f0f0f0] font-bold">RESOURCE</span>
                      <span aria-hidden="true" className="text-[#383838]">·</span>
                      <span className="text-[#c30800] truncate">
                        {resource.domain}
                      </span>
                      <span aria-hidden="true" className="text-[#383838]">·</span>
                      <span className="text-[#737373] text-[11px] leading-4">
                        {resource.category}
                      </span>
                    </div>

                    <h3 className="text-sm sm:text-base leading-5 sm:leading-6 font-bold text-[#f0f0f0] group-hover:text-[#ffffff] transition-colors">
                      {resource.title}
                    </h3>

                    <p className="text-xs leading-5 text-[#8c8c8c] mt-1">
                      {resource.note}
                    </p>
                  </a>

                  <div className="flex items-center gap-2 shrink-0 mt-0.5">
                    {isModifying && (
                      <button
                        type="button"
                        onClick={() => handleRemoveResource(resource.url)}
                        aria-label={`Remove ${resource.title} from favorites`}
                        aria-pressed="true"
                        className="w-8 h-8 flex items-center justify-center bg-[#0d0d0d] border border-[#c30800] hover:bg-[#262626] text-[#c30800] transition-colors cursor-pointer"
                      >
                        <Star className="w-3.5 h-3.5 fill-current" />
                      </button>
                    )}

                    <a
                      href={resource.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      draggable={false}
                      aria-label={`Open ${resource.title}`}
                      className="w-8 h-8 flex items-center justify-center bg-[#0d0d0d] border border-[#383838] group-hover:border-[#c30800] group-hover:bg-[#262626] text-[#8c8c8c] group-hover:text-[#f0f0f0] transition-colors"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
