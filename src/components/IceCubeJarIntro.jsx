"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { CUBE_LOGOS } from "@/data/cubeLogos";
import UniBuildsLogo from "@/components/ui/UniBuildsLogo";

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
 * Compute responsive cube dimensions and jar boundaries across mobile phones
 * (portrait & landscape), tablets, laptops, and ultrawide desktops.
 */
function getLayoutMetrics(viewportWidth, viewportHeight) {
  let widthBasedSize = 54;
  let sidePad = 12;
  let floorPad = 14;

  if (viewportWidth >= 1440) {
    widthBasedSize = 82;
    sidePad = 32;
    floorPad = 20;
  } else if (viewportWidth >= 1024) {
    widthBasedSize = 74;
    sidePad = 24;
    floorPad = 18;
  } else if (viewportWidth >= 640) {
    widthBasedSize = 64;
    sidePad = 18;
    floorPad = 16;
  }

  // Cap cube size by viewport height so landscape phones stay roomy
  const heightCap = Math.max(44, Math.floor(viewportHeight * 0.115));
  const size = Math.min(widthBasedSize, heightCap);

  const rotMargin = Math.ceil(size * 0.14);
  const minX = sidePad + rotMargin;
  const minY = sidePad + rotMargin;
  const maxX = Math.max(minX, viewportWidth - sidePad - rotMargin - size);
  const floorY = Math.max(minY, viewportHeight - floorPad - rotMargin - size);

  return { size, minX, maxX, minY, floorY };
}

function normalizeAngleDeg(deg) {
  return ((((deg + 180) % 360) + 360) % 360) - 180;
}

