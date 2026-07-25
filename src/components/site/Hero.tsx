import { useEffect, useRef, useState } from "react";

const VIDEO_SRC =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260613_180732_a54afbf6-b30d-470e-861f-669871f09f67.mp4";

export function Hero() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    // Respect reduced motion + Save-Data + slow effective connection —
    // leave the gradient poster in place instead of pulling ~MBs of video.
    const prefersReduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const conn = (navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }).connection;
    const slow =
      conn?.saveData || (conn?.effectiveType && /^(slow-)?2g$/.test(conn.effectiveType));
    if (prefersReduced || slow) return;

    const onCanPlay = () => {
      setLoaded(true);
      el.play().catch(() => {
        /* autoplay blocked — poster stays visible */
      });
    };
    const onError = () => setFailed(true);
    el.addEventListener("canplay", onCanPlay, { once: true });
    el.addEventListener("error", onError, { once: true });

    // Defer network work until the hero is actually visible (mobile-friendly).
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      el.preload = "auto";
      el.load();
    };

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            start();
            io.disconnect();
          }
        },
        { rootMargin: "200px" },
      );
      io.observe(el);
      return () => {
        io.disconnect();
        el.removeEventListener("canplay", onCanPlay);
        el.removeEventListener("error", onError);
      };
    }

    start();
    return () => {
      el.removeEventListener("canplay", onCanPlay);
      el.removeEventListener("error", onError);
    };
  }, []);

  return (
    <section className="relative h-dvh w-full overflow-hidden bg-[#0a0608]">
      {/* Gradient poster shown until the video is ready (avoids flashing black) */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_#1a1524_0%,_#0a0608_60%,_#000_100%)]"
      />
      {!failed && (
        <video
          ref={videoRef}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden="true"
          tabIndex={-1}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
            loaded ? "opacity-100" : "opacity-0"
          }`}
        >
          <source src={VIDEO_SRC} type="video/mp4" />
        </video>
      )}
      <div className="absolute inset-0 bg-black/20" />


      {/* Center content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center px-6 -mt-[60px] md:-mt-[120px] text-center">
        <h1 className="font-display text-white text-[36px] md:text-7xl lg:text-[110px] leading-[0.9] tracking-tight max-w-5xl text-glow">
          Every agent<br />finds you first.
        </h1>
        <p className="text-white/70 text-sm md:text-base mt-5 md:mt-7 max-w-xl leading-relaxed">
          The automatic discovery and routing layer for x402 on Algorand.
        </p>
        <a
          href="/registry"
          className="mt-6 md:mt-9 bg-white text-black px-8 py-3.5 rounded-full font-medium text-sm tracking-wide hover:bg-white/90 transition-all duration-300 button-glow"
        >
          Explore the registry
        </a>
      </div>
    </section>
  );
}
