"use client";

import { useEffect, useRef, useState } from "react";

export default function DemoVideo({ title, poster, src }: { title: string; poster: string; src: string }) {
  const player = useRef<HTMLVideoElement>(null);
  const preference = useRef<"auto" | "play" | "pause">("auto");
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = player.current;
    if (!video) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;

    function syncPlayback() {
      if (!video) return;
      if (!visible || document.hidden || preference.current === "pause"
          || (motion.matches && preference.current === "auto")) {
        video.pause();
      } else {
        void video.play().catch(() => {});
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.25;
      syncPlayback();
    }, { threshold: 0.25 });

    observer.observe(video);
    motion.addEventListener("change", syncPlayback);
    document.addEventListener("visibilitychange", syncPlayback);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", syncPlayback);
      document.removeEventListener("visibilitychange", syncPlayback);
      video.pause();
    };
  }, []);

  function togglePlayback() {
    const video = player.current;
    if (!video) return;
    if (video.paused) {
      preference.current = "play";
      void video.play().catch(() => {});
    } else {
      preference.current = "pause";
      video.pause();
    }
  }

  const label = `${playing ? "Pausar" : "Reproduzir"}: ${title}`;
  return (
    <button type="button" className="demo-player" aria-label={label} title={label} onClick={togglePlayback}>
      <video
        ref={player}
        className="demo-video"
        aria-hidden="true"
        poster={poster}
        muted
        loop
        playsInline
        preload="none"
        width={1600}
        height={900}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      >
        <source src={src} type="video/mp4" />
      </video>
    </button>
  );
}
