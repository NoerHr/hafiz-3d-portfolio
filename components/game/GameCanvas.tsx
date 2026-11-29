"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLang } from "@/components/LangProvider";
import { projects } from "@/content/projects";
import { scrollToSection } from "@/lib/scroll";
import CaseStudyModal from "@/components/CaseStudyModal";
import GameScene from "@/components/game/GameScene";
import {
  BEST_KEY,
  WEBS,
  formatTime,
  type GameInput,
  type HudState,
} from "@/components/game/gameWorld";
import {
  ensureAudio,
  isMuted,
  setMuted,
  stopEngine,
} from "@/components/game/gameAudio";

/**
 * Phase 3 — Web-Swing Circuit shell (SPEC.md §7).
 *
 * Owns everything DOM: HUD, keyboard, touch joystick, toasts, the
 * case-study modal (shared with Works) and the Contact-gate dialog.
 * The 3D scene lives in GameScene (R3F) and only talks to this shell
 * through the shared input/hud refs + event callbacks — no React
 * re-renders inside the frame loop.
 *
 * Mounted only after the user taps PLAY (Playground dynamic-imports
 * this file), so the game code is 0 KB on first load. Unmounted on
 * Exit, which also disposes the WebGL context.
 */

function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

const JOY_RADIUS = 44; // px — joystick travel

