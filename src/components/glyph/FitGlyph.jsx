"use client";

import { useEffect, useRef, useState } from "react";

/**
 * FitGlyph — Variable Bricolage Grotesque hero / footer wordmark.
 *
 * - Fits `text` cleanly to container width via ResizeObserver (clamped by `maxFontSize`).
 * - Crops at `cropRatio` (default 0.72) along a crisp hairline so it rises out of the page.
 * - Plays a one-time staggered variable-font rise (wght 200 / wdth 75 -> wght 800 / wdth 100).
 * - On hover-capable desktop pointers (and when reduced motion is off), letters near the
 *   cursor smoothly gain weight via CSS custom properties + rAF with zero React re-renders.
 */
export default function FitGlyph({
  text,
  maxFontSize = 280,
  cropRatio = 0.72,
  interactive = true,
  variant = "campus", // "campus" | "footer"
  accentColor = null,
  showHalftone = true,
  className = "",
}) {
  const containerRef = useRef(null);
  const measureRef = useRef(null);
  const charRefs = useRef([]);
  const charCentersRef = useRef([]);
  const [fontSize, setFontSize] = useState(null);
  const [introState, setIntroState] = useState("init"); // "init" | "rising" | "done"

  const chars = Array.from(text);

  // Measure container width & compute exact fit font-size
  useEffect(() => {
    const container = containerRef.current;
    const measure = measureRef.current;
    if (!container || !measure) return;

    const computeSize = () => {
      const availableW = container.clientWidth;
      const baseW = measure.getBoundingClientRect().width;
      if (availableW <= 0 || baseW <= 0) return;

      // Measure at 100px reference size, scale to fill ~98% width, clamp by maxFontSize
      const fitted = Math.min(
        maxFontSize,
        Math.max(44, Math.floor((availableW * 0.985 * 100) / baseW))
      );
      setFontSize(fitted);
    };

    computeSize();

    // Re-measure once web fonts finish loading
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(computeSize);
    }

    const observer = new ResizeObserver(computeSize);
    observer.observe(container);
    return () => observer.disconnect();
  }, [text, maxFontSize]);

  // One-time staggered variable-axis rise on mount
  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReduced) {
      for (const el of charRefs.current) {
        if (!el) continue;
        el.style.setProperty("--w", "800");
        el.style.setProperty("--wd", "100");
      }
      setIntroState("done");
      return;
    }

    // Start condensed & light
    for (const el of charRefs.current) {
      if (!el) continue;
      el.style.setProperty("--w", "200");
      el.style.setProperty("--wd", "75");
    }

    const raf = requestAnimationFrame(() => {
      setIntroState("rising");
      charRefs.current.forEach((el, idx) => {
        if (!el) return;
        setTimeout(() => {
          el.style.setProperty("--w", "800");
          el.style.setProperty("--wd", "100");
        }, idx * 60);
      });
    });

    const finishTimer = setTimeout(
      () => setIntroState("done"),
      chars.length * 60 + 750
    );

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(finishTimer);
    };
  }, [text, chars.length]);

  // Desktop hover proximity weight effect (zero React re-renders)
  useEffect(() => {
    if (!interactive) return;
    const container = containerRef.current;
    if (!container) return;

    const noHover = window.matchMedia("(hover: none)").matches;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (noHover || prefersReduced) return;

    const cacheCenters = () => {
      charCentersRef.current = charRefs.current.map((el) => {
        if (!el) return null;
        const rect = el.getBoundingClientRect();
        return rect.left + rect.width / 2;
      });
    };

    cacheCenters();
    const resizeObs = new ResizeObserver(cacheCenters);
    resizeObs.observe(container);

    let rafId = null;
    let pointerX = null;

    const updateWeights = () => {
      rafId = null;
      if (pointerX === null) return;
      const radius = Math.max(140, (fontSize || 120) * 1.4);

      charRefs.current.forEach((el, idx) => {
        const cx = charCentersRef.current[idx];
        if (!el || cx == null) return;
        const dist = Math.abs(pointerX - cx);
        const t = Math.max(0, 1 - dist / radius);
        // Smooth falloff from 720 baseline up to 900 directly under cursor
        const w = Math.round(740 + t * t * 160);
        const wd = Math.round(96 + t * 4);
        el.style.setProperty("--w", String(w));
        el.style.setProperty("--wd", String(wd));
      });
    };

    const onPointerMove = (e) => {
      pointerX = e.clientX;
      if (rafId === null) {
        rafId = requestAnimationFrame(updateWeights);
      }
    };

    const onPointerLeave = () => {
      pointerX = null;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      charRefs.current.forEach((el) => {
        if (!el) return;
        el.style.setProperty("--w", "800");
        el.style.setProperty("--wd", "100");
      });
    };

    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("scroll", cacheCenters, { passive: true });

    return () => {
      resizeObs.disconnect();
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("scroll", cacheCenters);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [interactive, fontSize, text]);

  const effectiveFontSize = fontSize ?? Math.min(maxFontSize, 130);
  const croppedHeight = Math.round(effectiveFontSize * cropRatio);
  const gradientClass =
    variant === "footer" ? "fit-glyph-gradient-footer" : "fit-glyph-gradient";

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden select-none ${className}`}
      aria-hidden="true"
    >
      {/* Hidden 100px reference measurer (off-flow) */}
      <span
        ref={measureRef}
        className="pointer-events-none invisible absolute top-0 left-0 whitespace-nowrap font-glyph font-extrabold leading-none tracking-[-0.04em]"
        style={{
          fontSize: "100px",
          fontVariationSettings: '"wght" 800, "wdth" 100, "opsz" 96',
        }}
      >
        {text}
      </span>

      {/* Cropped glyph window */}
      <div
        className="relative w-full overflow-hidden flex items-start justify-center"
        style={{
          height: fontSize ? `${croppedHeight}px` : "clamp(72px, 16vw, 190px)",
        }}
      >
        <div
          className={`whitespace-nowrap font-glyph leading-[0.88] tracking-[-0.04em] ${gradientClass}`}
          style={{
            fontSize: fontSize
              ? `${fontSize}px`
              : "clamp(88px, 21vw, 240px)",
          }}
        >
          {chars.map((char, idx) => (
            <span
              key={`${char}-${idx}`}
              ref={(el) => {
                charRefs.current[idx] = el;
              }}
              data-intro={introState}
              className="fit-glyph-char"
            >
              {char === " " ? "\u00A0" : char}
            </span>
          ))}
        </div>

        {/* Fine halftone dot texture overlay */}
        {showHalftone && (
          <div className="fit-glyph-halftone pointer-events-none absolute inset-0" />
        )}
      </div>

      {/* Crisp baseline hairline + optional tiny campus accent underline */}
      {variant === "campus" && (
        <div className="relative h-px w-full bg-[#E5E7EB]">
          {accentColor && (
            <span
              className="absolute top-0 left-0 h-[2px] w-12 rounded-full"
              style={{ backgroundColor: accentColor }}
            />
          )}
        </div>
      )}
    </div>
  );
}
