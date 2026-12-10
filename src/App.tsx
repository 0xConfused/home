// SPDX-License-Identifier: AGPL-3.0-or-later

import React, { useState, useRef, useEffect, useLayoutEffect, useCallback, useMemo } from 'react';
import { HomeHeader } from './components/HomeHeader';
import { FullscreenHeroStage } from './components/FullscreenHeroStage';
import {
  FavoritesOutOfDateInfo,
  FavoritesSection,
} from './components/FavoritesSection';
import { PropertiesSection } from './components/PropertiesSection';
import { RouteIndexSection } from './components/RouteIndexSection';
import { FaqSection } from './components/FaqSection';
import { ResourcesSection } from './components/ResourcesSection';
import { MediaSection } from './components/MediaSection';
import { HomeFooter } from './components/HomeFooter';
import { CONFUSED_PROPERTIES, ConfusedProperty } from './data/properties';
import {
  FavoritesState,
  FavoriteToken,
  loadFavoritesFromCookie,
  makeAppToken,
  makeResourceToken,
  parseFavoriteToken,
  sanitizeFavoriteTokens,
  saveFavoritesToCookie,
} from './utils/favoritesCookie';

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function easeOutCubic(t: number): number {
  const clamped = clamp01(t);
  return 1 - Math.pow(1 - clamped, 3);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

const CONTENT_SECTION_IDS = new Set([
  'favorites',
  'featured',
  'applications',
  'resources',
  'faq',
  'media',
]);

function normalizeHashTarget(hash: string): string | null {
  const raw = hash.replace(/^#/, '').trim().toLowerCase();
  if (!raw) return null;
  if (raw === 'top') return 'splash';
  return raw;
}

export default function App() {
  const [initialCookieLoad] = useState(() => loadFavoritesFromCookie());
  const [favorites, setFavorites] = useState<FavoritesState>(
    () => initialCookieLoad.state
  );
  const [favoritesOutOfDate, setFavoritesOutOfDate] =
    useState<FavoritesOutOfDateInfo | null>(() =>
      initialCookieLoad.status === 'out_of_date'
        ? { cookieVersion: initialCookieLoad.cookieVersion }
        : null
    );
  const hasFavorites = favorites.tokens.length > 0;

  const { favoriteAppIds, favoriteResourceUrls } = useMemo(() => {
    const appIds: string[] = [];
    const resourceUrls: string[] = [];
    for (const token of favorites.tokens) {
      const parsed = parseFavoriteToken(token);
      if (!parsed) continue;
      if (parsed.kind === 'app') {
        appIds.push(parsed.id);
      } else {
        resourceUrls.push(parsed.url);
      }
    }
    return { favoriteAppIds: appIds, favoriteResourceUrls: resourceUrls };
  }, [favorites.tokens]);

  const [initialHashTarget] = useState<string | null>(() =>
    typeof window !== 'undefined' ? normalizeHashTarget(window.location.hash) : null
  );
  const startsInContentSection = Boolean(
    initialHashTarget && CONTENT_SECTION_IDS.has(initialHashTarget)
  );

  const rootRef = useRef<HTMLDivElement | null>(null);
  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const headerWordmarkRef = useRef<HTMLSpanElement | null>(null);
  const floatingWordmarkRef = useRef<HTMLDivElement | null>(null);
  const hasTriggeredRevealScrambleRef = useRef<boolean>(false);
  const introLogoPRef = useRef<number>(startsInContentSection ? 1 : 0);
  const introTextPRef = useRef<number>(startsInContentSection ? 1 : 0);

  const heroDismissedRef = useRef<boolean>(startsInContentSection);
  const enteringRef = useRef<boolean>(false);
  const returningTopRef = useRef<boolean>(false);
  const contentLockPendingRef = useRef<boolean>(false);
  const initialTitleLockRef = useRef<boolean>(false);
  const introFramesDoneRef = useRef<boolean>(startsInContentSection);
  const scrambleDoneRef = useRef<boolean>(false);
  const scrambleDurationRef = useRef<number>(900);
  const autoEnterScheduledRef = useRef<boolean>(false);
  const autoEnterTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dismissDebounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const returnFallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const applyVisualStateRef = useRef<(() => void) | null>(null);
  const updateBrandMetricsRef = useRef<(() => void) | null>(null);
  const cancelEnterRef = useRef<(() => void) | null>(null);
  const enterContentRef = useRef<(() => void) | null>(null);
  const pendingDismissRef = useRef<{ prevScrollY: number; heroHeight: number } | null>(null);
  const pendingRestoreRef = useRef<{ prevScrollY: number; smooth: boolean } | null>(null);
  const pendingHashScrollRef = useRef<{ id: string; smooth: boolean } | null>(null);
  const pendingFavoriteScrollAnchorRef = useRef<{
    el: HTMLElement;
    prevTop: number;
  } | null>(null);

  const [headerVisible, setHeaderVisible] = useState(startsInContentSection);
  const [heroDismissed, setHeroDismissed] = useState(startsInContentSection);
  const [scrambleTrigger, setScrambleTrigger] = useState(0);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>(
    CONFUSED_PROPERTIES[0].id
  );

  const maybeScheduleAutoEnter = useCallback(() => {
    if (
      !initialTitleLockRef.current ||
      heroDismissedRef.current ||
      enteringRef.current ||
      autoEnterScheduledRef.current ||
      !introFramesDoneRef.current ||
      !scrambleDoneRef.current
    ) {
      return;
    }

    autoEnterScheduledRef.current = true;
    autoEnterTimerRef.current = setTimeout(() => {
      autoEnterTimerRef.current = null;
      if (initialTitleLockRef.current && !heroDismissedRef.current) {
        enterContentRef.current?.();
      }
    }, scrambleDurationRef.current);
  }, []);

  useEffect(() => {
    const loadsWithAutoTitleLock =
      typeof window !== 'undefined' && !window.location.hash;
    const loadsToSplashTop =
      typeof window !== 'undefined' &&
      (!window.location.hash || normalizeHashTarget(window.location.hash) === 'splash');

    if (loadsWithAutoTitleLock) {
      initialTitleLockRef.current = true;
    }

    const resetScrollToTop = () => {
      try {
        if ('scrollRestoration' in window.history) {
          window.history.scrollRestoration = 'manual';
        }
        if (loadsToSplashTop) {
          window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
        }
      } catch {}
    };

    resetScrollToTop();

    let scrollRafId: number | null = null;
    let introRafId: number | null = null;
    let lastVisible = heroDismissedRef.current;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const clearReturnGuard = () => {
      returningTopRef.current = false;
      if (returnFallbackTimerRef.current !== null) {
        clearTimeout(returnFallbackTimerRef.current);
        returnFallbackTimerRef.current = null;
      }
    };

    const dismissHeroFromScroll = (clampToTop: boolean) => {
      if (heroDismissedRef.current || returningTopRef.current || enteringRef.current) return;
      const heroHeight = heroStageRef.current?.offsetHeight || window.innerHeight || 0;
      if (heroHeight <= 0) return;

      contentLockPendingRef.current = false;
      if (dismissDebounceTimerRef.current !== null) {
        clearTimeout(dismissDebounceTimerRef.current);
        dismissDebounceTimerRef.current = null;
      }

      pendingDismissRef.current = {
        prevScrollY: clampToTop ? heroHeight : window.scrollY,
        heroHeight,
      };
      heroDismissedRef.current = true;
      setHeroDismissed(true);
    };

    const updateBrandMetrics = () => {
      const rootEl = rootRef.current;
      const headerTarget = headerWordmarkRef.current;
      const floatingTarget = floatingWordmarkRef.current;
      if (!rootEl || !headerTarget || !floatingTarget) return;

      const viewportW = window.innerWidth || 1;
      const viewportH = window.innerHeight || 1;

      const headerRect = headerTarget.getBoundingClientRect();
      const floatingWidth = floatingTarget.offsetWidth || headerRect.width || 1;

      const brandDx = headerRect.left + headerRect.width / 2 - viewportW / 2;
      const brandDy = headerRect.top + headerRect.height / 2 - viewportH / 2;
      const brandScale = Math.min(0.8, Math.max(0.2, headerRect.width / floatingWidth));

      const targetStartPx = Math.min(viewportW * 0.78, viewportH * 0.72);
      const startScale = Math.min(0.74, Math.max(0.32, targetStartPx / viewportH));

      rootEl.style.setProperty('--hero-s0', startScale.toFixed(4));
      rootEl.style.setProperty('--brand-dx', `${brandDx.toFixed(2)}px`);
      rootEl.style.setProperty('--brand-dy', `${brandDy.toFixed(2)}px`);
      rootEl.style.setProperty('--brand-scale', brandScale.toFixed(4));
    };

    const applyVisualState = () => {
      const rootEl = rootRef.current;

      if (heroDismissedRef.current) {
        if (rootEl) {
          rootEl.style.setProperty('--logo-p', '1.0000');
          rootEl.style.setProperty('--text-in-p', '1.0000');
          rootEl.style.setProperty('--dock-p', '1.0000');
          rootEl.style.setProperty('--wordmark-opacity', '0.0000');
          rootEl.style.setProperty('--scroll-cue-p', '1.0000');
        }
        if (!lastVisible) {
          lastVisible = true;
          setHeaderVisible(true);
        }
        return;
      }

      const viewportH = window.innerHeight || 1;

      // Transfer 0xCONFUSED to header across the scroll from title page (0) to content (~62vh)
      const dockScrollDistance = Math.max(1, viewportH * 0.62);
      const scrollProgress = clamp01(window.scrollY / dockScrollDistance);
      const scrollOverride = clamp01(window.scrollY / 120);

      const logoP = prefersReducedMotion
        ? 1
        : Math.max(introLogoPRef.current, scrollOverride);
      const textInP = prefersReducedMotion
        ? 1
        : Math.max(introTextPRef.current, scrollOverride);
      const dockP = prefersReducedMotion
        ? scrollProgress >= 0.85
          ? 1
          : 0
        : smoothstep(0.0, 0.92, scrollProgress);

      const handoffFadeOut = 1 - clamp01((scrollProgress - 0.85) / 0.11);
      const wordmarkOpacity = prefersReducedMotion
        ? scrollProgress >= 0.85
          ? 0
          : 1
        : textInP * handoffFadeOut;

      if (rootEl) {
        rootEl.style.setProperty('--logo-p', logoP.toFixed(4));
        rootEl.style.setProperty('--text-in-p', textInP.toFixed(4));
        rootEl.style.setProperty('--dock-p', dockP.toFixed(4));
        rootEl.style.setProperty('--wordmark-opacity', wordmarkOpacity.toFixed(4));
        rootEl.style.setProperty('--scroll-cue-p', clamp01(window.scrollY / 140).toFixed(4));
      }

      if (textInP >= 0.15 && !hasTriggeredRevealScrambleRef.current) {
        hasTriggeredRevealScrambleRef.current = true;
        setScrambleTrigger((n) => n + 1);
      }

      const shouldShowHeader = scrollProgress >= 0.85;
      if (!shouldShowHeader && typeof document !== 'undefined') {
        const activeEl = document.activeElement;
        const headerEl = document.getElementById('home-header');
        if (
          activeEl instanceof HTMLElement &&
          headerEl?.contains(activeEl) &&
          !activeEl.matches(':focus-visible')
        ) {
          activeEl.blur();
        }
      }
      if (shouldShowHeader !== lastVisible) {
        lastVisible = shouldShowHeader;
        setHeaderVisible(shouldShowHeader);
      }
    };

    updateBrandMetricsRef.current = updateBrandMetrics;
    applyVisualStateRef.current = applyVisualState;

    const onScroll = () => {
      const currentHashTarget =
        typeof window !== 'undefined' ? normalizeHashTarget(window.location.hash) : null;
      const hashTargetsContent = Boolean(
        currentHashTarget && CONTENT_SECTION_IDS.has(currentHashTarget)
      );

      if (
        initialTitleLockRef.current &&
        !enteringRef.current &&
        !heroDismissedRef.current &&
        !hashTargetsContent
      ) {
        if (window.scrollY !== 0) {
          window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
        }
      } else if (returningTopRef.current) {
        if (window.scrollY <= 4) {
          clearReturnGuard();
        }
      } else if (!heroDismissedRef.current && !enteringRef.current) {
        const heroHeight = heroStageRef.current?.offsetHeight || window.innerHeight || 0;
        if (heroHeight > 0 && window.scrollY >= heroHeight - 2) {
          contentLockPendingRef.current = true;
          if (dismissDebounceTimerRef.current !== null) {
            clearTimeout(dismissDebounceTimerRef.current);
          }
          dismissDebounceTimerRef.current = setTimeout(() => {
            dismissDebounceTimerRef.current = null;
            if (
              contentLockPendingRef.current &&
              !heroDismissedRef.current &&
              !returningTopRef.current &&
              !enteringRef.current &&
              window.scrollY >= heroHeight - 2
            ) {
              dismissHeroFromScroll(false);
            }
          }, 120);
        } else if (contentLockPendingRef.current && heroHeight > 0 && window.scrollY < heroHeight - 2) {
          dismissHeroFromScroll(true);
        }
      }

      if (scrollRafId === null) {
        scrollRafId = window.requestAnimationFrame(() => {
          scrollRafId = null;
          applyVisualState();
        });
      }
    };

    const onScrollEnd = () => {
      applyVisualState();
      if (initialTitleLockRef.current && !enteringRef.current && !heroDismissedRef.current) {
        if (window.scrollY !== 0) {
          window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
        }
        return;
      }
      if (returningTopRef.current) {
        if (window.scrollY <= 4) {
          clearReturnGuard();
        }
        return;
      }
      if (contentLockPendingRef.current && !heroDismissedRef.current && !enteringRef.current) {
        const heroHeight = heroStageRef.current?.offsetHeight || window.innerHeight || 0;
        if (heroHeight > 0 && window.scrollY >= heroHeight - 2) {
          dismissHeroFromScroll(false);
        }
      }
    };

    const onTitleLockWheel = (event: WheelEvent) => {
      if (initialTitleLockRef.current && !heroDismissedRef.current) {
        event.preventDefault();
        return;
      }
      if (returningTopRef.current && event.deltaY > 0) {
        clearReturnGuard();
      }
    };

    const onTitleLockTouchMove = (event: TouchEvent) => {
      if (initialTitleLockRef.current && !heroDismissedRef.current) {
        event.preventDefault();
      }
    };

    const onTitleLockKeyDown = (event: KeyboardEvent) => {
      if (!initialTitleLockRef.current || heroDismissedRef.current) return;

      const blockedKeys = ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '];
      if (!blockedKeys.includes(event.key)) return;

      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === ' ' && target?.getAttribute('role') === 'button') {
        return;
      }

      event.preventDefault();
    };

    const onResize = () => {
      updateBrandMetrics();
      applyVisualState();
    };

    // Onload animation: start with centered fullscreen logo, then shift right & reveal 0xCONFUSED text
    const startTime = performance.now();
    const LOGO_DELAY_MS = 220;
    const LOGO_DURATION_MS = 950;
    const TEXT_DELAY_MS = 520;
    const TEXT_DURATION_MS = 720;

    const runIntroFrame = (now: number) => {
      const elapsed = now - startTime;

      if (prefersReducedMotion || heroDismissedRef.current || window.scrollY > 120) {
        introLogoPRef.current = 1;
        introTextPRef.current = 1;
        applyVisualState();
        introRafId = null;
        introFramesDoneRef.current = true;
        maybeScheduleAutoEnter();
        return;
      }

      introLogoPRef.current = easeOutCubic((elapsed - LOGO_DELAY_MS) / LOGO_DURATION_MS);
      introTextPRef.current = easeOutCubic((elapsed - TEXT_DELAY_MS) / TEXT_DURATION_MS);
      applyVisualState();

      if (elapsed < Math.max(LOGO_DELAY_MS + LOGO_DURATION_MS, TEXT_DELAY_MS + TEXT_DURATION_MS)) {
        introRafId = window.requestAnimationFrame(runIntroFrame);
      } else {
        introLogoPRef.current = 1;
        introTextPRef.current = 1;
        applyVisualState();
        introRafId = null;
        introFramesDoneRef.current = true;
        maybeScheduleAutoEnter();
      }
    };

    updateBrandMetrics();
    applyVisualState();
    if (startsInContentSection && initialHashTarget) {
      window.requestAnimationFrame(() => {
        const resolvedId =
          initialHashTarget === 'favorites' &&
          !document.getElementById('favorites')
            ? 'featured'
            : initialHashTarget;
        document
          .getElementById(resolvedId)
          ?.scrollIntoView({ behavior: 'auto', block: 'start' });
      });
    } else if (!heroDismissedRef.current) {
      introRafId = window.requestAnimationFrame(runIntroFrame);
    }

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        updateBrandMetrics();
        applyVisualState();
      });
    }

    const onLoad = () => {
      if (!heroDismissedRef.current && !enteringRef.current && loadsToSplashTop) {
        resetScrollToTop();
      }
      applyVisualState();
    };

    window.addEventListener('load', onLoad);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scrollend', onScrollEnd, { passive: true });
    window.addEventListener('wheel', onTitleLockWheel, { passive: false });
    window.addEventListener('touchmove', onTitleLockTouchMove, { passive: false });
    window.addEventListener('keydown', onTitleLockKeyDown);
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      if (scrollRafId !== null) window.cancelAnimationFrame(scrollRafId);
      if (introRafId !== null) window.cancelAnimationFrame(introRafId);
      if (dismissDebounceTimerRef.current !== null) {
        clearTimeout(dismissDebounceTimerRef.current);
      }
      if (autoEnterTimerRef.current !== null) {
        clearTimeout(autoEnterTimerRef.current);
        autoEnterTimerRef.current = null;
      }
      autoEnterScheduledRef.current = false;
      clearReturnGuard();
      cancelEnterRef.current?.();
      window.removeEventListener('load', onLoad);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('scrollend', onScrollEnd);
      window.removeEventListener('wheel', onTitleLockWheel);
      window.removeEventListener('touchmove', onTitleLockTouchMove);
      window.removeEventListener('keydown', onTitleLockKeyDown);
      window.removeEventListener('resize', onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maybeScheduleAutoEnter]);

  useLayoutEffect(() => {
    heroDismissedRef.current = heroDismissed;

    if (heroDismissed && pendingHashScrollRef.current) {
      const { id, smooth } = pendingHashScrollRef.current;
      pendingHashScrollRef.current = null;
      pendingDismissRef.current = null;
      if (smooth) {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
        applyVisualStateRef.current?.();
        window.requestAnimationFrame(() => {
          document
            .getElementById(id)
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      } else {
        document
          .getElementById(id)
          ?.scrollIntoView({ behavior: 'auto', block: 'start' });
        applyVisualStateRef.current?.();
      }
      return;
    }

    if (heroDismissed && pendingDismissRef.current) {
      const { prevScrollY, heroHeight } = pendingDismissRef.current;
      pendingDismissRef.current = null;
      const nextScrollY = Math.max(0, prevScrollY - heroHeight);
      window.scrollTo({ top: nextScrollY, left: 0, behavior: 'auto' });
      applyVisualStateRef.current?.();
      return;
    }

    if (!heroDismissed && pendingRestoreRef.current) {
      const { prevScrollY, smooth } = pendingRestoreRef.current;
      pendingRestoreRef.current = null;
      if (!smooth) {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
        updateBrandMetricsRef.current?.();
        applyVisualStateRef.current?.();
        return;
      }
      const heroHeight = heroStageRef.current?.offsetHeight || window.innerHeight || 0;
      window.scrollTo({ top: prevScrollY + heroHeight, left: 0, behavior: 'auto' });
      updateBrandMetricsRef.current?.();
      applyVisualStateRef.current?.();
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      });
    }
  }, [heroDismissed]);

  useEffect(() => {
    const elements = Array.from(document.querySelectorAll('.scroll-reveal'));
    if (elements.length === 0) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
      elements.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        }
      },
      {
        threshold: 0.08,
        rootMargin: '0px 0px -36px 0px',
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handleEnterContent = useCallback(() => {
    if (heroDismissedRef.current) return;

    if (autoEnterTimerRef.current !== null) {
      clearTimeout(autoEnterTimerRef.current);
      autoEnterTimerRef.current = null;
    }

    if (
      typeof window !== 'undefined' &&
      normalizeHashTarget(window.location.hash) === 'splash'
    ) {
      window.history.replaceState(null, '', '#featured');
    }

    cancelEnterRef.current?.();
    returningTopRef.current = false;
    contentLockPendingRef.current = false;
    if (dismissDebounceTimerRef.current !== null) {
      clearTimeout(dismissDebounceTimerRef.current);
      dismissDebounceTimerRef.current = null;
    }
    if (returnFallbackTimerRef.current !== null) {
      clearTimeout(returnFallbackTimerRef.current);
      returnFallbackTimerRef.current = null;
    }

    const heroHeight = heroStageRef.current?.offsetHeight || window.innerHeight || 0;
    const maxScrollable = Math.max(
      0,
      document.documentElement.scrollHeight - (window.innerHeight || 0)
    );
    const hasOutOfDateWarning = Boolean(
      document.getElementById('favorites-warning')
    );
    const featuredEl = hasOutOfDateWarning
      ? null
      : document.getElementById('featured');
    const featuredScrollMarginTop = featuredEl
      ? parseFloat(window.getComputedStyle(featuredEl).scrollMarginTop || '0') || 0
      : 0;
    const desiredTop = featuredEl
      ? featuredEl.getBoundingClientRect().top + window.scrollY - featuredScrollMarginTop
      : heroHeight;
    const targetTop = Math.min(Math.max(heroHeight, desiredTop), maxScrollable);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || targetTop <= 0) {
      initialTitleLockRef.current = false;
      pendingDismissRef.current = {
        prevScrollY: targetTop,
        heroHeight,
      };
      heroDismissedRef.current = true;
      setHeroDismissed(true);
      return;
    }

    enteringRef.current = true;
    let finished = false;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

    const cleanup = () => {
      enteringRef.current = false;
      if (fallbackTimer !== null) {
        clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      window.removeEventListener('wheel', preventUpwardWheel);
      window.removeEventListener('scroll', onEnterScroll);
      window.removeEventListener('scrollend', completeEnter);
      if (cancelEnterRef.current === cancel) {
        cancelEnterRef.current = null;
      }
    };

    const cancel = () => {
      finished = true;
      cleanup();
    };

    const completeEnter = () => {
      if (finished) return;
      finished = true;
      cleanup();
      initialTitleLockRef.current = false;
      const currentHeroHeight = heroStageRef.current?.offsetHeight || heroHeight;
      pendingDismissRef.current = {
        prevScrollY: window.scrollY,
        heroHeight: currentHeroHeight,
      };
      heroDismissedRef.current = true;
      setHeroDismissed(true);
    };

    const preventUpwardWheel = (event: WheelEvent) => {
      if (event.deltaY < 0) {
        event.preventDefault();
      }
    };

    const onEnterScroll = () => {
      if (window.scrollY >= targetTop - 2) {
        completeEnter();
      }
    };

    cancelEnterRef.current = cancel;
    window.addEventListener('wheel', preventUpwardWheel, { passive: false });
    window.addEventListener('scroll', onEnterScroll, { passive: true });
    window.addEventListener('scrollend', completeEnter, { passive: true });
    fallbackTimer = setTimeout(completeEnter, 1200);

    window.scrollTo({ top: targetTop, left: 0, behavior: 'smooth' });
  }, []);

  enterContentRef.current = handleEnterContent;

  const handleHeroScrambleComplete = useCallback(
    (durationMs: number) => {
      scrambleDurationRef.current = durationMs;
      scrambleDoneRef.current = true;
      maybeScheduleAutoEnter();
    },
    [maybeScheduleAutoEnter]
  );

  const scrollToSplash = useCallback((updateHash: boolean) => {
    cancelEnterRef.current?.();
    initialTitleLockRef.current = false;
    pendingHashScrollRef.current = null;
    if (autoEnterTimerRef.current !== null) {
      clearTimeout(autoEnterTimerRef.current);
      autoEnterTimerRef.current = null;
    }
    contentLockPendingRef.current = false;
    if (dismissDebounceTimerRef.current !== null) {
      clearTimeout(dismissDebounceTimerRef.current);
      dismissDebounceTimerRef.current = null;
    }

    if (
      updateHash &&
      typeof window !== 'undefined' &&
      normalizeHashTarget(window.location.hash) !== 'splash'
    ) {
      window.history.pushState(null, '', '#splash');
    }

    const activeEl = document.activeElement;
    const headerEl = document.getElementById('home-header');
    if (activeEl instanceof HTMLElement && headerEl?.contains(activeEl)) {
      activeEl.blur();
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (returnFallbackTimerRef.current !== null) {
      clearTimeout(returnFallbackTimerRef.current);
      returnFallbackTimerRef.current = null;
    }

    if (heroDismissedRef.current) {
      returningTopRef.current = !prefersReducedMotion;
      if (!prefersReducedMotion) {
        returnFallbackTimerRef.current = setTimeout(() => {
          returningTopRef.current = false;
          returnFallbackTimerRef.current = null;
        }, 1800);
      }
      pendingRestoreRef.current = {
        prevScrollY: window.scrollY,
        smooth: !prefersReducedMotion,
      };
      heroDismissedRef.current = false;
      setHeroDismissed(false);
      return;
    }

    if (!prefersReducedMotion && window.scrollY > 4) {
      returningTopRef.current = true;
      returnFallbackTimerRef.current = setTimeout(() => {
        returningTopRef.current = false;
        returnFallbackTimerRef.current = null;
      }, 1800);
    }

    window.scrollTo({
      top: 0,
      left: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  }, []);

  const handleScrollTop = useCallback(() => {
    scrollToSplash(true);
  }, [scrollToSplash]);

  const jumpToSection = useCallback(
    (sectionId: string, options: { updateHash: boolean; smooth: boolean }) => {
      if (!CONTENT_SECTION_IDS.has(sectionId)) return;

      initialTitleLockRef.current = false;
      if (autoEnterTimerRef.current !== null) {
        clearTimeout(autoEnterTimerRef.current);
        autoEnterTimerRef.current = null;
      }
      returningTopRef.current = false;
      contentLockPendingRef.current = false;
      if (dismissDebounceTimerRef.current !== null) {
        clearTimeout(dismissDebounceTimerRef.current);
        dismissDebounceTimerRef.current = null;
      }
      if (returnFallbackTimerRef.current !== null) {
        clearTimeout(returnFallbackTimerRef.current);
        returnFallbackTimerRef.current = null;
      }

      if (
        options.updateHash &&
        typeof window !== 'undefined' &&
        normalizeHashTarget(window.location.hash) !== sectionId
      ) {
        window.history.pushState(null, '', `#${sectionId}`);
      }

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const shouldSmooth = options.smooth && !prefersReducedMotion;

      if (!heroDismissedRef.current) {
        if (sectionId === 'featured' && !favoritesOutOfDate && shouldSmooth) {
          handleEnterContent();
          return;
        }
        cancelEnterRef.current?.();
        pendingHashScrollRef.current = { id: sectionId, smooth: shouldSmooth };
        heroDismissedRef.current = true;
        setHeroDismissed(true);
        return;
      }

      const targetEl =
        document.getElementById(sectionId) ??
        (sectionId === 'favorites' ? document.getElementById('featured') : null);
      targetEl?.scrollIntoView({
        behavior: shouldSmooth ? 'smooth' : 'auto',
        block: 'start',
      });
    },
    [favoritesOutOfDate, handleEnterContent]
  );

  const handleNavigateSection = useCallback(
    (sectionId: string) => {
      jumpToSection(sectionId, { updateHash: true, smooth: true });
    },
    [jumpToSection]
  );

  useEffect(() => {
    const onHashChange = () => {
      const target = normalizeHashTarget(window.location.hash);
      if (!target) {
        if (heroDismissedRef.current) {
          const prefersReducedMotion =
            window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
          window.scrollTo({
            top: 0,
            left: 0,
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
          });
        }
        return;
      }

      if (target === 'splash') {
        scrollToSplash(false);
        return;
      }

      if (CONTENT_SECTION_IDS.has(target)) {
        jumpToSection(target, {
          updateHash: false,
          smooth: heroDismissedRef.current,
        });
      }
    };

    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [scrollToSplash, jumpToSection]);

  const handleSelectProperty = useCallback((property: ConfusedProperty) => {
    setSelectedPropertyId(property.id);
  }, []);

  useLayoutEffect(() => {
    const anchor = pendingFavoriteScrollAnchorRef.current;
    pendingFavoriteScrollAnchorRef.current = null;
    if (!anchor || !anchor.el.isConnected) return;

    const newTop = anchor.el.getBoundingClientRect().top;
    const deltaY = newTop - anchor.prevTop;
    if (Math.abs(deltaY) > 0.01) {
      window.scrollBy({
        top: deltaY,
        left: 0,
        behavior: 'auto',
      });
    }
  }, [favorites]);

  const captureFavoriteScrollAnchor = useCallback(
    (anchorEl?: HTMLElement | null) => {
      if (anchorEl && anchorEl.isConnected) {
        pendingFavoriteScrollAnchorRef.current = {
          el: anchorEl,
          prevTop: anchorEl.getBoundingClientRect().top,
        };
      } else {
        pendingFavoriteScrollAnchorRef.current = null;
      }
    },
    []
  );

  const handleToggleFavoriteApp = useCallback(
    (id: string, anchorEl?: HTMLElement | null) => {
      captureFavoriteScrollAnchor(anchorEl);
      setFavoritesOutOfDate(null);
      const token = makeAppToken(id);
      setFavorites((prev) => {
        const exists = prev.tokens.includes(token);
        const next: FavoritesState = {
          tokens: exists
            ? prev.tokens.filter((item) => item !== token)
            : sanitizeFavoriteTokens([...prev.tokens, token]),
        };
        saveFavoritesToCookie(next);
        return next;
      });
    },
    [captureFavoriteScrollAnchor]
  );

  const handleToggleFavoriteResource = useCallback(
    (url: string, anchorEl?: HTMLElement | null) => {
      captureFavoriteScrollAnchor(anchorEl);
      setFavoritesOutOfDate(null);
      const token = makeResourceToken(url);
      setFavorites((prev) => {
        const exists = prev.tokens.includes(token);
        const next: FavoritesState = {
          tokens: exists
            ? prev.tokens.filter((item) => item !== token)
            : sanitizeFavoriteTokens([...prev.tokens, token]),
        };
        saveFavoritesToCookie(next);
        return next;
      });
    },
    [captureFavoriteScrollAnchor]
  );

  const handleReorderFavorites = useCallback((nextTokens: FavoriteToken[]) => {
    pendingFavoriteScrollAnchorRef.current = null;
    setFavoritesOutOfDate(null);
    const next: FavoritesState = {
      tokens: sanitizeFavoriteTokens(nextTokens),
    };
    saveFavoritesToCookie(next);
    setFavorites(next);
  }, []);

  const handleClearFavorites = useCallback(() => {
    pendingFavoriteScrollAnchorRef.current = null;
    setFavoritesOutOfDate(null);
    const empty: FavoritesState = { tokens: [] };
    saveFavoritesToCookie(empty);
    setFavorites(empty);
  }, []);

  const handleDismissOutOfDate = useCallback(() => {
    setFavoritesOutOfDate(null);
    saveFavoritesToCookie({ tokens: [] });
  }, []);

  return (
    <div
      ref={rootRef}
      className="min-h-screen bg-[#0d0d0d] text-[#f0f0f0] flex flex-col relative"
    >
      <HomeHeader
        visible={headerVisible}
        hasFavorites={hasFavorites}
        onScrollTop={handleScrollTop}
        onNavigateSection={handleNavigateSection}
        wordmarkRef={headerWordmarkRef}
      />

      <main className="flex-1 relative">
        <FullscreenHeroStage
          stageRef={heroStageRef}
          floatingWordmarkRef={floatingWordmarkRef}
          scrambleTrigger={scrambleTrigger}
          headerVisible={headerVisible}
          heroDismissed={heroDismissed}
          onEnterContent={handleEnterContent}
          onScrambleComplete={handleHeroScrambleComplete}
        />

        {/* Content sits directly below the 100vh title page */}
        <div
          className={`relative z-10 bg-transparent ${
            heroDismissed ? '' : 'border-t border-[#2e2e2e]/60'
          }`}
        >
          <FavoritesSection
            favoriteTokens={favorites.tokens}
            outOfDateInfo={favoritesOutOfDate}
            onDismissOutOfDate={handleDismissOutOfDate}
            onToggleFavoriteApp={handleToggleFavoriteApp}
            onToggleFavoriteResource={handleToggleFavoriteResource}
            onReorderFavorites={handleReorderFavorites}
            onClearFavorites={handleClearFavorites}
          />

          <PropertiesSection
            hasFavoritesAbove={hasFavorites || Boolean(favoritesOutOfDate)}
          />

          <RouteIndexSection
            selectedPropertyId={selectedPropertyId}
            onSelectProperty={handleSelectProperty}
            favoriteAppIds={favoriteAppIds}
            onToggleFavoriteApp={handleToggleFavoriteApp}
          />

          <ResourcesSection
            favoriteResourceUrls={favoriteResourceUrls}
            onToggleFavoriteResource={handleToggleFavoriteResource}
          />

          <FaqSection />

          <MediaSection />
        </div>
      </main>

      <HomeFooter onScrollTop={handleScrollTop} />
    </div>
  );
}