export default function IceCubeJarIntro({
  logos = CUBE_LOGOS,
  onContinueWithGoogle,
}) {
  const router = useRouter();
  const jarRef = useRef(null);
  const cubeElsRef = useRef([]);
  const bodiesRef = useRef([]);
  const rafRef = useRef(null);
  const wakeRef = useRef(null);
  const gravityRef = useRef({ x: 0, y: 0.84 });
  const enableSensorsRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [cubesSettled, setCubesSettled] = useState(false);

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

  const nudgeCube = useCallback((e, index) => {
    e.stopPropagation();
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

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let prefersReducedMotion = motionQuery.matches;
    setReducedMotion(prefersReducedMotion);
    let settledEmitted = false;
    const markSettled = () => {
      if (settledEmitted) return;
      settledEmitted = true;
      setCubesSettled(true);
    };
    if (prefersReducedMotion) {
      markSettled();
    }
    const settleFallbackTimer = window.setTimeout(markSettled, 2200);

    let metrics = getLayoutMetrics(jar.clientWidth, jar.clientHeight);
    jar.style.setProperty("--cube-size", `${metrics.size}px`);

    const clampBody = (b) => {
      if (b.x < metrics.minX) b.x = metrics.minX;
      if (b.x > metrics.maxX) b.x = metrics.maxX;
      if (b.enteredJar && b.y < metrics.minY) b.y = metrics.minY;
      if (b.y > metrics.floorY) b.y = metrics.floorY;
    };

    const initBodies = (restingOnly) => {
      metrics = getLayoutMetrics(jar.clientWidth, jar.clientHeight);
      jar.style.setProperty("--cube-size", `${metrics.size}px`);
      const { size, minX, maxX, floorY } = metrics;
      const usableW = Math.max(size, maxX - minX);

      const dropSpan = Math.min(usableW, size * 7.5);
      const dropLeft = minX + (usableW - dropSpan) * 0.5;
      const maxCols = Math.max(4, Math.floor(dropSpan / (size + 4)));
      const cols = Math.min(logos.length, maxCols);
      const colStep = cols > 1 ? dropSpan / (cols - 1) : 0;

      return logos.map((_, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const rowOffset =
          row % 2 === 1 ? Math.min(size * 0.4, colStep * 0.35) : 0;
        const jitterX = (Math.random() - 0.5) * Math.min(18, size * 0.28);
        const baseX = Math.min(
          maxX,
          Math.max(minX, dropLeft + col * colStep + rowOffset + jitterX)
        );

        if (restingOnly) {
          const restY = Math.max(metrics.minY, floorY - row * (size - 1));
          return {
            x: baseX,
            y: restY,
            prevX: baseX,
            prevY: restY,
            prevAngle: 0,
            vx: 0,
            vy: 0,
            angle: (Math.random() - 0.5) * 14,
            vAngle: 0,
            enteredJar: true,
          };
        }

        const spawnY = -size - 14 - row * (size * 1.15) - Math.random() * 24;
        return {
          x: baseX,
          y: spawnY,
          prevX: baseX,
          prevY: spawnY,
          prevAngle: 0,
          vx: (Math.random() - 0.5) * 2.2,
          vy: 1.6 + Math.random() * 2.2,
          angle: (Math.random() - 0.5) * 28,
          vAngle: (Math.random() - 0.5) * 2.2,
          enteredJar: false,
        };
      });
    };

    const paintBodies = (bodies) => {
      for (let i = 0; i < bodies.length; i++) {
        const el = cubeElsRef.current[i];
        if (!el) continue;
        const b = bodies[i];
        clampBody(b);
        el.style.transform = `translate3d(${b.x.toFixed(2)}px, ${b.y.toFixed(2)}px, 0) rotate(${b.angle.toFixed(2)}deg)`;
      }
    };

    bodiesRef.current = initBodies(prefersReducedMotion);
    paintBodies(bodiesRef.current);

    let lastTime = performance.now();
    let settleFrames = 0;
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

      // 1. Snapshot positions & integrate gravity, drag, and boundary collisions
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        b.prevX = b.x;
        b.prevY = b.y;
        b.prevAngle = b.angle;

        b.vx += gx * dt;
        b.vy += gy * dt;
        b.vx *= Math.pow(0.965, dt);
        b.vAngle *= Math.pow(0.9, dt);

        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.angle += b.vAngle * dt;

        if (!b.enteredJar && b.y >= minY) {
          b.enteredJar = true;
        }

        // Clamp floor & ceiling BEFORE walls so floor cubes don't receive fake wall spin
        if (b.y > floorY) {
          b.y = floorY;
          if (Math.abs(b.vy) > 1.3) {
            b.vy = -b.vy * 0.22;
          } else {
            b.vy = 0;
          }
          b.vx *= 0.76;
          if (Math.abs(b.vx) < 0.06) b.vx = 0;
          const normAngle = normalizeAngleDeg(b.angle);
          b.vAngle = b.vAngle * 0.7 - normAngle * 0.018 + b.vx * 0.06;
          if (Math.abs(b.vAngle) < 0.04) b.vAngle = 0;
        } else if (b.enteredJar && b.y < minY) {
          b.y = minY;
          if (b.vy < -1.3) {
            b.vy = -b.vy * 0.22;
          } else {
            b.vy = 0;
          }
          b.vx *= 0.8;
        }

        // Left & right walls with bounce deadzone
        if (b.x < minX) {
          b.x = minX;
          if (Math.abs(b.vx) > 0.85) {
            b.vx = Math.abs(b.vx) * 0.32;
            b.vAngle += b.vy * 0.1;
          } else {
            b.vx = 0;
          }
        } else if (b.x > maxX) {
          b.x = maxX;
          if (Math.abs(b.vx) > 0.85) {
            b.vx = -Math.abs(b.vx) * 0.32;
            b.vAngle -= b.vy * 0.1;
          } else {
            b.vx = 0;
          }
        }
      }

      // 2. Solid 6-pass box-to-box stacking solver (symmetric boundary checks + impact-only torque)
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
                  // a is above b
                  const bAtFloor = b.y >= floorY - 0.5;
                  const aAtCeiling = a.enteredJar && a.y <= minY + 0.5;
                  if (bAtFloor) {
                    a.y -= overlapY;
                  } else if (aAtCeiling) {
                    b.y += overlapY;
                  } else {
                    a.y -= overlapY * 0.85;
                    b.y += overlapY * 0.15;
                  }

                  if (pass === 0) {
                    const relVy = a.vy - b.vy;
                    if (relVy > 1.4) {
                      a.vAngle += (dx / size) * Math.min(2.2, relVy * 0.22);
                      a.vy = -a.vy * 0.14;
                    } else if (a.vy > 0) {
                      a.vy = 0;
                      const normAngle = normalizeAngleDeg(a.angle);
                      a.vAngle = a.vAngle * 0.72 - normAngle * 0.012;
                    }
                    a.vx *= 0.84;
                  }
                } else {
                  // b is above a
                  const aAtFloor = a.y >= floorY - 0.5;
                  const bAtCeiling = b.enteredJar && b.y <= minY + 0.5;
                  if (aAtFloor) {
                    b.y -= overlapY;
                  } else if (bAtCeiling) {
                    a.y += overlapY;
                  } else {
                    b.y -= overlapY * 0.85;
                    a.y += overlapY * 0.15;
                  }

                  if (pass === 0) {
                    const relVy = b.vy - a.vy;
                    if (relVy > 1.4) {
                      b.vAngle -= (dx / size) * Math.min(2.2, relVy * 0.22);
                      b.vy = -b.vy * 0.14;
                    } else if (b.vy > 0) {
                      b.vy = 0;
                      const normAngle = normalizeAngleDeg(b.angle);
                      b.vAngle = b.vAngle * 0.72 - normAngle * 0.012;
                    }
                    b.vx *= 0.84;
                  }
                }
              } else {
                // Horizontal separation with symmetric left/right wall awareness
                const sign = dx >= 0 ? 1 : -1; // +1 means a is left of b
                const leftBody = sign > 0 ? a : b;
                const rightBody = sign > 0 ? b : a;
                const leftPinned = leftBody.x <= minX + 0.5;
                const rightPinned = rightBody.x >= maxX - 0.5;

                if (leftPinned && !rightPinned) {
                  rightBody.x += overlapX;
                } else if (rightPinned && !leftPinned) {
                  leftBody.x -= overlapX;
                } else {
                  const push = overlapX * 0.5;
                  leftBody.x -= push;
                  rightBody.x += push;
                }

                if (pass === 0) {
                  const relVx = Math.abs(a.vx - b.vx);
                  const avgVx = (a.vx + b.vx) * 0.45;
                  if (relVx > 0.8) {
                    a.vx = avgVx - sign * 0.2;
                    b.vx = avgVx + sign * 0.2;
                  } else {
                    a.vx = avgVx;
                    b.vx = avgVx;
                  }
                }
              }
              clampBody(a);
              clampBody(b);
            }
          }
          clampBody(a);
        }
      }

      // 3. Paint transforms & measure real post-solver displacement for reliable auto-sleep
      paintBodies(bodies);

      let totalMotion = 0;
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        const moved = Math.hypot(b.x - b.prevX, b.y - b.prevY);
        const spun = Math.abs(b.angle - b.prevAngle) * 0.15;
        totalMotion += moved + spun;
      }

      const avgMotion = bodies.length > 0 ? totalMotion / bodies.length : 0;
      if (!settledEmitted) {
        const allEntered = bodies.every((b) => b.y >= 0);
        if (allEntered && avgMotion < 0.35) {
          settleFrames += 1;
          if (settleFrames >= 10) {
            markSettled();
          }
        } else {
          settleFrames = 0;
        }
      }

      if (avgMotion < 0.075) {
        calmFrames += 1;
      } else {
        calmFrames = 0;
      }

      if (calmFrames >= 40) {
        running = false;
        rafRef.current = null;
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };

    const stopLoop = () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      running = false;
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

    // Dynamic OS prefers-reduced-motion listener
    const handleReducedMotionChange = (e) => {
      prefersReducedMotion = e.matches;
      setReducedMotion(prefersReducedMotion);
      if (prefersReducedMotion) {
        stopLoop();
      }
    };
    motionQuery.addEventListener("change", handleReducedMotionChange);

    // Device tilt (gyroscope) & physical shake (accelerometer) support
    let sensorsAttached = false;
    let permissionRequested = false;
    let lastAcc = null;
    let lastMotionTime = 0;
    let lastShakeAt = 0;

    const handleOrientation = (e) => {
      if (prefersReducedMotion) return;
      if (e.gamma == null && e.beta == null) return;

      const rawGamma = e.gamma ?? 0;
      const rawBeta = e.beta ?? 75;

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

      const effectiveTiltX = Math.abs(tiltX) < 2.5 ? 0 : tiltX;
      const radX =
        (Math.max(-70, Math.min(70, effectiveTiltX)) * Math.PI) / 180;
      const nextGx = Math.sin(radX) * 0.86;

      // Continuous smooth vertical gravity ramp across [-45deg, +90deg] (zero jump at 0deg on flat desk)
      const clampedY = Math.max(-45, Math.min(90, tiltY));
      let nextGy;
      if (clampedY >= 20) {
        nextGy = Math.sin((clampedY * Math.PI) / 180) * 0.84;
      } else if (clampedY >= -18) {
        // Linear smooth bridge from +0.287 at +20deg through +0.16 at 0deg down to 0 at -18deg
        const t = (clampedY + 18) / 38;
        nextGy = t * (Math.sin((20 * Math.PI) / 180) * 0.84);
      } else {
        // Smooth negative ramp from 0 at -18deg to -0.52 at -45deg
        nextGy = ((clampedY + 18) / 27) * 0.52;
      }

      // Only wake the physics loop when device orientation actually changes beyond deadband
      const prev = gravityRef.current;
      const delta = Math.abs(nextGx - prev.x) + Math.abs(nextGy - prev.y);
      if (delta > 0.032) {
        gravityRef.current = { x: nextGx, y: nextGy };
        startLoop();
      }
    };

    const handleMotion = (e) => {
      if (prefersReducedMotion) return;
      const acc = e.accelerationIncludingGravity || e.acceleration;
      if (!acc || acc.x == null || acc.y == null || acc.z == null) return;

      const now = performance.now();
      if (!lastAcc) {
        lastAcc = { x: acc.x, y: acc.y, z: acc.z };
        lastMotionTime = now;
        return;
      }

      const dtMs = Math.max(8, Math.min(100, now - lastMotionTime));
      lastMotionTime = now;

      // Normalize jerk to a 16.67ms reference interval so 50Hz and 100Hz sensors feel identical
      const rateScale = 16.6667 / dtMs;
      const dx = (acc.x - lastAcc.x) * rateScale;
      const dy = (acc.y - lastAcc.y) * rateScale;
      const dz = (acc.z - lastAcc.z) * rateScale;
      lastAcc = { x: acc.x, y: acc.y, z: acc.z };

      const jerk = Math.hypot(dx, dy, dz);
      if (jerk > 12 && now - lastShakeAt > 200) {
        lastShakeAt = now;
        const strength = Math.min(2.2, jerk / 12);
        const bodies = bodiesRef.current;
        for (let i = 0; i < bodies.length; i++) {
          const b = bodies[i];
          b.vx += (-dx * 0.4 + (Math.random() - 0.5) * 5) * strength;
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

    const hasIosOrientationPerm =
      typeof DeviceOrientationEvent !== "undefined" &&
      typeof DeviceOrientationEvent.requestPermission === "function";
    const hasIosMotionPerm =
      typeof DeviceMotionEvent !== "undefined" &&
      typeof DeviceMotionEvent.requestPermission === "function";
    const needsIosPermission = hasIosOrientationPerm || hasIosMotionPerm;

    if (!needsIosPermission) {
      attachSensorListeners();
    }

    // Request both iOS permissions concurrently in the same user-gesture tick
    enableSensorsRef.current = async () => {
      if (sensorsAttached || permissionRequested || prefersReducedMotion) {
        return;
      }
      permissionRequested = true;
      try {
        const requests = [];
        if (hasIosOrientationPerm) {
          requests.push(DeviceOrientationEvent.requestPermission());
        }
        if (hasIosMotionPerm) {
          requests.push(DeviceMotionEvent.requestPermission());
        }
        const results = await Promise.allSettled(requests);
        const anyGranted = results.some(
          (r) => r.status === "fulfilled" && r.value === "granted"
        );
        if (anyGranted) {
          attachSensorListeners();
        }
      } catch {
        // Ignore if unsupported over plain HTTP
      }
    };

    // ResizeObserver shifts vertical floor delta and updates CSS --cube-size once per resize
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextW = entry.contentRect.width;
      const nextH = entry.contentRect.height;
      if (nextW <= 0 || nextH <= 0) return;

      const prevMetrics = metrics;
      metrics = getLayoutMetrics(nextW, nextH);
      if (metrics.size !== prevMetrics.size) {
        jar.style.setProperty("--cube-size", `${metrics.size}px`);
      }

      const prevSpan = Math.max(1, prevMetrics.maxX - prevMetrics.minX);
      const nextSpan = Math.max(1, metrics.maxX - metrics.minX);
      const deltaFloorY = metrics.floorY - prevMetrics.floorY;

      for (let i = 0; i < bodiesRef.current.length; i++) {
        const b = bodiesRef.current[i];
        const ratioX = (b.x - prevMetrics.minX) / prevSpan;
        b.x = metrics.minX + Math.min(1, Math.max(0, ratioX)) * nextSpan;
        if (b.enteredJar) {
          b.y += deltaFloorY;
        }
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
      window.clearTimeout(settleFallbackTimer);
      observer.disconnect();
      motionQuery.removeEventListener("change", handleReducedMotionChange);
      if (sensorsAttached) {
        window.removeEventListener("deviceorientation", handleOrientation);
        window.removeEventListener("devicemotion", handleMotion);
      }
      enableSensorsRef.current = null;
      stopLoop();
    };
  }, [logos]);

  return (
    <main className="fixed inset-0 h-[100dvh] w-full overflow-hidden bg-[#FFFFFF]">
      {/* Full-Viewport Responsive Glass Jar Vessel */}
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

        {/* Top-left UniBuilds wordmark promoted to h1 — writes on once cubes finish dropping */}
        <header className="pointer-events-none select-none absolute top-5 left-5 sm:top-7 sm:left-8 z-30">
          <h1 className="text-[#0B0C0E]">
            <span className="sr-only">UniBuilds</span>
            <UniBuildsLogo
              className="block h-7 sm:h-8 w-auto"
              animate={!reducedMotion}
              play={cubesSettled}
              ariaHidden
            />
          </h1>
        </header>

        {/* Screen-reader summary of featured campus builds (so physics tiles don't trap Tab order) */}
        <p className="sr-only">
          Featured student-built campus products:{" "}
          {logos.map((item) => item.name).join(", ")}.
        </p>

        {/* Falling & Settling Solid Ice Cubes (pointer/touch interactive, excluded from Tab trap) */}
        <div
          role="region"
          aria-label="Campus product logos"
          className="absolute inset-0 z-20"
        >
          {logos.map((item, idx) => (
            <button
              key={item.id}
              ref={(el) => {
                cubeElsRef.current[idx] = el;
              }}
              type="button"
              tabIndex={-1}
              onClick={
                reducedMotion ? undefined : (e) => nudgeCube(e, idx)
              }
              title={`${item.name} (${item.campus})`}
              aria-label={
                reducedMotion
                  ? `${item.name} (${item.campus})`
                  : `${item.name} — tap to nudge`
              }
              className={`ice-cube-glass will-change-transform absolute top-0 left-0 flex items-center justify-center focus:outline-none ${
                reducedMotion ? "cursor-default" : "cursor-pointer"
              }`}
              style={{
                transform: "translate3d(-200px, -200px, 0)",
              }}
            >
              {item.image ? (
                <span
                  className="ice-cube-logo-well flex h-[66%] w-[66%] items-center justify-center overflow-hidden rounded-[26%] p-1"
                  style={{ backgroundColor: item.bg || "#FFFFFF" }}
                >
                  <img
                    src={item.image}
                    alt=""
                    decoding="async"
                    draggable={false}
                    className="h-full w-full object-contain"
                  />
                </span>
              ) : (
                <span
                  className="ice-cube-logo-well flex h-[62%] w-[62%] items-center justify-center rounded-[26%]"
                  style={{ backgroundColor: item.bg }}
                >
                  <FallbackSymbol symbol={item.symbol} color={item.fg} />
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Frosted White Overlay CTA (Continue with Google) — first and clean keyboard Tab stop */}
        <div
          className="pointer-events-none fixed inset-x-0 bottom-6 sm:bottom-8 z-30 flex justify-center px-5"
          style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleContinue();
            }}
            className="frosted-google-cta pointer-events-auto flex h-[54px] sm:h-[56px] w-full max-w-[340px] sm:max-w-[380px] items-center justify-center gap-3 px-6 text-[15px] sm:text-[16px] font-semibold tracking-[-0.01em] text-[#0B0C0E] cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            <GoogleMark />
            <span>Continue with Google</span>
          </button>
        </div>
      </div>
    </main>
  );
}
