"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  WebGLRenderer,
} from "three";
import { makeShapes } from "@/lib/cloud/shapes";
import { placeCloud, progressTarget, sectionTarget, type Rect } from "@/lib/cloud/placement";

const FOV = 45;
const CAMERA_Z = 9;
/** Half the visible world height at the cloud's depth. */
const HALF_H = Math.tan((FOV * Math.PI) / 360) * CAMERA_Z;
const SMALL_BELOW = 900;
const POINTS_SMALL = 900;
const POINTS_LARGE = 1900;
const MAX_PIXEL_RATIO = 1.5;
/** How far the shown shape moves toward the target each frame. */
const BLEND = 0.07;
/** Each point starts its move up to this much later than the first, so a reshape ripples. */
const MAX_LAG = 0.35;
const DOT_SIZE_SMALL = 0.075;
const DOT_SIZE_LARGE = 0.06;
/** A point-cloud shape count: sphere, layers, spiral, clusters, cup, ring. */
const SHAPE_COUNT = 6;

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => x * x * (3 - 2 * x);
const toRect = (el: Element): Rect => {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
};

/** The per-point lag, from its own generator (the shapes keep theirs). */
function makeLag(n: number, seed = 11): Float32Array {
  let s = seed;
  const lag = new Float32Array(n);
  for (let i = 0; i < n; i++) lag[i] = ((s = (s * 16807) % 2147483647) / 2147483647) * MAX_LAG;
  return lag;
}

/** A soft round dot, white so the material's colour tints it. */
function makeDotTexture(): CanvasTexture {
  const dot = document.createElement("canvas");
  dot.width = dot.height = 64;
  const g = dot.getContext("2d");
  if (g) {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.4, "rgba(255,255,255,.55)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
  }
  return new CanvasTexture(dot);
}

type Targets = { anchor: Element | null; dock: Element | null; shapes: Element[] };

function queryTargets(): Targets {
  const shapes = Array.from(document.querySelectorAll("[data-cloud-shape]")).sort(
    (a, b) => Number(a.getAttribute("data-cloud-shape")) - Number(b.getAttribute("data-cloud-shape")),
  );
  return {
    anchor: document.querySelector("[data-cloud-anchor]"),
    dock: document.querySelector("[data-cloud-dock]"),
    shapes,
  };
}

/**
 * One cloud of brass points behind the page that reshapes for each home
 * section (or with scroll progress on a story page). It starts as a halo
 * around `[data-cloud-anchor]`, then shrinks into the free space under
 * `[data-cloud-dock]`, or fades out when there is no room, so it never sits
 * on top of content. `data-state` on the canvas says which (halo, docked,
 * hidden). Loaded only by Backdrop.
 */
export default function CloudCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requery = useRef<() => void>(() => {});
  const pathname = usePathname();

  useEffect(() => {
    requery.current();
  }, [pathname]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      canvas.style.display = "none";
      return;
    }

    const small0 = window.innerWidth < SMALL_BELOW;
    const n = small0 ? POINTS_SMALL : POINTS_LARGE;
    const shapes = makeShapes(n);
    const lag = makeLag(n);
    const pos = new Float32Array(shapes[0]);

    const scene = new Scene();
    const camera = new PerspectiveCamera(FOV, 1, 0.1, 100);
    camera.position.z = CAMERA_Z;
    const geometry = new BufferGeometry();
    const position = new BufferAttribute(pos, 3);
    geometry.setAttribute("position", position);
    const texture = makeDotTexture();
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--color-accent").trim();
    const material = new PointsMaterial({
      color: accent || "white",
      size: small0 ? DOT_SIZE_SMALL : DOT_SIZE_LARGE,
      map: texture,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    const dotSize = material.size;
    const cloud = new Points(geometry, material);
    scene.add(cloud);

    let targets = queryTargets();
    requery.current = () => {
      targets = queryTargets();
      wake();
    };

    let W = 0, H = 0;
    const size = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
    };
    const onResize = () => {
      size();
      targets = queryTargets();
    };
    size();
    window.addEventListener("resize", onResize);

    const target = (): number => {
      const live = targets.shapes.filter((el) => el.isConnected);
      if (live.length > 0) return sectionTarget(live.map((el) => el.getBoundingClientRect().top), H * 0.45);
      return progressTarget(window.scrollY, document.documentElement.scrollHeight - H, SHAPE_COUNT);
    };

    let cur = 0, shown = -1, state = "", raf = 0, blankRendered = false, sleeping = false;
    const t0 = performance.now();

    // A faded-out, settled cloud stops its frame loop, so it reads no layout
    // until something that can bring it back happens: a scroll, a resize, a
    // page change or the tab coming back.
    const wake = () => {
      if (!sleeping || document.hidden) return;
      sleeping = false;
      raf = requestAnimationFrame(frame);
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (targets.anchor && !targets.anchor.isConnected) targets = queryTargets();

      const goal = target();
      cur += (goal - cur) * BLEND;
      if (Math.abs(cur - shown) > 0.0005) {
        shown = cur;
        const i = Math.min(Math.floor(cur), shapes.length - 2), m = cur - i, A = shapes[i], B = shapes[i + 1];
        for (let j = 0; j < n; j++) {
          const e = ease(clamp01(m * 1.35 - lag[j])), k = j * 3;
          pos[k] = A[k] + (B[k] - A[k]) * e;
          pos[k + 1] = A[k + 1] + (B[k + 1] - A[k + 1]) * e;
          pos[k + 2] = A[k + 2] + (B[k + 2] - A[k + 2]) * e;
        }
        position.needsUpdate = true;
      }

      const dockRect = targets.dock ? toRect(targets.dock) : null;
      // A menu that is not shown (phones) counts as no menu: the cloud fades where it is.
      const dock = dockRect && dockRect.width > 0 ? dockRect : null;
      let next: string;
      if (targets.anchor) {
        const p = placeCloud({
          h: clamp01(cur),
          anchor: toRect(targets.anchor),
          dock,
          viewport: { w: W, h: H },
          small: W < SMALL_BELOW,
          halfH: HALF_H,
        });
        cloud.position.set(p.x, p.y, 0);
        cloud.scale.setScalar(p.scale);
        material.opacity = p.opacity;
        material.size = dotSize * p.sizeFactor;
        next = p.state;
      } else {
        // Nothing to circle (a page without a portrait or poster): stay out of the way.
        material.opacity = 0;
        next = "hidden";
      }
      if (next !== state) {
        state = next;
        canvas.setAttribute("data-state", state);
      }

      const time = (now - t0) / 1000;
      cloud.rotation.y = time * 0.12 + cur * 1.3;
      cloud.rotation.x = 0.22 + Math.sin(time * 0.3) * 0.05;

      // Once faded out, one blank frame is enough until it shows again. When
      // the shape has also settled, nothing changes until the page moves.
      if (material.opacity <= 0.001) {
        if (blankRendered) {
          if (Math.abs(goal - cur) < 0.001) {
            cancelAnimationFrame(raf);
            sleeping = true;
          }
          return;
        }
        blankRendered = true;
      } else blankRendered = false;
      renderer.render(scene, camera);
    };

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      sleeping = false;
      if (!document.hidden) raf = requestAnimationFrame(frame);
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    if (!document.hidden) raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
      requery.current = () => {};
      scene.remove(cloud);
      geometry.dispose();
      material.dispose();
      texture.dispose();
      renderer.dispose();
    };
  }, []);

  return <canvas ref={canvasRef} className="backdrop" aria-hidden="true" />;
}
