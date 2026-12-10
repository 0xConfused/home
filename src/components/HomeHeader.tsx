// SPDX-License-Identifier: AGPL-3.0-or-later

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SkullLogo } from './SkullLogo';
import { ScrambleBrand } from './ScrambleBrand';

const FAVORITES_LABEL = 'Favorites';
const SCRAMBLE_CHARS = '!@#$%^&*<>[]_01';

interface FavoritesNavLinkProps {
  active: boolean;
  headerVisible: boolean;
  onNavigate: () => void;
}

const FavoritesNavLink: React.FC<FavoritesNavLinkProps> = ({
  active,
  headerVisible,
  onNavigate,
}) => {
  const [rendered, setRendered] = useState(active);
  const [displayText, setDisplayText] = useState(FAVORITES_LABEL);
  const [exiting, setExiting] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const playedEnterRef = useRef<boolean>(active);
  const exitingRef = useRef<boolean>(false);

  const clearAnim = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (active) {
      exitingRef.current = false;
      setExiting(false);
      setRendered(true);

      if (!headerVisible) {
        return;
      }

      if (reducedMotion) {
        playedEnterRef.current = true;
        setDisplayText(FAVORITES_LABEL);
        return;
      }

      if (!playedEnterRef.current) {
        playedEnterRef.current = true;
        clearAnim();
        let iteration = 0;

        intervalRef.current = setInterval(() => {
          setDisplayText(
            FAVORITES_LABEL.split('')
              .map((_char, index) => {
                if (index < iteration) {
                  return FAVORITES_LABEL[index];
                }
                return SCRAMBLE_CHARS[
                  Math.floor(Math.random() * SCRAMBLE_CHARS.length)
                ];
              })
              .join('')
          );

          if (iteration >= FAVORITES_LABEL.length) {
            clearAnim();
            setDisplayText(FAVORITES_LABEL);
          }

          iteration += 1 / 3;
        }, 30);
      }
      return;
    }

    playedEnterRef.current = false;
    if (!rendered) {
      return;
    }

    if (!headerVisible || reducedMotion) {
      clearAnim();
      exitingRef.current = false;
      setExiting(false);
      setRendered(false);
      setDisplayText(FAVORITES_LABEL);
      return;
    }

    if (!exitingRef.current) {
      exitingRef.current = true;
      setExiting(true);
      clearAnim();

      let step = 0;
      const totalSteps = 30;

      intervalRef.current = setInterval(() => {
        step += 1;
        const corruptCount = Math.min(
          FAVORITES_LABEL.length,
          Math.ceil((step / 20) * FAVORITES_LABEL.length)
        );
        const keepCount = Math.max(0, FAVORITES_LABEL.length - corruptCount);

        setDisplayText(
          FAVORITES_LABEL.split('')
            .map((char, index) =>
              index < keepCount
                ? char
                : SCRAMBLE_CHARS[
                    Math.floor(Math.random() * SCRAMBLE_CHARS.length)
                  ]
            )
            .join('')
        );

        if (step >= totalSteps) {
          clearAnim();
          exitingRef.current = false;
          setExiting(false);
          setRendered(false);
          setDisplayText(FAVORITES_LABEL);
        }
      }, 30);
    }
  }, [active, headerVisible, rendered, clearAnim]);

  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
        playedEnterRef.current = false;
        exitingRef.current = false;
      }
    };
  }, []);

  if (!rendered) {
    return null;
  }

  return (
    <a
      href="#favorites"
      aria-label={FAVORITES_LABEL}
      aria-hidden={exiting || undefined}
      tabIndex={exiting ? -1 : undefined}
      onClick={(e) => {
        e.preventDefault();
        if (exiting) return;
        e.currentTarget.blur();
        onNavigate();
      }}
      className={`hover:text-[#f0f0f0] hover:underline decoration-[#c30800] underline-offset-4 transition-all ease-out whitespace-nowrap shrink-0 py-2 ${
        exiting
          ? 'opacity-0 pointer-events-none duration-[850ms]'
          : 'opacity-100 duration-150'
      }`}
    >
      <span>{displayText}</span>
    </a>
  );
};

interface HomeHeaderProps {
  visible: boolean;
  hasFavorites: boolean;
  onScrollTop: () => void;
  onNavigateSection: (id: string) => void;
  wordmarkRef: React.RefObject<HTMLSpanElement | null>;
}

export const HomeHeader: React.FC<HomeHeaderProps> = ({
  visible,
  hasFavorites,
  onScrollTop,
  onNavigateSection,
  wordmarkRef,
}) => {
  return (
    <header
      id="home-header"
      style={{ position: 'fixed', top: 0, left: 0, right: 0 }}
      className={`topbar z-50 transition-opacity duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] [&:has(:focus-visible)]:opacity-100 [&:has(:focus-visible)]:pointer-events-auto ${
        visible
          ? 'opacity-100 pointer-events-auto'
          : 'opacity-0 pointer-events-none'
      }`}
    >
      <div className="topbar-inner">
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onScrollTop();
          }}
          className="brand cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c30800]"
          aria-label="0xCONFUSED - Return to top"
        >
          <span className="brand-logo-slot">
            <span className="hero-logo-inner" aria-hidden="true">
              <SkullLogo
                size={64}
                className="w-16 h-16 object-contain opacity-100"
              />
              <span
                className="skull-scanline-layer"
                style={{
                  WebkitMaskImage: 'url(./skull-logo.png)',
                  maskImage: 'url(./skull-logo.png)',
                  WebkitMaskSize: 'contain',
                  maskSize: 'contain',
                  WebkitMaskRepeat: 'no-repeat',
                  maskRepeat: 'no-repeat',
                  WebkitMaskPosition: 'center',
                  maskPosition: 'center',
                }}
              />
              <span
                className="skull-sweep-layer"
                style={{
                  WebkitMaskImage: 'url(./skull-logo.png)',
                  maskImage: 'url(./skull-logo.png)',
                  WebkitMaskSize: 'contain',
                  maskSize: 'contain',
                  WebkitMaskRepeat: 'no-repeat',
                  maskRepeat: 'no-repeat',
                  WebkitMaskPosition: 'center',
                  maskPosition: 'center',
                }}
              >
                <span className="skull-sweep-beam" />
              </span>
            </span>
          </span>

          <span className="brand-text-wrap">
            <span className="brand-title-row">
              <span ref={wordmarkRef} className="inline-flex items-center shrink-0">
                <ScrambleBrand
                  as="span"
                  className="brand-glitch-text whitespace-nowrap shrink-0"
                />
              </span>
              <span className="brand-mod font-mono">./home</span>
            </span>
          </span>
        </button>

        <nav
          aria-label="Primary sections"
          className="hidden md:flex items-center gap-6 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#8c8c8c]"
        >
          <FavoritesNavLink
            active={hasFavorites}
            headerVisible={visible}
            onNavigate={() => onNavigateSection('favorites')}
          />

          {[
            { id: 'featured', label: 'Featured' },
            { id: 'applications', label: 'Applications' },
            { id: 'resources', label: 'Resources' },
            { id: 'faq', label: 'FAQ' },
            { id: 'media', label: 'Media' },
          ].map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              aria-label={item.label}
              onClick={(e) => {
                e.preventDefault();
                e.currentTarget.blur();
                onNavigateSection(item.id);
              }}
              className="hover:text-[#f0f0f0] hover:underline decoration-[#c30800] underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-2"
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
};
