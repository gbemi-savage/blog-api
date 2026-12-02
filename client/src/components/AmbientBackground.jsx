import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

const stars = Array.from({ length: 28 }, (_, index) => ({
  id: index,
  x: (index * 47 + 13) % 100,
  y: (index * 67 + 19) % 100,
  delay: -((index * 1.73) % 19),
  duration: 12 + ((index * 2.37) % 18),
  size: index % 7 === 0 ? 3 : 1 + (index % 2),
}));

export default function AmbientBackground() {
  const { pathname } = useLocation();
  const sceneRef = useRef(null);

  const variant = pathname === "/"
    ? "home"
    : pathname === "/login" || pathname === "/register"
      ? "auth"
      : pathname.startsWith("/posts/")
        ? "article"
        : pathname.startsWith("/dashboard") || pathname.startsWith("/editor")
          ? "workspace"
          : "default";

  useEffect(() => {
    const scene = sceneRef.current;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (!scene || reduceMotion.matches) return undefined;

    let frame = 0;
    let pointerX = 0;
    let pointerY = 0;

    function updatePointer(event) {
      if (event.pointerType !== "mouse") return;

      pointerX = event.clientX;
      pointerY = event.clientY;

      if (frame) return;

      frame = window.requestAnimationFrame(() => {
        scene.style.setProperty("--pointer-x", `${pointerX}px`);
        scene.style.setProperty("--pointer-y", `${pointerY}px`);
        frame = 0;
      });
    }

    window.addEventListener("pointermove", updatePointer, { passive: true });

    return () => {
      window.removeEventListener("pointermove", updatePointer);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      ref={sceneRef}
      className={`ambient-scene ambient-scene--${variant}`}
      aria-hidden="true"
    >
      <div className="ambient-atmosphere" />
      <div className="ambient-wash" />
      <div className="ambient-grid" />
      <div className="ambient-haze ambient-haze--violet" />
      <div className="ambient-haze ambient-haze--cyan" />
      <div className="ambient-haze ambient-haze--blue" />
      <div className="ambient-beam ambient-beam--one" />
      <div className="ambient-beam ambient-beam--two" />

      <div className="ambient-observatory">
        <div className="ambient-core" />
        <div className="ambient-orbit ambient-orbit--outer">
          <span className="ambient-orbit__node" />
        </div>
        <div className="ambient-orbit ambient-orbit--tilted">
          <span className="ambient-orbit__node ambient-orbit__node--cyan" />
        </div>
        <div className="ambient-orbit ambient-orbit--vertical">
          <span className="ambient-orbit__node ambient-orbit__node--violet" />
        </div>
        <div className="ambient-ring ambient-ring--inner" />
        <div className="ambient-ring ambient-ring--outer" />
        <svg
          className="ambient-architecture"
          viewBox="0 0 900 700"
          fill="none"
          aria-hidden="true"
        >
          <path d="M92 350 450 78l358 272-358 272L92 350Z" />
          <path d="m190 350 260-198 260 198-260 198-260-198Z" />
          <path d="M450 78v544M92 350h716M190 350l260-272 260 272-260 272-260-272Z" />
          <circle cx="450" cy="350" r="220" />
          <circle cx="450" cy="350" r="158" />
          <path d="m285 220 330 260m0-260L285 480" />
        </svg>
        <span className="ambient-intersection ambient-intersection--one" />
        <span className="ambient-intersection ambient-intersection--two" />
        <span className="ambient-intersection ambient-intersection--three" />
      </div>

      <div className="ambient-stars">
        {stars.map((star) => (
          <span
            key={star.id}
            style={{
              "--star-x": `${star.x}%`,
              "--star-y": `${star.y}%`,
              "--star-delay": `${star.delay}s`,
              "--star-duration": `${star.duration}s`,
              "--star-size": `${star.size}px`,
            }}
          />
        ))}
      </div>
      <div className="ambient-scanline" />
      <div className="ambient-grain" />
      <div className="ambient-vignette" />
    </div>
  );
}
