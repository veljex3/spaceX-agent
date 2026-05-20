import { useEffect, useRef, type RefObject } from "react";

type GalaxyInstance = {
  stop: (hideCanvas?: boolean) => void;
  resizeCanvas: (stopAnimation?: boolean) => void;
  updatePhysics: (params: { accelerateY?: number }) => void;
  stats?: { dom: HTMLElement };
};

type StarsBackgroundProps = {
  scrollRef?: RefObject<HTMLElement | null>;
};

export function StarsBackground({ scrollRef }: StarsBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const galaxyRef = useRef<GalaxyInstance | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;

    void (async () => {
      const { Galaxy } = await import("stars.js/src/components/galaxy/galaxy/galaxy.class.js");
      if (cancelled) return;

      const galaxy = new Galaxy(canvas) as GalaxyInstance;
      galaxy.stats?.dom?.remove();
      canvas.style.opacity = "1";
      galaxyRef.current = galaxy;
    })();

    const onResize = () => galaxyRef.current?.resizeCanvas();
    window.addEventListener("resize", onResize);

    return () => {
      cancelled = true;
      window.removeEventListener("resize", onResize);
      galaxyRef.current?.stop(true);
      galaxyRef.current = null;
    };
  }, []);

  useEffect(() => {
    const scrollEl = scrollRef?.current;
    if (!scrollEl) return;

    let prevScrollTop = 0;
    let prevScrollTime = 0;
    let prevDirection = "down";
    let deltaSum = 0;
    let timeoutId = 0;

    const onScroll = () => {
      const galaxy = galaxyRef.current;
      if (!galaxy) return;

      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        deltaSum = 0;
      }, 50);

      const { scrollTop } = scrollEl;
      const now = Date.now();
      const delta = scrollTop - prevScrollTop;
      const deltaTime = now - prevScrollTime;
      const direction = delta < 0 ? "up" : "down";

      if (direction === prevDirection) {
        deltaSum += Math.abs(delta);
      } else {
        deltaSum = 0;
      }

      prevScrollTop = scrollTop;
      prevScrollTime = now;
      prevDirection = direction;

      if (deltaTime > 0) {
        galaxy.updatePhysics({
          accelerateY: (direction === "up" ? 1 : -1) * (delta / deltaTime) ** 2,
        });
      }
    };

    scrollEl.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      scrollEl.removeEventListener("scroll", onScroll);
      window.clearTimeout(timeoutId);
    };
  }, [scrollRef]);

  return (
    <div
      className="stars-background pointer-events-none fixed inset-0 z-0 overflow-hidden bg-black"
      aria-hidden
    >
      <div className="app__canvasDimensions absolute inset-0" />
      <canvas ref={canvasRef} className="app__canvas absolute inset-0 h-full w-full" />
    </div>
  );
}
