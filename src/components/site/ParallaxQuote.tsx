import { useEffect, useRef } from "react";

const cloudImg = "https://soft-zoom-63098134.figma.site/_assets/v11/0d6dfd3f90b930f21726f2ed56a3320d79b7a797.png";
const arcImg = "https://soft-zoom-63098134.figma.site/_assets/v11/8d520a7515d06cbfc403d0125e3d05b1a7ccd29c.png";


function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}
function clamp(min: number, max: number, v: number) {
  return Math.min(max, Math.max(min, v));
}

export function ParallaxQuote() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const arcRef = useRef<HTMLImageElement | null>(null);
  const leftRef = useRef<HTMLImageElement | null>(null);
  const rightRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    // Respect reduced-motion AND Save-Data / slow connections: pin layers, no rAF loop.
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const conn = (navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }).connection;
    const slow =
      conn?.saveData || (conn?.effectiveType && /^(slow-)?2g$/.test(conn.effectiveType));
    if (prefersReduced || slow) {
      if (arcRef.current) arcRef.current.style.transform = "translate3d(0, 0, 0)";
      if (leftRef.current) {
        leftRef.current.style.transform = "translate3d(0, 0, 0)";
        leftRef.current.style.opacity = "1";
      }
      if (rightRef.current) {
        rightRef.current.style.transform = "translate3d(0, 0, 0)";
        rightRef.current.style.opacity = "1";
      }
      return;
    }

    let raf = 0;
    const state = { arcY: 120, leftX: -200, rightX: 200, cloudY: 0, opacity: 0 };
    const target = { ...state };

    const tick = () => {
      const el = sectionRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const wh = window.innerHeight;
        const p = clamp(0, 1, (wh - rect.top) / (wh + rect.height));

        target.arcY = lerp(120, -160, p);
        target.cloudY = p * -50;

        const inView = p > 0.12 && p < 0.92;
        target.leftX = inView ? 0 : -200;
        target.rightX = inView ? 0 : 200;
        target.opacity = inView ? 1 : 0;
      }

      state.arcY = lerp(state.arcY, target.arcY, 0.06);
      state.cloudY = lerp(state.cloudY, target.cloudY, 0.06);
      state.leftX = lerp(state.leftX, target.leftX, 0.04);
      state.rightX = lerp(state.rightX, target.rightX, 0.04);
      state.opacity = lerp(state.opacity, target.opacity, 0.06);

      if (arcRef.current) arcRef.current.style.transform = `translate3d(0, ${state.arcY}px, 0)`;
      if (leftRef.current) {
        leftRef.current.style.transform = `translate3d(${state.leftX}px, ${state.cloudY}px, 0)`;
        leftRef.current.style.opacity = String(clamp(0, 1, 1 - Math.abs(state.leftX) / 200));
      }
      if (rightRef.current) {
        rightRef.current.style.transform = `translate3d(${state.rightX}px, ${state.cloudY}px, 0)`;
        rightRef.current.style.opacity = String(clamp(0, 1, 1 - Math.abs(state.rightX) / 200));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);


  return (
    <section
      ref={sectionRef}
      className="relative h-screen w-full overflow-hidden flex items-center justify-center"
      style={{
        background:
          "linear-gradient(180deg, #010A17 0%, #0A4267 30%, #20658E 60%, #6BADC4 100%)",
      }}
    >
      <img
        ref={arcRef}
        src={arcImg}
        alt=""
        className="absolute inset-x-0 top-0 w-full z-30 pointer-events-none will-change-transform"
        aria-hidden
      />
      <img
        ref={leftRef}
        src={cloudImg}
        alt=""
        className="hidden sm:block absolute left-0 bottom-[10%] w-[500px] md:w-[650px] z-10 pointer-events-none will-change-transform opacity-0"
        style={{ marginLeft: "-50%" }}
        aria-hidden
      />
      <img
        ref={rightRef}
        src={cloudImg}
        alt=""
        className="hidden sm:block absolute right-0 bottom-[15%] w-[500px] md:w-[650px] z-10 pointer-events-none will-change-transform opacity-0 scale-x-[-1]"
        style={{ marginRight: "-75%" }}
        aria-hidden
      />

      <div className="relative z-20 max-w-4xl mx-auto px-6 text-center">
        <p className="font-script text-white/80 text-xl mb-6">a founder's note</p>
        <blockquote className="font-display text-white text-xl sm:text-2xl md:text-4xl lg:text-[42px] leading-[1.45] md:leading-[1.5]">
          &ldquo;GATEWAY was built on a belief that discovery should be invisible.
          Agents shouldn&rsquo;t ask where to go — they should already be there.
          We index every x402 endpoint on Algorand the moment it exists, and
          route with a 2% honesty fee. No gatekeeping, no lock-in — just the
          fastest path between agent and service.&rdquo;
        </blockquote>
        <p className="mt-6 md:mt-8 text-white/80 text-sm md:text-base tracking-wide">
          Henry Sam Marfo — Founder
        </p>
      </div>
    </section>
  );
}
