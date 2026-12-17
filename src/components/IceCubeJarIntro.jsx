"use client";

import { useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { CUBE_LOGOS } from "@/data/cubeLogos";

function FallbackSymbol({ symbol, color }) {
  const props = {
    className: "w-[52%] h-[52%]",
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

/**
 * Compute responsive cube dimensions and horizontal bounds so the jar works
 * naturally across mobile phones, tablets, laptops, and ultrawide desktops.
 */
function getLayoutMetrics(viewportWidth, viewportHeight) {
  let size = 54;
  let sidePad = 12;
  let floorPad = 14;

  if (viewportWidth >= 1440) {
    size = 82;
    sidePad = 32;
    floorPad = 20;
  } else if (viewportWidth >= 1024) {
    size = 74;
    sidePad = 24;
    floorPad = 18;
  } else if (viewportWidth >= 640) {
    size = 64;
    sidePad = 18;
    floorPad = 16;
  }

  // Keep cubes safely inside visible screen bounds even when tilted up to ~20deg
  const rotMargin = Math.ceil(size * 0.14);
  const minX = sidePad + rotMargin;
  const minY = sidePad + rotMargin;
  const maxX = Math.max(minX, viewportWidth - sidePad - rotMargin - size);
  const floorY = Math.max(size, viewportHeight - floorPad - rotMargin - size);

  return { size, minX, maxX, minY, floorY };
}

export default function IceCubeJarIntro({ logos = CUBE_LOGOS, onContinueWithGoogle }) {
  const router = useRouter();
  const jarRef = useRef(null);
  const cubeElsRef = useRef([]);
  const bodiesRef = useRef([]);
  const rafRef = useRef(null);
  const wakeRef = useRef(null);
  const gravityRef = useRef({ x: 0, y: 0.84 });
  const enableSensorsRef = useRef(null);

  const handleContinue = useCallback(() => {
    if (typeof onContinueWithGoogle === "function") {
      onContinueWithGoogle();
      return;
    }
    router.push("/discover");
  }, [onContinueWithGoogle, router]);

  const requestSensorsOnTap = useCallback(() => {
    if (typeof enableSensorsRef.current === "function") {
      enableSensorsRef.current();
    }
  }, []);

  const nudgeCube = useCallback((index) => {
    if (typeof enableSensorsRef.current === "function") {
      enableSensorsRef.current();
    }
    const body = bodiesRef.current[index];
    if (!body) return;
    body.vy = -9.5 - Math.random() * 4;
    body.vx = (Math.random() - 0.5) * 8;
    body.vAngle = (Math.random() - 0.5) * 9;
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

    let metrics = getLayoutMetrics(jar.clientWidth, jar.clientHeight);

    const clampBody = (b) => {
      if (b.x < metrics.minX) b.x = metrics.minX;
      if (b.x > metrics.maxX) b.x = metrics.maxX;
      if (b.enteredJar && b.y < metrics.minY) b.y = metrics.minY;
      if (b.y > metrics.floorY) b.y = metrics.floorY;
    };

    const initBodies = (restingOnly) => {
      metrics = getLayoutMetrics(jar.clientWidth, jar.clientHeight);
      const { size, minX, maxX, floorY } = metrics;
      const usableW = Math.max(size, maxX - minX);

      // On wide screens, cluster the initial drop into a balanced central column (~7-8 cubes wide)
      // so the 18 cubes stack into a lush 2-3 row pile above the CTA, while still bouncing freely across full viewport walls.
      const dropSpan = Math.min(usableW, size * 7.5);
      const dropLeft = minX + (usableW - dropSpan) * 0.5;
      const maxCols = Math.max(4, Math.floor(dropSpan / (size + 4)));
      const cols = Math.min(logos.length, maxCols);
      const colStep = cols > 1 ? dropSpan / (cols - 1) : 0;

      return logos.map((_, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const rowOffset = row % 2 === 1 ? Math.min(size * 0.4, colStep * 0.35) : 0;
        const jitterX = (Math.random() - 0.5) * Math.min(18, size * 0.28);
        const baseX = Math.min(
          maxX,
          Math.max(minX, dropLeft + col * colStep + rowOffset + jitterX)
        );

        if (restingOnly) {
          const restY = Math.max(12, floorY - row * (size - 2));
          return {
            x: baseX,
            y: restY,
            vx: 0,
            vy: 0,
            angle: (Math.random() - 0.5) * 14,
            vAngle: 0,
            enteredJar: true,
          };
        }

        // Simultaneous release just above the top edge in offset rows
        const spawnY = -size - 14 - row * (size * 1.15) - Math.random() * 24;
        return {
          x: baseX,
          y: spawnY,
          vx: (Math.random() - 0.5) * 2.2,
          vy: 1.6 + Math.random() * 2.2,
          angle: (Math.random() - 0.5) * 28,
          vAngle: (Math.random() - 0.5) * 2.2,
          enteredJar: false,
        };
      });
    };

    const paintBodies = (bodies) => {
      const { size } = metrics;
      for (let i = 0; i < bodies.length; i++) {
        const el = cubeElsRef.current[i];
        if (!el) continue;
        const b = bodies[i];
        clampBody(b);
        el.style.width = `${size}px`;
        el.style.height = `${size}px`;
        el.style.transform = `translate3d(${b.x.toFixed(2)}px, ${b.y.toFixed(2)}px, 0) rotate(${b.angle.toFixed(2)}deg)`;
      }
    };

    bodiesRef.current = initBodies(prefersReducedMotion);
    paintBodies(bodiesRef.current);

    let lastTime = performance.now();
    let calmFrames = 0;
    let running = false;

    const step = (now) => {
      const rawDt = (now - lastTime) / 16.6667;
      lastTime = now;
      const dt = Math.min(rawDt, 2.0);

      const bodies = bodiesRef.current;
      const { size, minX, maxX, minY, floorY } = metrics;
      const gx = gravityRef.current.x;
      const gy = gravityRef.current.y;

      // 1. Integrate tilt-aware gravity, air drag, and glass wall/floor/ceiling collisions
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        b.vx += gx * dt;
        b.vy += gy * dt;
        b.vx *= Math.pow(0.965, dt);
        b.vAngle *= Math.pow(0.925, dt);

        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.angle += b.vAngle * dt;

        if (!b.enteredJar && b.y >= minY) {
          b.enteredJar = true;
        }

        // Left wall
        if (b.x < minX) {
          b.x = minX;
          b.vx = Math.abs(b.vx) * 0.34;
          b.vAngle += b.vy * 0.12;
        }
        // Right wall
        if (b.x > maxX) {
          b.x = maxX;
          b.vx = -Math.abs(b.vx) * 0.34;
          b.vAngle -= b.vy * 0.12;
        }
        // Top ceiling (once inside jar, so upside-down tilt or shakes stay contained)
        if (b.enteredJar && b.y < minY) {
          b.y = minY;
          if (b.vy < -1.0) {
            b.vy = -b.vy * 0.24;
          } else {
            b.vy = 0;
          }
          b.vx *= 0.8;
        }
        // Solid bottom floor (strictly inside viewport)
        if (b.y > floorY) {
          b.y = floorY;
          if (Math.abs(b.vy) > 1.2) {
            b.vy = -b.vy * 0.22;
          } else {
            b.vy = 0;
          }
          b.vx *= 0.78;
          b.vAngle = b.vAngle * 0.74 - b.angle * 0.018 + b.vx * 0.08;
        }
      }

      // 2. Solid stacking: 6-pass box-to-box overlap separation
      const minDist = size - 1;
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
                if (dy >= 0) {
                  // a is above b — push a upward, only push b down if not on floor
                  const bAtFloor = b.y >= floorY - 0.5;
                  a.y -= overlapY * (bAtFloor ? 1.0 : 0.85);
                  if (!bAtFloor) b.y += overlapY * 0.15;
                  if (a.vy > 0) a.vy *= -0.14;
                  a.vx *= 0.84;
                  a.vAngle += (dx / size) * 0.32;
                } else {
                  // b is above a — push b upward, only push a down if not on floor
                  const aAtFloor = a.y >= floorY - 0.5;
                  b.y -= overlapY * (aAtFloor ? 1.0 : 0.85);
                  if (!aAtFloor) a.y += overlapY * 0.15;
                  if (b.vy > 0) b.vy *= -0.14;
                  b.vx *= 0.84;
                  b.vAngle -= (dx / size) * 0.32;
                }
              } else {
                const sign = dx >= 0 ? 1 : -1;
                const push = overlapX * 0.5;
                a.x -= sign * push;
                b.x += sign * push;

                const avgVx = (a.vx + b.vx) * 0.5;
                a.vx = avgVx - sign * 0.25;
                b.vx = avgVx + sign * 0.25;
              }
              clampBody(a);
              clampBody(b);
            }
          }
          clampBody(a);
        }
      }

      // 3. Measure total kinetic energy for auto-sleep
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
      if (prefersReducedMotion) return;
      calmFrames = 0;
      if (!running) {
        running = true;
        lastTime = performance.now();
        rafRef.current = requestAnimationFrame(step);
      }
    };

    wakeRef.current = startLoop;
    startLoop();

    // Device tilt (gyroscope) & physical shake (accelerometer) support
    let sensorsAttached = false;
    let lastAcc = null;
    let lastShakeAt = 0;

    const handleOrientation = (e) => {
      if (prefersReducedMotion) return;
      if (e.gamma == null && e.beta == null) return;

      const rawGamma = e.gamma ?? 0; // -90..90 (left/right tilt in portrait)
      const rawBeta = e.beta ?? 75; // -180..180 (front/back tilt in portrait)

      // Account for screen rotation (portrait vs landscape)
      const screenAngle =
        (typeof window.screen !== "undefined" &&
          window.screen.orientation &&
          window.screen.orientation.angle) ||
        window.orientation ||
        0;

      let tiltX = rawGamma;
      let tiltY = rawBeta;
      if (screenAngle === 90) {
        tiltX = rawBeta;
        tiltY = -rawGamma;
      } else if (screenAngle === -90 || screenAngle === 270) {
        tiltX = -rawBeta;
        tiltY = rawGamma;
      } else if (screenAngle === 180) {
        tiltX = -rawGamma;
        tiltY = -rawBeta;
      }

      // Small deadzone (~2.5deg) so resting flat doesn't prevent auto-sleep
      const effectiveTiltX = Math.abs(tiltX) < 2.5 ? 0 : tiltX;
      const radX = (Math.max(-70, Math.min(70, effectiveTiltX)) * Math.PI) / 180;
      const nextGx = Math.sin(radX) * 0.86;

      // Map front/back tilt smoothly while keeping downward weight upright
      const clampedY = Math.max(-45, Math.min(90, tiltY));
      const nextGy =
        clampedY >= 0
          ? Math.max(0.28, Math.sin((Math.max(20, clampedY) * Math.PI) / 180) * 0.84)
          : (clampedY / 45) * 0.52;

      const prev = gravityRef.current;
      const delta = Math.abs(nextGx - prev.x) + Math.abs(nextGy - prev.y);
      gravityRef.current = { x: nextGx, y: nextGy };

      if (delta > 0.025 || Math.abs(nextGx) > 0.07 || nextGy < 0.15) {
        startLoop();
      }
    };

    const handleMotion = (e) => {
      if (prefersReducedMotion) return;
      const acc = e.accelerationIncludingGravity || e.acceleration;
      if (!acc || acc.x == null || acc.y == null || acc.z == null) return;

      if (!lastAcc) {
        lastAcc = { x: acc.x, y: acc.y, z: acc.z };
        return;
      }

      const dx = acc.x - lastAcc.x;
      const dy = acc.y - lastAcc.y;
      const dz = acc.z - lastAcc.z;
      lastAcc = { x: acc.x, y: acc.y, z: acc.z };

      const jerk = Math.hypot(dx, dy, dz);
      const now = performance.now();
      if (jerk > 11.5 && now - lastShakeAt > 180) {
        lastShakeAt = now;
        const strength = Math.min(2.2, jerk / 11.5);
        const bodies = bodiesRef.current;
        for (let i = 0; i < bodies.length; i++) {
          const b = bodies[i];
          b.vx += (-dx * 0.42 + (Math.random() - 0.5) * 5) * strength;
          b.vy += (-Math.abs(dy) * 0.35 - 3.5 - Math.random() * 4.5) * strength;
          b.vAngle += (Math.random() - 0.5) * 9 * strength;
        }
        startLoop();
      }
    };

    const attachSensorListeners = () => {
      if (sensorsAttached || prefersReducedMotion) return;
      sensorsAttached = true;
      window.addEventListener("deviceorientation", handleOrientation, {
        passive: true,
      });
      window.addEventListener("devicemotion", handleMotion, {
        passive: true,
      });
    };

    // Android & non-gated browsers attach immediately; iOS 13+ attaches on first tap
    const needsIosPermission =
      (typeof DeviceOrientationEvent !== "undefined" &&
        typeof DeviceOrientationEvent.requestPermission === "function") ||
      (typeof DeviceMotionEvent !== "undefined" &&
        typeof DeviceMotionEvent.requestPermission === "function");

    if (!needsIosPermission) {
      attachSensorListeners();
    }

    enableSensorsRef.current = async () => {
      if (sensorsAttached || prefersReducedMotion) return;
      try {
        let granted = true;
        if (
          typeof DeviceOrientationEvent !== "undefined" &&
          typeof DeviceOrientationEvent.requestPermission === "function"
        ) {
          const res = await DeviceOrientationEvent.requestPermission();
          granted = res === "granted";
        }
        if (
          typeof DeviceMotionEvent !== "undefined" &&
          typeof DeviceMotionEvent.requestPermission === "function"
        ) {
          const res = await DeviceMotionEvent.requestPermission();
          granted = granted || res === "granted";
        }
        if (granted) {
          attachSensorListeners();
        }
      } catch {
        // Ignore if dismissed or unsupported over plain HTTP
      }
    };

    // Use ResizeObserver so responsive changes on any device re-clamp cleanly
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextW = entry.contentRect.width;
      const nextH = entry.contentRect.height;
      if (nextW <= 0 || nextH <= 0) return;

      const prevMetrics = metrics;
      metrics = getLayoutMetrics(nextW, nextH);

      // Proportionally rescale horizontal positions so cubes stay evenly spread on resize
      const prevSpan = Math.max(1, prevMetrics.maxX - prevMetrics.minX);
      const nextSpan = Math.max(1, metrics.maxX - metrics.minX);
      for (let i = 0; i < bodiesRef.current.length; i++) {
        const b = bodiesRef.current[i];
        const ratioX = (b.x - prevMetrics.minX) / prevSpan;
        b.x = metrics.minX + Math.min(1, Math.max(0, ratioX)) * nextSpan;
        clampBody(b);
      }

      if (prefersReducedMotion) {
        paintBodies(bodiesRef.current);
      } else {
        startLoop();
      }
    });

    observer.observe(jar);

    return () => {
      observer.disconnect();
      if (sensorsAttached) {
        window.removeEventListener("deviceorientation", handleOrientation);
        window.removeEventListener("devicemotion", handleMotion);
      }
      enableSensorsRef.current = null;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      running = false;
    };
  }, [logos]);

  return (
    <main className="fixed inset-0 w-full h-[100dvh] overflow-hidden bg-[#FFFFFF]">
      {/* Full-Viewport Responsive Glass Jar Vessel (mobile, tablet, laptop, desktop) */}
      <div
        ref={jarRef}
        onClick={requestSensorsOnTap}
        className="glass-jar-vessel relative h-full w-full overflow-hidden"
      >
        {/* Subtle static frosted glass noise overlay */}
        <div
          aria-hidden="true"
          className="glass-jar-noise pointer-events-none absolute inset-0 z-10"
        />

        {/* Top-left UniBuilds. wordmark in self-hosted Satoshi */}
        <header className="pointer-events-none select-none absolute top-5 left-5 sm:top-7 sm:left-8 z-30">
          <span className="font-[family-name:var(--font-satoshi)] text-[18px] sm:text-[20px] font-bold tracking-[-0.025em] text-[#0B0C0E]">
            UniBuilds.
          </span>
        </header>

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
                width: 54,
                height: 54,
                transform: "translate3d(-200px, -200px, 0)",
              }}
            >
              {item.image ? (
                <span
                  className="ice-cube-logo-well flex h-[66%] w-[66%] items-center justify-center overflow-hidden rounded-[10px] p-1"
                  style={{ backgroundColor: item.bg || "#FFFFFF" }}
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    draggable={false}
                    className="h-full w-full object-contain"
                  />
                </span>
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
        <div className="pointer-events-none fixed inset-x-0 bottom-6 sm:bottom-8 z-30 flex justify-center px-5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleContinue();
            }}
            className="frosted-google-cta pointer-events-auto flex h-[54px] sm:h-[56px] w-full max-w-[340px] sm:max-w-[380px] items-center justify-center gap-3 px-6 text-[15px] sm:text-[16px] font-semibold tracking-[-0.01em] text-[#0B0C0E] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <GoogleMark />
            <span>Continue with Google</span>
          </button>
        </div>
      </div>
    </main>
  );
}
