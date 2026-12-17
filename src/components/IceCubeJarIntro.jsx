"use client";

import { useEffect, useRef, useCallback } from "react";
import { CUBE_LOGOS } from "@/data/cubeLogos";

function FallbackSymbol({ symbol, color }) {
  const props = {
    width: 20,
    height: 20,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: color,
    strokeWidth: 2.2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  switch (symbol) {
    case "spark":
      return (
        <svg {...props} fill={color} stroke="none">
          <path d="M12 2.5L14.6 9.4L21.5 12L14.6 14.6L12 21.5L9.4 14.6L2.5 12L9.4 9.4L12 2.5Z" />
        </svg>
      );
    case "code":
      return (
        <svg {...props}>
          <polyline points="8 7 3 12 8 17" />
          <polyline points="16 7 21 12 16 17" />
          <line x1="14" y1="5" x2="10" y2="19" />
        </svg>
      );
    case "arrow":
      return (
        <svg {...props}>
          <line x1="5" y1="12" x2="19" y2="12" />
          <polyline points="13 6 19 12 13 18" />
        </svg>
      );
    case "bolt":
      return (
        <svg {...props} fill={color} stroke="none">
          <path d="M13 2L4.5 13.5H11.5L10.5 22L19.5 10.5H12.5L13 2Z" />
        </svg>
      );
    case "pin":
      return (
        <svg {...props}>
          <path d="M12 21s6-5.4 6-10a6 6 0 1 0-12 0c0 4.6 6 10 6 10z" />
          <circle cx="12" cy="11" r="2.2" fill={color} stroke="none" />
        </svg>
      );
    case "receipt":
      return (
        <svg {...props}>
          <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z" />
          <line x1="9" y1="8" x2="15" y2="8" />
          <line x1="9" y1="12" x2="13" y2="12" />
        </svg>
      );
    case "wallet":
      return (
        <svg {...props}>
          <rect x="3" y="6" width="18" height="13" rx="3" />
          <circle cx="16" cy="12.5" r="1.4" fill={color} stroke="none" />
        </svg>
      );
    case "book":
      return (
        <svg {...props}>
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5z" />
          <line x1="8" y1="8" x2="16" y2="8" />
        </svg>
      );
    case "cup":
      return (
        <svg {...props}>
          <path d="M5 8h11v6a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5V8z" />
          <path d="M16 9h2a2.5 2.5 0 0 1 0 5h-2" />
        </svg>
      );
    case "pulse":
      return (
        <svg {...props}>
          <polyline points="3 12 7 12 10 5 14 19 17 12 21 12" />
        </svg>
      );
    case "star":
      return (
        <svg {...props} fill={color} stroke="none">
          <path d="M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 16.9 6.6 19.8l1-6.1-4.4-4.3 6.1-.9L12 3z" />
        </svg>
      );
    case "home":
      return (
        <svg {...props}>
          <path d="M4 11l8-7 8 7" />
          <path d="M6 10v9h12v-9" />
        </svg>
      );
    case "grid":
      return (
        <svg {...props}>
          <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
          <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
          <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
          <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
        </svg>
      );
    case "layers":
      return (
        <svg {...props}>
          <polygon points="12 4 3 9 12 14 21 9 12 4" />
          <polyline points="3 14 12 19 21 14" />
        </svg>
      );
    case "doc":
      return (
        <svg {...props}>
          <path d="M7 3h7l5 5v13H7V3z" />
          <line x1="10" y1="12" x2="16" y2="12" />
          <line x1="10" y1="16" x2="14" y2="16" />
        </svg>
      );
    case "wave":
      return (
        <svg {...props}>
          <path d="M3 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0" />
        </svg>
      );
    case "cube":
      return (
        <svg {...props}>
          <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
          <polyline points="12 12 20 7.5" />
          <polyline points="12 12 4 7.5" />
          <line x1="12" y1="12" x2="12" y2="21" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="8" />
          <polygon points="15 9 13 13 9 15 11 11 15 9" fill={color} stroke="none" />
        </svg>
      );
  }
}

function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45c-.28 1.48-1.12 2.74-2.38 3.58v2.98h3.85c2.25-2.07 3.57-5.12 3.57-8.59z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.85-2.98c-1.07.72-2.44 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.28v3.08C3.25 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.25 14.29A7.18 7.18 0 0 1 4.87 12c0-.79.14-1.56.38-2.29V6.63H1.28A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.28 5.37l3.97-3.08z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.7 1.28 6.63l3.97 3.08C6.2 6.87 8.86 4.75 12 4.75z"
      />
    </svg>
  );
}

