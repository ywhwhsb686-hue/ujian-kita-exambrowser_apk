import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Link2, QrCode } from 'lucide-react';
import { AppStrings } from '../i18n/translations';
import { ensureGsapPlugins, gsap, prefersReducedMotion } from '../services/motionSetup';
import { isUrlSessionCompleted } from '../services/storage';
import { ExamSettings } from '../types/exam';
import { validateExamUrl } from '../utils/urlValidator';

interface HomePortalViewProps {
  settings: ExamSettings;
  t: AppStrings;
  onStartExam: (payload: {
    sessionTitle: string;
    targetUrl: string;
  }) => void;
  onOpenQrScanner: () => void;
  urlInput: string;
  onChangeUrlInput: (next: string) => void;
}

export const HomePortalView: React.FC<HomePortalViewProps> = ({
  settings,
  t,
  onStartExam,
  onOpenQrScanner,
  urlInput,
  onChangeUrlInput,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [customTitle, setCustomTitle] = useState(settings.defaultSessionTitle);
  const [urlError, setUrlError] = useState<string | null>(null);
  const activeFieldRef = useRef<HTMLInputElement | null>(null);
  const scrollTimersRef = useRef<number[]>([]);
  const scopeRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const scope = scopeRef.current;
    if (!scope || prefersReducedMotion()) return;

    ensureGsapPlugins();
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.home-gsap-stagger',
        { opacity: 0, y: 12 },
        {
          opacity: 1,
          y: 0,
          duration: 0.36,
          stagger: 0.06,
          ease: 'power2.out',
          force3D: true,
          clearProps: 'transform,opacity',
        }
      );
    }, scopeRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    setCustomTitle(settings.defaultSessionTitle);
  }, [settings.defaultSessionTitle]);

  useEffect(() => {
    if (!urlInput && urlError) {
      setUrlError(null);
    }
  }, [urlInput, urlError]);

  const scrollFieldIntoComfortView = useCallback((el: HTMLInputElement | null) => {
    if (!el) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({
      behavior: reduced ? 'auto' : 'smooth',
      block: 'center',
      inline: 'nearest',
    });
  }, []);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const onViewportResize = () => {
      if (activeFieldRef.current && document.activeElement === activeFieldRef.current) {
        scrollFieldIntoComfortView(activeFieldRef.current);
      }
    };
    vv.addEventListener('resize', onViewportResize);
    return () => {
      vv.removeEventListener('resize', onViewportResize);
    };
  }, [scrollFieldIntoComfortView]);

  useEffect(() => {
    return () => {
      scrollTimersRef.current.forEach((id) => window.clearTimeout(id));
      scrollTimersRef.current = [];
    };
  }, []);

  const handleFieldFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    activeFieldRef.current = el;
    scrollTimersRef.current.forEach((id) => window.clearTimeout(id));
    scrollTimersRef.current = [
      window.setTimeout(() => scrollFieldIntoComfortView(el), 120),
      window.setTimeout(() => scrollFieldIntoComfortView(el), 320),
    ];
  };

  const handleFieldBlur = () => {
    activeFieldRef.current = null;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateExamUrl(urlInput, t);
    if (!result.isValid) {
      setUrlError(result.error || t.urlInvalidError);
      return;
    }

    if (isUrlSessionCompleted(result.normalizedUrl)) {
      setUrlError(t.sessionLockedCompletedError);
      return;
    }

    setUrlError(null);
    onStartExam({
      sessionTitle: customTitle.trim() || settings.defaultSessionTitle,
      targetUrl: result.normalizedUrl,
    });
  };

  return (
    <div ref={scopeRef} className="max-w-xl mx-auto pt-3 sm:pt-8 pb-8">
      <header className="mb-6 sm:mb-7">
        <h1 className="home-gsap-stagger theme-heading text-[1.75rem] sm:text-[2.2rem] font-bold tracking-[-0.02em] leading-[1.2] text-[var(--text-primary)]">
          {t.homeHeading}
        </h1>
        <p className="home-gsap-stagger text-sm sm:text-[15px] text-[var(--text-secondary)] mt-2 leading-[1.6] max-w-[46ch]">
          {t.homeSubtitle}
        </p>
      </header>

      <section className="home-gsap-stagger app-surface p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="exam-url-input"
              className="theme-heading block text-base sm:text-lg font-bold tracking-[-0.01em] text-[var(--text-primary)]"
            >
              {t.examUrlLabel}
            </label>
            <p className="text-[13px] sm:text-sm text-[var(--text-secondary)] mt-1 mb-3 leading-[1.5]">
              {t.examUrlHelper}
            </p>
            <div className="relative">
              <Link2 className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="exam-url-input"
                type="url"
                inputMode="url"
                value={urlInput}
                onChange={(e) => {
                  onChangeUrlInput(e.target.value);
                  if (urlError) setUrlError(null);
                }}
                onFocus={handleFieldFocus}
                onBlur={handleFieldBlur}
                placeholder={t.examUrlPlaceholder}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                className="app-input allow-input-select w-full h-12 pl-10 pr-3.5 rounded-xl text-sm sm:text-base font-mono placeholder:font-sans placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/25 focus:border-[var(--accent-primary)] transition-all"
              />
            </div>

            {urlError && (
              <p role="alert" className="mt-2 text-xs font-medium text-[var(--danger-text)] leading-relaxed">
                {urlError}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="session-title-input"
              className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
            >
              {t.sessionTitleLabel}
            </label>
            <input
              id="session-title-input"
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              onFocus={handleFieldFocus}
              onBlur={handleFieldBlur}
              placeholder={t.sessionTitlePlaceholder}
              autoComplete="off"
              className="app-input allow-input-select w-full h-11 px-3.5 rounded-xl text-sm placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/25 focus:border-[var(--accent-primary)] transition-all"
            />
          </div>

          <motion.button
            type="submit"
            whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
            className="app-btn-primary btn-press w-full min-h-[48px] px-5 rounded-xl text-sm sm:text-base font-semibold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <span>{t.startExamBtn}</span>
            <ArrowRight className="w-4 h-4" />
          </motion.button>
        </form>

        <div className="mt-6 pt-6 border-t border-[var(--divider-subtle)]">
          <h2 className="theme-heading text-base sm:text-lg font-bold tracking-[-0.01em] text-[var(--text-primary)]">
            {t.qrSectionTitle}
          </h2>
          <p className="text-[13px] sm:text-sm text-[var(--text-secondary)] mt-1 mb-3.5 leading-[1.5]">
            {t.qrSectionDesc}
          </p>
          <motion.button
            type="button"
            whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
            onClick={onOpenQrScanner}
            className="app-btn-secondary btn-press w-full min-h-[46px] px-5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap"
          >
            <QrCode className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
            <span>{t.scanQrBtn}</span>
          </motion.button>
        </div>

        <p className="mt-5 pt-4 border-t border-[var(--divider-subtle)] text-xs sm:text-[13px] text-[var(--text-secondary)] leading-[1.6]">
          {t.protocolNote}
        </p>
      </section>
    </div>
  );
};
