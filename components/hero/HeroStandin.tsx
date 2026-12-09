"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useLang } from "@/components/LangProvider";

export default function HeroStandin({
  onReact,
  interactive = true,
}: {
  onReact?: () => void;
  interactive?: boolean;
}) {
  const { t } = useLang();
  const [transform, setTransform] = useState("rotateY(0deg) rotateX(0deg)");
  const [nodding, setNodding] = useState(false);
  const pointer = useRef<{
    id: number;
    startX: number;
    startY: number;
    startedAt: number;
    moved: boolean;
  } | null>(null);
  const dragYaw = useRef(0);

  const apply = (yaw: number, pitch = 0) => {
    setTransform(`perspective(900px) rotateY(${yaw}deg) rotateX(${pitch}deg)`);
  };

  const react = () => {
    setNodding(true);
    onReact?.();
    window.setTimeout(() => setNodding(false), 520);
  };

  const updateTilt = (event: React.PointerEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    apply(dragYaw.current + x * 7, -y * 3);
  };

  if (!interactive) {
    return (
      <div aria-hidden className="relative block h-full w-full select-none">
        <span className="absolute inset-x-4 bottom-0 top-8 block">
          <Image
            src="/face-standin.webp"
            alt=""
            width={974}
            height={1024}
            priority
            fetchPriority="high"
            unoptimized
            className="h-full w-full object-contain object-bottom"
          />
        </span>
      </div>
    );
  }

  return (
    <button
      type="button"
      aria-label={`${t.heroAvatarLabel}. ${t.heroAvatarHint}`}
      className="relative block h-full w-full touch-pan-y select-none"
      data-avatar-stage
      onPointerEnter={updateTilt}
      onPointerMove={(event) => {
        updateTilt(event);
        const current = pointer.current;
        if (!current || current.id !== event.pointerId) return;
        const dx = event.clientX - current.startX;
        const dy = event.clientY - current.startY;
        if (Math.hypot(dx, dy) > 7) current.moved = true;
        if (current.moved && Math.abs(dx) > Math.abs(dy) * 0.55) {
          dragYaw.current = Math.max(-24, Math.min(24, dx * 0.22));
          apply(dragYaw.current);
        }
      }}
      onPointerDown={(event) => {
        pointer.current = {
          id: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          startedAt: performance.now(),
          moved: false,
        };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerUp={(event) => {
        const current = pointer.current;
        pointer.current = null;
        dragYaw.current = 0;
        apply(0);
        if (
          current &&
          !current.moved &&
          performance.now() - current.startedAt < 650
        ) {
          react();
        }
      }}
      onPointerCancel={() => {
        pointer.current = null;
        dragYaw.current = 0;
        apply(0);
      }}
      onPointerLeave={() => {
        if (!pointer.current) apply(0);
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          const yaw = event.key === "ArrowLeft" ? -16 : 16;
          apply(yaw);
          window.setTimeout(() => apply(0), 420);
        } else if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          react();
        } else if (event.key === "Escape") {
          dragYaw.current = 0;
          apply(0);
        }
      }}
    >
      <span
        className="absolute inset-x-4 bottom-0 top-8 block transition-transform duration-300 ease-out"
        style={{ transform }}
      >
        <Image
          src="/face-standin.webp"
          alt={t.heroStandinAlt}
          width={974}
          height={1024}
          priority
          fetchPriority="high"
          unoptimized
          className={`h-full w-full object-contain object-bottom transition-transform duration-500 ${
            nodding ? "translate-y-2 scale-[1.012]" : ""
          }`}
        />
      </span>
    </button>
  );
}