export default function IceCubeJarIntro({ logos = CUBE_LOGOS, onContinueWithGoogle }) {
  const jarRef = useRef(null);
  const cubeElsRef = useRef([]);
  const bodiesRef = useRef([]);
  const rafRef = useRef(null);
  const wakeRef = useRef(null);

  const handleContinue = useCallback(() => {
    if (typeof onContinueWithGoogle === "function") {
      onContinueWithGoogle();
    }
  }, [onContinueWithGoogle]);

  const nudgeCube = useCallback((index) => {
    const body = bodiesRef.current[index];
    if (!body) return;
    body.vy = -8.5 - Math.random() * 3.5;
    body.vx = (Math.random() - 0.5) * 6;
    body.vAngle = (Math.random() - 0.5) * 8;
    if (typeof wakeRef.current === "function") {
      wakeRef.current();
    }
  }, []);

  useEffect(() => {
    const jar = jarRef.current;
    if (!jar) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const getCubeSize = (width) => (width < 640 ? 56 : 64);

    let width = jar.clientWidth;
    let height = jar.clientHeight;
    let size = getCubeSize(width);
    const wallPad = 10;
    const floorPad = 8;

    const initBodies = (restingOnly) => {
      width = jar.clientWidth;
      height = jar.clientHeight;
      size = getCubeSize(width);

      const cols = Math.max(4, Math.floor((width - wallPad * 2) / (size + 4)));
      const colStep = (width - wallPad * 2 - size) / Math.max(1, cols - 1);

      return logos.map((_, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const rowOffset = row % 2 === 1 ? colStep * 0.35 : 0;
        const baseX = Math.min(
          width - wallPad - size,
          Math.max(wallPad, wallPad + col * colStep + rowOffset + (Math.random() - 0.5) * 14)
        );

        if (restingOnly) {
          const restY = height - floorPad - size - row * (size - 4);
          return {
            x: baseX,
            y: restY,
            vx: 0,
            vy: 0,
            angle: (Math.random() - 0.5) * 14,
            vAngle: 0,
          };
        }

        // Simultaneous release just above the jar opening in offset rows
        const spawnY = -size - 16 - row * (size * 1.18) - Math.random() * 24;
        return {
          x: baseX,
          y: spawnY,
          vx: (Math.random() - 0.5) * 1.6,
          vy: 1.5 + Math.random() * 2.2,
          angle: (Math.random() - 0.5) * 32,
          vAngle: (Math.random() - 0.5) * 2.4,
        };
      });
    };

    const paintBodies = (bodies) => {
      for (let i = 0; i < bodies.length; i++) {
        const el = cubeElsRef.current[i];
        if (!el) continue;
        const b = bodies[i];
        el.style.width = `${size}px`;
        el.style.height = `${size}px`;
        el.style.transform = `translate3d(${b.x.toFixed(2)}px, ${b.y.toFixed(2)}px, 0) rotate(${b.angle.toFixed(2)}deg)`;
      }
    };

    bodiesRef.current = initBodies(prefersReducedMotion);
    paintBodies(bodiesRef.current);

    if (prefersReducedMotion) {
      return;
    }

    let lastTime = performance.now();
    let calmFrames = 0;
    let running = false;

    const step = (now) => {
      const rawDt = (now - lastTime) / 16.6667;
      lastTime = now;
      // Clamp dt so tab switching never causes cubes to tunnel through walls
      const dt = Math.min(rawDt, 2.0);

      const bodies = bodiesRef.current;
      const floorY = height - floorPad - size;
      const minX = wallPad;
      const maxX = width - wallPad - size;

      // 1. Integrate gravity, air drag, and glass jar boundary collisions
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        b.vy += 0.84 * dt;
        b.vx *= Math.pow(0.965, dt);
        b.vAngle *= Math.pow(0.925, dt);

        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.angle += b.vAngle * dt;

        // Left glass jar wall
        if (b.x < minX) {
          b.x = minX;
          b.vx = Math.abs(b.vx) * 0.34;
          b.vAngle += b.vy * 0.14;
        }
        // Right glass jar wall
        if (b.x > maxX) {
          b.x = maxX;
          b.vx = -Math.abs(b.vx) * 0.34;
          b.vAngle -= b.vy * 0.14;
        }
        // Solid glass jar floor
        if (b.y > floorY) {
          b.y = floorY;
          if (Math.abs(b.vy) > 1.2) {
            b.vy = -b.vy * 0.22;
          } else {
            b.vy = 0;
          }
          b.vx *= 0.72;
          // Gently level tilted cubes slightly when sliding on the flat bottom
          b.vAngle = b.vAngle * 0.72 - b.angle * 0.018;
        }
      }

      // 2. Solid stacking: 6-pass box-to-box overlap separation + realistic torque
      const minDist = size - 1.5;
      for (let pass = 0; pass < 6; pass++) {
        for (let i = 0; i < bodies.length; i++) {
          const a = bodies[i];
          for (let j = i + 1; j < bodies.length; j++) {
            const b = bodies[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const overlapX = minDist - Math.abs(dx);
            const overlapY = minDist - Math.abs(dy);

            if (overlapX > 0 && overlapY > 0) {
              if (overlapY < overlapX) {
                // Vertical stacking: lift the upper cube predominantly (82%)
                const sign = dy >= 0 ? 1 : -1;
                if (sign > 0) {
                  // a is above b
                  a.y -= overlapY * 0.82;
                  b.y += overlapY * 0.18;
                  if (a.vy > 0) a.vy *= -0.14;
                  a.vx *= 0.84;
                  // Natural corner tilt when landing off-center on another cube
                  a.vAngle += (dx / size) * 0.35;
                } else {
                  // b is above a
                  b.y -= overlapY * 0.82;
                  a.y += overlapY * 0.18;
                  if (b.vy > 0) b.vy *= -0.14;
                  b.vx *= 0.84;
                  b.vAngle -= (dx / size) * 0.35;
                }
              } else {
                // Horizontal separation
                const sign = dx >= 0 ? 1 : -1;
                const push = overlapX * 0.5;
                a.x -= sign * push;
                b.x += sign * push;

                const avgVx = (a.vx + b.vx) * 0.5;
                a.vx = avgVx - sign * 0.25;
                b.vx = avgVx + sign * 0.25;
              }
            }
          }

          // Re-clamp inside jar walls & floor after separation
          if (a.x < minX) a.x = minX;
          if (a.x > maxX) a.x = maxX;
          if (a.y > floorY) a.y = floorY;
        }
      }

      // 3. Paint GPU transforms & measure total kinetic energy for auto-sleep
      let energy = 0;
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        energy +=
          Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.vAngle) * 0.35;
      }

      paintBodies(bodies);

      if (energy < 0.35) {
        calmFrames += 1;
      } else {
        calmFrames = 0;
      }

      if (calmFrames >= 45) {
        running = false;
        rafRef.current = null;
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };

    const startLoop = () => {
      calmFrames = 0;
      if (!running) {
        running = true;
        lastTime = performance.now();
        rafRef.current = requestAnimationFrame(step);
      }
    };

    wakeRef.current = startLoop;
    startLoop();

    const handleResize = () => {
      if (!jarRef.current) return;
      width = jarRef.current.clientWidth;
      height = jarRef.current.clientHeight;
      size = getCubeSize(width);
      startLoop();
    };

    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      running = false;
    };
  }, [logos]);

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-[#FFFFFF] flex justify-center">
      {/* Contained Glass Jar Vessel — full-bleed on mobile, sleek crystal vessel on desktop */}
      <div
        ref={jarRef}
        className="glass-jar-vessel relative h-full w-full max-w-[520px] overflow-hidden"
      >
        {/* Subtle static frosted glass noise overlay */}
        <div
          aria-hidden="true"
          className="glass-jar-noise pointer-events-none absolute inset-0 z-10"
        />

        {/* Falling & Settling Solid Ice Cubes */}
        <div className="absolute inset-0 z-20" aria-label="Campus product logos">
          {logos.map((item, idx) => (
            <button
              key={item.id}
              ref={(el) => {
                cubeElsRef.current[idx] = el;
              }}
              type="button"
              onClick={() => nudgeCube(idx)}
              title={`${item.name} (${item.campus})`}
              aria-label={`${item.name} — tap to nudge`}
              className="ice-cube-glass will-change-transform absolute top-0 left-0 flex items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
              style={{
                width: 56,
                height: 56,
                transform: "translate3d(-200px, -200px, 0)",
              }}
            >
              {item.image ? (
                <img
                  src={item.image}
                  alt={item.name}
                  draggable={false}
                  className="ice-cube-logo-well h-[64%] w-[64%] rounded-[10px] object-cover"
                />
              ) : (
                <span
                  className="ice-cube-logo-well flex h-[62%] w-[62%] items-center justify-center rounded-[10px]"
                  style={{ backgroundColor: item.bg }}
                >
                  <FallbackSymbol symbol={item.symbol} color={item.fg} />
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Frosted White Overlay CTA (Continue with Google) */}
        <div className="pointer-events-none fixed inset-x-0 bottom-7 z-30 flex justify-center px-5">
          <button
            type="button"
            onClick={handleContinue}
            className="frosted-google-cta pointer-events-auto flex h-[54px] w-full max-w-[340px] items-center justify-center gap-3 px-6 text-[15px] font-semibold tracking-[-0.01em] text-[#0B0C0E] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <GoogleMark />
            <span>Continue with Google</span>
          </button>
        </div>
      </div>
    </main>
  );
}