export default function GameCanvas({ onExit }: { onExit: () => void }) {
  const { t } = useLang();
  const wrapRef = useRef<HTMLDivElement>(null);
  const joyRef = useRef<HTMLDivElement>(null);
  const joyPointer = useRef<number | null>(null);
  const keys = useRef<Set<string>>(new Set());
  const input = useRef<GameInput>({
    throttle: 0,
    steer: 0,
    hop: false,
    boost: false,
    respawn: false,
  });
  const hud = useRef<HudState>({
    speedKmh: 0,
    webs: 0,
    time: 0,
    best: null,
    boosting: false,
    boostReady: true,
    started: false,
  });
  const gateArmed = useRef(true);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [hudView, setHudView] = useState<HudState>({ ...hud.current });
  const [modalId, setModalId] = useState<string | null>(null);
  const [gateOpen, setGateOpen] = useState(false);
  const [toast, setToast] = useState<{ id: number; msg: string } | null>(null);
  const [muted, setMutedState] = useState(isMuted);
  const [runKey, setRunKey] = useState(0);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [joy, setJoy] = useState({ x: 0, y: 0 });
  const [noWebgl] = useState(
    () => typeof window !== "undefined" && !webglAvailable(),
  );

  const modalProject = projects.find((p) => p.id === modalId) ?? null;
  // Pause the render loop when off-screen, tab hidden, or a dialog is open.
  const active = inView && tabVisible && !modalProject && !gateOpen && !noWebgl;

  const showToast = useCallback((msg: string) => {
    setToast({ id: Date.now(), msg });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const resetInput = useCallback(() => {
    keys.current.clear();
    input.current.throttle = 0;
    input.current.steer = 0;
    input.current.hop = false;
    input.current.boost = false;
    input.current.respawn = false;
    setJoy({ x: 0, y: 0 });
  }, []);

  // Best time: localStorage only (SPEC §7.6.7).
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(BEST_KEY);
      const v = raw ? Number(raw) : NaN;
      if (Number.isFinite(v) && v > 0) hud.current.best = v;
    } catch {
      /* no storage — best just lives for this session */
    }
  }, []);

  // HUD poll — the scene writes into the ref every frame; React reads it
  // at 10 Hz so the HUD never re-renders the game loop.
  useEffect(() => {
    const id = setInterval(() => {
      setHudView({ ...hud.current });
    }, 100);
    return () => clearInterval(id);
  }, []);

  // Pause when the section leaves the viewport / tab hides.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => setInView(entries[0]?.isIntersecting ?? false),
      { threshold: 0.05 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // Stop the engine hum when the game unmounts (Exit).
  useEffect(() => () => stopEngine(), []);

  // --- scene event callbacks --------------------------------------------

  const onStand = useCallback(
    (projectId: string) => {
      resetInput();
      setModalId(projectId);
    },
    [resetInput],
  );

  const onWeb = useCallback(
    (_index: number, total: number) => {
      if (total < WEBS.length) {
        showToast(`${t.gameWebFound} ${total}/${WEBS.length}`);
      }
    },
    [showToast, t.gameWebFound],
  );

  const onAllWebs = useCallback(
    (elapsed: number) => {
      const prev = hud.current.best;
      if (prev === null || elapsed < prev) {
        hud.current.best = elapsed;
        try {
          window.localStorage.setItem(BEST_KEY, String(elapsed));
        } catch {
          /* ignore */
        }
        showToast(`${t.gameAllWebs} ${t.gameNewBest} ${formatTime(elapsed)}`);
      } else {
        showToast(`${t.gameAllWebs} ${formatTime(elapsed)}`);
      }
    },
    [showToast, t.gameAllWebs, t.gameNewBest],
  );

  const onGate = useCallback(() => {
    gateArmed.current = false;
    resetInput();
    setGateOpen(true);
  }, [resetInput]);

  // --- keyboard ------------------------------------------------------------

  useEffect(() => {
    if (noWebgl) return;
    const recompute = () => {
      const k = keys.current;
      const up = k.has("KeyW") || k.has("ArrowUp");
      const down = k.has("KeyS") || k.has("ArrowDown");
      const left = k.has("KeyA") || k.has("ArrowLeft");
      const right = k.has("KeyD") || k.has("ArrowRight");
      input.current.throttle = up ? 1 : down ? -1 : 0;
      input.current.steer = left ? -1 : right ? 1 : 0;
    };
    const onDown = (e: KeyboardEvent) => {
      if (modalId || gateOpen) return; // modal/gate dialog owns the keys
      if (
        e.code === "ArrowUp" ||
        e.code === "ArrowDown" ||
        e.code === "ArrowLeft" ||
        e.code === "ArrowRight" ||
        e.code === "Space"
      ) {
        e.preventDefault();
      }
      if (e.code === "Escape") {
        onExit();
        return;
      }
      if (e.repeat) return;
      keys.current.add(e.code);
      if (e.code === "Space") input.current.hop = true;
      if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
        input.current.boost = true;
      }
      if (e.code === "KeyR") input.current.respawn = true;
      recompute();
    };
    const onUp = (e: KeyboardEvent) => {
      keys.current.delete(e.code);
      recompute();
    };
    const onBlur = () => resetInput();
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [modalId, gateOpen, noWebgl, onExit, resetInput]);

  // --- touch joystick ------------------------------------------------------

  const joyMove = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    let dx = clientX - (r.left + r.width / 2);
    let dy = clientY - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > JOY_RADIUS) {
      dx = (dx / len) * JOY_RADIUS;
      dy = (dy / len) * JOY_RADIUS;
    }
    setJoy({ x: dx, y: dy });
    input.current.steer = dx / JOY_RADIUS;
    input.current.throttle = -dy / JOY_RADIUS;
  };

  const joyEnd = () => {
    joyPointer.current = null;
    setJoy({ x: 0, y: 0 });
    input.current.steer = 0;
    input.current.throttle = 0;
  };

  // --- actions ---------------------------------------------------------------

  const restart = () => {
    resetInput();
    setModalId(null);
    setGateOpen(false);
    gateArmed.current = true;
    hud.current = {
      speedKmh: 0,
      webs: 0,
      time: 0,
      best: hud.current.best,
      boosting: false,
      boostReady: true,
      started: false,
    };
    setHudView({ ...hud.current });
    setRunKey((k) => k + 1); // remount the scene → fresh kart/webs/timer
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
    if (next) stopEngine();
  };

  const goToChat = () => {
    setGateOpen(false);
    onExit();
    // Let the game unmount before scrolling, so the page settles.
    setTimeout(() => scrollToSection("chat"), 60);
  };

  const keepDriving = () => {
    setGateOpen(false);
    gateArmed.current = true; // re-arms on leaving the gate radius
  };

  return (
    <div
      ref={wrapRef}
      className="dark-scene relative h-[520px] overflow-hidden rounded-3xl border border-white/10 bg-navy-deep sm:h-[560px]"
      role="region"
      aria-label={t.playgroundHeading}
    >
      {noWebgl ? (
        <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
          <p className="max-w-md text-base text-muted">{t.gameNoWebgl}</p>
          <button
            type="button"
            onClick={onExit}
            className="flex min-h-12 items-center rounded-full bg-amber px-6 text-base font-bold text-on-accent"
          >
            {t.gameExit}
          </button>
        </div>
      ) : (
        <>
          <div className="absolute inset-0" style={{ touchAction: "pan-y" }}>
            <GameScene
              key={runKey}
              input={input}
              hud={hud}
              active={active}
              gateArmed={gateArmed}
              onStand={onStand}
              onWeb={onWeb}
              onAllWebs={onAllWebs}
              onGate={onGate}
            />
          </div>

          {/* HUD — top left: speed / webs / time / best */}
          <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-2">
            <span className="rounded-full bg-navy-deep/80 px-3 py-2 text-sm font-bold text-offwhite">
              {hudView.speedKmh} km/h
            </span>
            <span className="rounded-full bg-navy-deep/80 px-3 py-2 text-sm font-bold text-offwhite">
              🕸 {hudView.webs}/{WEBS.length}
            </span>
            <span className="rounded-full bg-navy-deep/80 px-3 py-2 text-sm font-bold text-offwhite">
              ⏱ {formatTime(hudView.time)}
            </span>
            {hudView.best !== null && (
              <span className="rounded-full bg-navy-deep/80 px-3 py-2 text-sm font-bold text-amber-text">
                ★ {formatTime(hudView.best)}
              </span>
            )}
            {hudView.boosting && (
              <span className="rounded-full bg-brand-red px-3 py-2 text-sm font-bold text-on-brand">
                BOOST!
              </span>
            )}
          </div>

          {/* HUD — top right: mute / restart / exit */}
          <div className="absolute right-3 top-3 flex gap-2">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? t.gameUnmute : t.gameMute}
              title={muted ? t.gameUnmute : t.gameMute}
              className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/25 bg-navy-deep/80 text-lg text-offwhite hover:bg-white/10"
            >
              {muted ? "🔇" : "🔊"}
            </button>
            <button
              type="button"
              onClick={restart}
              aria-label={t.gameRestart}
              title={t.gameRestart}
              className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/25 bg-navy-deep/80 text-lg text-offwhite hover:bg-white/10"
            >
              ↺
            </button>
            <button
              type="button"
              onClick={onExit}
              aria-label={t.gameExit}
              title={t.gameExit}
              className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/25 bg-navy-deep/80 text-lg text-offwhite hover:bg-white/10"
            >
              ✕
            </button>
          </div>

          {/* Start hint — until the first throttle input */}
          {!hudView.started && !toast && (
            <p className="pointer-events-none absolute bottom-24 left-1/2 w-max max-w-[90%] -translate-x-1/2 rounded-full bg-navy-deep/80 px-4 py-2 text-center text-sm text-offwhite/90">
              {t.gameStartHint}
            </p>
          )}

          {/* Toast */}
          {toast && (
            <p
              key={toast.id}
              className="pointer-events-none absolute left-1/2 top-16 -translate-x-1/2 whitespace-nowrap rounded-full bg-amber px-4 py-2 text-sm font-bold text-on-accent"
            >
              {toast.msg}
            </p>
          )}

          {/* Touch joystick (mobile) + Boost / Hop buttons */}
          <div className="absolute bottom-4 left-4 md:hidden">
            <div
              ref={joyRef}
              role="application"
              aria-label={t.gameJoystickLabel}
              className="relative flex h-32 w-32 touch-none items-center justify-center rounded-full border-2 border-white/25 bg-navy-deep/60"
              onPointerDown={(e) => {
                e.preventDefault();
                joyPointer.current = e.pointerId;
                e.currentTarget.setPointerCapture(e.pointerId);
                joyMove(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (joyPointer.current === e.pointerId) {
                  joyMove(e.clientX, e.clientY);
                }
              }}
              onPointerUp={(e) => {
                if (joyPointer.current === e.pointerId) joyEnd();
              }}
              onPointerCancel={joyEnd}
            >
              <div
                className="flex h-14 w-14 items-center justify-center rounded-full bg-amber text-xl font-bold text-on-accent"
                style={{
                  transform: `translate(${joy.x}px, ${joy.y}px)`,
                }}
              >
                🕷
              </div>
            </div>
          </div>
          <div className="absolute bottom-4 right-4 flex gap-3 md:hidden">
            <button
              type="button"
              aria-label={t.gameHop}
              onPointerDown={(e) => {
                e.preventDefault();
                input.current.hop = true;
              }}
              className="flex min-h-14 min-w-14 items-center justify-center rounded-full border-2 border-white/25 bg-navy-deep/80 text-base font-bold text-offwhite active:bg-white/20"
            >
              {t.gameHop}
            </button>
            <button
              type="button"
              aria-label={t.gameBoost}
              onPointerDown={(e) => {
                e.preventDefault();
                input.current.boost = true;
              }}
              className={`flex min-h-14 min-w-14 items-center justify-center rounded-full border-2 text-base font-bold active:bg-white/20 ${
                hudView.boostReady
                  ? "border-amber bg-amber text-on-accent"
                  : "border-white/25 bg-navy-deep/80 text-offwhite/50"
              }`}
            >
              {t.gameBoost}
            </button>
          </div>

          {/* Desktop boost hint */}
          <p className="pointer-events-none absolute bottom-4 right-4 hidden text-xs text-offwhite/60 md:block">
            Shift = {t.gameBoost} · Space = {t.gameHop} · R = {t.gameRestart} ·
            Esc = {t.gameExit}
          </p>

          {/* Contact-gate dialog */}
          {gateOpen && (
            <div
              className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 p-4"
              role="dialog"
              aria-modal="true"
              aria-label={t.gameGateTitle}
            >
              <div className="w-full max-w-sm rounded-3xl bg-navy-card p-6 text-center shadow-2xl">
                <p className="text-3xl" aria-hidden>
                  🕸
                </p>
                <h3 className="mt-2 font-display text-2xl text-offwhite">
                  {t.gameGateTitle}
                </h3>
                <p className="mt-2 text-base leading-relaxed text-offwhite/85">
                  {t.gameGateBody}
                </p>
                <div className="mt-5 flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      ensureAudio();
                      goToChat();
                    }}
                    className="flex min-h-12 items-center justify-center rounded-full bg-amber px-6 text-base font-bold text-on-accent"
                  >
                    {t.gameGateChat}
                  </button>
                  <button
                    type="button"
                    onClick={keepDriving}
                    className="flex min-h-12 items-center justify-center rounded-full border-2 border-white/25 px-6 text-base font-bold text-offwhite hover:bg-white/10"
                  >
                    {t.gameGateKeep}
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Case-study modal — same component as Works (SPEC §7.2) */}
      {modalProject && (
        <CaseStudyModal
          project={modalProject}
          onClose={() => {
            setModalId(null);
            resetInput();
          }}
        />
      )}
    </div>
  );
}
