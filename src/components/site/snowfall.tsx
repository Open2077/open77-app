"use client";

import { useEffect, useRef } from "react";

import { getPixelRatio } from "@/components/ui/device";

import styles from "./snowfall.module.css";

/**
 * Three depths of snow. Far flakes are small, slow and faint; near ones are
 * large, fast and out of focus, and there are few of them. `drift` is how much
 * of the wind a depth takes, `scroll` how far it slides against the page when
 * the visitor scrolls, which is what makes the layers read as space.
 */
const DEPTHS = [
  { share: 0.5, size: [0.7, 1.3], fall: [14, 26], alpha: [0.3, 0.55], sway: 5, drift: 0.35, scroll: 0.03, soft: false },
  { share: 0.37, size: [1.4, 2.6], fall: [30, 50], alpha: [0.5, 0.85], sway: 11, drift: 0.7, scroll: 0.08, soft: false },
  { share: 0.13, size: [3.2, 5.6], fall: [58, 88], alpha: [0.16, 0.34], sway: 18, drift: 1, scroll: 0.16, soft: true },
] as const;

/** Flakes on a 1440 × 900 screen; other screens scale by area. */
const DENSITY = { full: 140, light: 46 };
const LIMIT = { full: 190, light: 64 };
/** One middle-depth flake in this many is a shard: a small slash in the brand yellow. */
const SHARD_EVERY = 14;

type Flake = {
  depth: (typeof DEPTHS)[number];
  x: number;
  y: number;
  size: number;
  fall: number;
  alpha: number;
  phase: number;
  swing: number;
  shard: boolean;
};

const between = ([low, high]: readonly [number, number]) => low + Math.random() * (high - low);

/** A white dot fading to nothing: a firm core for flakes in focus, a wide falloff for the near ones. */
function dotSprite(soft: boolean): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 64;
  const context = sprite.getContext("2d");
  if (!context) return sprite;
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(soft ? 0.25 : 0.55, soft ? "rgba(255,255,255,0.55)" : "rgba(255,255,255,0.95)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return sprite;
}

/**
 * Falling snow over the page, drawn on one fixed canvas: it never takes a
 * click and screen readers do not see it. It stops while the tab is hidden and
 * does not run at all for visitors who ask for less motion.
 */
export function Snowfall({ level }: { level: "full" | "light" }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const crisp = dotSprite(false);
    const soft = dotSprite(true);
    const shardColor = getComputedStyle(document.documentElement).getPropertyValue("--yellow").trim() || "#fcee0a";

    let width = 0;
    let height = 0;
    let ratio = 1;
    let flakes: Flake[] = [];
    let count = 0;
    let frame = 0;
    let last = 0;
    let clock = Math.random() * 100;
    let scrollY = window.scrollY;

    const spawn = (depth: (typeof DEPTHS)[number], index: number): Flake => ({
      depth,
      x: Math.random() * width,
      y: Math.random() * height,
      size: between(depth.size),
      fall: between(depth.fall),
      alpha: between(depth.alpha),
      phase: Math.random() * Math.PI * 2,
      swing: 0.4 + Math.random() * 0.9,
      shard: depth === DEPTHS[1] && index % SHARD_EVERY === 0,
    });

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      ratio = getPixelRatio(2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      const wanted = Math.min(LIMIT[level], Math.max(18, Math.round((DENSITY[level] * width * height) / (1440 * 900))));
      if (count === wanted) return;
      count = wanted;
      flakes = DEPTHS.flatMap((depth) => Array.from({ length: Math.round(wanted * depth.share) }, (_, index) => spawn(depth, index)));
    };

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      // A tab coming back from the background must not fast-forward the storm.
      const delta = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      clock += delta;
      const scrolled = Math.max(-240, Math.min(240, window.scrollY - scrollY));
      scrollY = window.scrollY;
      // Two slow waves out of step: the wind leans, eases off and comes back.
      const wind = 16 * Math.sin(clock * 0.21) + 10 * Math.sin(clock * 0.057 + 1.7) - 6;

      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        const { depth } = flake;
        const margin = flake.size * 3 + 8;
        flake.x += (wind * depth.drift + Math.sin(flake.phase + clock * flake.swing) * depth.sway) * delta;
        flake.y += flake.fall * (flake.shard ? 1.6 : 1) * delta - scrolled * depth.scroll;
        if (flake.y > height + margin) {
          flake.y = -margin;
          flake.x = Math.random() * width;
        } else if (flake.y < -margin) {
          flake.y = height + margin;
          flake.x = Math.random() * width;
        }
        if (flake.x > width + margin) flake.x = -margin;
        else if (flake.x < -margin) flake.x = width + margin;

        context.globalAlpha = flake.alpha;
        if (flake.shard) {
          // The brand slant (--skew is -12deg): a short stroke leaning the same way as the `//`.
          const tall = flake.size * 4.2;
          const lean = tall * 0.213;
          const thick = Math.max(1, flake.size * 0.75);
          context.fillStyle = shardColor;
          context.beginPath();
          context.moveTo(flake.x + lean, flake.y);
          context.lineTo(flake.x + lean + thick, flake.y);
          context.lineTo(flake.x + thick, flake.y + tall);
          context.lineTo(flake.x, flake.y + tall);
          context.closePath();
          context.fill();
        } else {
          const box = flake.size * (depth.soft ? 3.2 : 2.4);
          context.drawImage(depth.soft ? soft : crisp, flake.x - box / 2, flake.y - box / 2, box, box);
        }
      }
      context.globalAlpha = 1;
    };

    const start = () => {
      cancelAnimationFrame(frame);
      if (document.hidden || reduced.matches) return;
      last = performance.now();
      scrollY = window.scrollY;
      frame = requestAnimationFrame(draw);
    };

    resize();
    start();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", start);
    reduced.addEventListener("change", start);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", start);
      reduced.removeEventListener("change", start);
    };
  }, [level]);

  return <canvas ref={ref} className={styles.snow} aria-hidden="true" data-snowfall />;
}
