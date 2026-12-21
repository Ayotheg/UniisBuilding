"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Reusable segmented pill control with a single sliding white indicator.
 * Works for both route navigation (`items` with `href`) and state toggles (`onChange`).
 */
export default function SegmentedNav({
  items,
  activeKey,
  onChange = null,
  className = "",
  ariaLabel = "Navigation",
}) {
  const containerRef = useRef(null);
  const itemRefs = useRef({});
  const [indicator, setIndicator] = useState({ left: 0, width: 0, ready: false });

  useIsomorphicLayoutEffect(() => {
    const update = () => {
      const activeEl = itemRefs.current[activeKey];
      const container = containerRef.current;
      if (!activeEl || !container) {
        setIndicator((prev) => ({ ...prev, ready: false }));
        return;
      }
      setIndicator({
        left: activeEl.offsetLeft,
        width: activeEl.offsetWidth,
        ready: true,
      });
    };

    update();
    const obs = new ResizeObserver(update);
    if (containerRef.current) obs.observe(containerRef.current);
    return () => obs.disconnect();
  }, [activeKey, items]);

  const hasIconOnly = items.some((i) => Boolean(i.icon && i.iconOnly));

  return (
    <div
      ref={containerRef}
      role={onChange ? "tablist" : "navigation"}
      aria-label={ariaLabel}
      className={`relative inline-flex max-w-full items-center rounded-xl bg-[#EFEFF2] p-1 ${
        hasIconOnly ? "" : "overflow-x-auto no-scrollbar"
      } ${className}`}
    >
      {/* Sliding active pill */}
      {indicator.ready && (
        <span
          aria-hidden="true"
          className="card-ring pointer-events-none absolute top-1 bottom-1 left-0 rounded-[9px] bg-white transition-transform duration-150 ease-out"
          style={{
            width: `${indicator.width}px`,
            transform: `translate3d(${indicator.left}px, 0, 0)`,
          }}
        />
      )}

      {items.map((item) => {
        const key = item.key ?? item.href;
        const isActive = key === activeKey;
        const Icon = item.icon || null;
        const iconOnly = Boolean(Icon && item.iconOnly);
        const baseClasses = `group relative z-10 inline-flex shrink-0 whitespace-nowrap items-center justify-center rounded-[9px] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
          iconOnly
            ? "h-9 w-11"
            : "px-3.5 py-1.5 text-[13.5px] font-medium"
        } ${
          isActive
            ? "text-[#0B0C0E]"
            : "text-[#525866] hover:text-[#0B0C0E]"
        }`;

        const content = iconOnly ? (
          <>
            <Icon size={20} weight={isActive ? "fill" : "regular"} />
            <span className="pointer-events-none absolute -bottom-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#0B0C0E] px-2 py-1 text-[11px] font-medium text-white opacity-0 shadow-sm transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
              {item.label}
            </span>
          </>
        ) : (
          item.label
        );

        if (onChange) {
          return (
            <button
              key={key}
              ref={(el) => {
                itemRefs.current[key] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={item.label}
              title={iconOnly ? item.label : undefined}
              onClick={() => onChange(key)}
              className={`${baseClasses} cursor-pointer`}
            >
              {content}
            </button>
          );
        }

        return (
          <Link
            key={key}
            ref={(el) => {
              itemRefs.current[key] = el;
            }}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            aria-label={item.label}
            title={iconOnly ? item.label : undefined}
            className={baseClasses}
          >
            {content}
          </Link>
        );
      })}
    </div>
  );
}
