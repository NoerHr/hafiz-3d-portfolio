"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLang } from "@/components/LangProvider";
import { projects } from "@/content/projects";
import { scrollToSection } from "@/lib/scroll";
import CaseStudyModal from "@/components/CaseStudyModal";
import GameScene from "@/components/game/GameScene";
import {
  BEST_KEY,
  CHECKPOINTS,
  RACE_BEST_KEY,
  RACE_LAPS,
  formatTime,
  type GameCommand,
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
 * Phase 3 — Project Plaza shell.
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
  const { t, lang } = useLang();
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
    checkpoints: 0,
    time: 0,
    best: null,
    boosting: false,
    boostReady: true,
    started: false,
    bearing: 0,
    bearingToGate: false,
    mode: "plaza",
    portalBearing: 0,
    racePhase: null,
    countdown: 0,
    lap: 1,
    position: 1,
    raceTime: 0,
    raceBest: null,
    finalPosition: null,
    trackBearing: 0,
  });
  const command = useRef<GameCommand>({
    enterRace: false,
    exitRace: false,
    restartRace: false,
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
  const [flashKey, setFlashKey] = useState(0);
  const [finish, setFinish] = useState<{
    position: number;
    time: number;
    newBest: boolean;
  } | null>(null);
  const [noWebgl] = useState(
    () => typeof window !== "undefined" && !webglAvailable(),
  );

  const modalProject = projects.find((p) => p.id === modalId) ?? null;
  // Pause the render loop when off-screen, tab hidden, or a dialog is open.
  const active =
    inView && tabVisible && !modalProject && !gateOpen && !finish && !noWebgl;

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

  // Best times: localStorage only.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(BEST_KEY);
      const v = raw ? Number(raw) : NaN;
      if (Number.isFinite(v) && v > 0) hud.current.best = v;
      const rawRace = window.localStorage.getItem(RACE_BEST_KEY);
      const rv = rawRace ? Number(rawRace) : NaN;
      if (Number.isFinite(rv) && rv > 0) hud.current.raceBest = rv;
    } catch {
      /* no storage, best just lives for this session */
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

  const onCheckpoint = useCallback(
    (_index: number, total: number) => {
      if (total < CHECKPOINTS.length) {
        showToast(`${t.gameCheckpointFound} ${total}/${CHECKPOINTS.length}`);
      }
    },
    [showToast, t.gameCheckpointFound],
  );

  const onAllCheckpoints = useCallback(
    (elapsed: number) => {
      const prev = hud.current.best;
      if (prev === null || elapsed < prev) {
        hud.current.best = elapsed;
        try {
          window.localStorage.setItem(BEST_KEY, String(elapsed));
        } catch {
          /* ignore */
        }
        showToast(`${t.gameAllCheckpoints} ${t.gameNewBest} ${formatTime(elapsed)}`);
      } else {
        showToast(`${t.gameAllCheckpoints} ${formatTime(elapsed)}`);
      }
    },
    [showToast, t.gameAllCheckpoints, t.gameNewBest],
  );

  const onGate = useCallback(() => {
    gateArmed.current = false;
    resetInput();
    setGateOpen(true);
  }, [resetInput]);

  const onTeleport = useCallback(
    (_mode: "plaza" | "race") => {
      resetInput();
      setFinish(null);
      setFlashKey((k) => k + 1);
    },
    [resetInput],
  );

  const onLap = useCallback(
    (lap: number) => {
      showToast(
        lap >= RACE_LAPS
          ? t.gameFinalLap
          : `${t.gameLapToast} ${lap}/${RACE_LAPS}`,
      );
    },
    [showToast, t.gameFinalLap, t.gameLapToast],
  );

  const onRaceFinish = useCallback(
    (position: number, time: number) => {
      resetInput();
      const prev = hud.current.raceBest;
      const newBest = prev === null || time < prev;
      if (newBest) {
        hud.current.raceBest = time;
        try {
          window.localStorage.setItem(RACE_BEST_KEY, String(time));
        } catch {
          /* ignore */
        }
      }
      setFinish({ position, time, newBest });
    },
    [resetInput],
  );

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
      if (modalId || gateOpen || finish) return; // dialog owns the keys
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
  }, [modalId, gateOpen, finish, noWebgl, onExit, resetInput]);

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
    setFinish(null);
    if (hud.current.mode === "race") {
      command.current.restartRace = true;
      return;
    }
    setModalId(null);
    setGateOpen(false);
    gateArmed.current = true;
    hud.current = {
      speedKmh: 0,
      checkpoints: 0,
      time: 0,
      best: hud.current.best,
      boosting: false,
      boostReady: true,
      started: false,
      bearing: 0,
      bearingToGate: false,
      mode: "plaza",
      portalBearing: 0,
      racePhase: null,
      countdown: 0,
      lap: 1,
      position: 1,
      raceTime: 0,
      raceBest: hud.current.raceBest,
      finalPosition: null,
      trackBearing: 0,
    };
    setHudView({ ...hud.current });
    setRunKey((k) => k + 1); // remount the scene for a fresh run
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
      className="relative h-[32.5rem] overflow-hidden border border-paper/25 bg-pine-deep sm:h-[35rem]"
      role="region"
      aria-label={t.playgroundHeading}
    >
      {noWebgl ? (
        <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
          <p className="max-w-md text-base font-bold text-paper">{t.gameNoWebgl}</p>
          <button
            type="button"
            onClick={onExit}
            className="btn-primary min-h-12 px-6"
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
              command={command}
              active={active}
              gateArmed={gateArmed}
              lang={lang}
              onStand={onStand}
              onCheckpoint={onCheckpoint}
              onAllCheckpoints={onAllCheckpoints}
              onGate={onGate}
              onTeleport={onTeleport}
              onLap={onLap}
              onRaceFinish={onRaceFinish}
            />
          </div>

          {/* Teleport flash overlay */}
          {flashKey > 0 && (
            <div
              key={flashKey}
              aria-hidden
              className="teleport-flash pointer-events-none absolute inset-0 z-10 bg-[#9fc7b8]"
            />
          )}

          {/* Countdown / GO overlay */}
          {hudView.mode === "race" &&
            (hudView.racePhase === "countdown" ||
              (hudView.racePhase === "racing" && hudView.countdown === 0 && hudView.raceTime < 1)) && (
              <p
                key={hudView.countdown}
                aria-live="polite"
                className="countdown-pop pointer-events-none absolute left-1/2 top-1/2 z-10 font-display text-7xl font-bold text-paper drop-shadow-[0_4px_18px_rgb(16_47_42/0.8)] sm:text-8xl"
              >
                {hudView.racePhase === "countdown"
                  ? hudView.countdown
                  : t.gameRaceGo}
              </p>
            )}

          {/* HUD — top left: speed / checkpoints / time / best */}
          {/* HUD top left: plaza stats, or race position/lap/time */}
          <div className="pointer-events-none absolute left-3 top-3 flex max-w-[calc(100%-9.75rem)] flex-wrap gap-1.5 sm:max-w-none sm:gap-2">
            <span className="rounded-md border border-paper/25 bg-pine-deep/88 px-3 py-2 text-sm font-bold text-paper">
              {hudView.speedKmh} km/h
            </span>
            {hudView.mode === "race" ? (
              <>
                <span
                  key={hudView.position}
                  className="hud-pop rounded-md border border-accent bg-accent px-3 py-2 text-sm font-bold text-on-accent"
                >
                  {t.gamePosition} {hudView.position}/4
                </span>
                <span
                  key={`lap-${hudView.lap}`}
                  className="hud-pop rounded-md border border-paper/25 bg-pine-deep/88 px-3 py-2 text-sm font-bold text-paper"
                >
                  {t.gameLap} {hudView.lap}/{RACE_LAPS}
                </span>
                <span className="rounded-md border border-paper/25 bg-pine-deep/88 px-3 py-2 text-sm font-bold text-paper">
                  {formatTime(hudView.raceTime)}
                </span>
                <span className="flex items-center gap-1.5 rounded-md border border-paper/25 bg-pine-deep/88 px-3 py-2 text-sm font-bold text-paper">
                  <span
                    aria-hidden
                    data-track-bearing={hudView.trackBearing.toFixed(3)}
                    className="inline-block text-[#f0a37f] transition-transform duration-150"
                    style={{
                      transform: `rotate(${hudView.trackBearing}rad)`,
                    }}
                  >
                    ↑
                  </span>
                  {t.gameLap}
                </span>
                {hudView.raceBest !== null && (
                  <span className="hidden rounded-md border border-accent bg-pine-deep/88 px-3 py-2 text-sm font-bold text-[#f0a37f] min-[560px]:block">
                    {t.gameRaceBest} {formatTime(hudView.raceBest)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    command.current.exitRace = true;
                  }}
                  className="pointer-events-auto flex min-h-11 items-center rounded-md border border-paper/35 bg-pine-deep/88 px-3 text-sm font-bold text-paper transition-colors hover:bg-accent hover:text-on-accent"
                >
                  ← {t.gameBackPlaza}
                </button>
              </>
            ) : (
              <>
                <span
                  key={hudView.checkpoints}
                  className="hud-pop rounded-md border border-paper/25 bg-pine-deep/88 px-3 py-2 text-sm font-bold text-paper"
                >
                  Checkpoints {hudView.checkpoints}/{CHECKPOINTS.length}
                </span>
                <span className="hidden rounded-md border border-paper/25 bg-pine-deep/88 px-3 py-2 text-sm font-bold text-paper min-[480px]:block">
                  Time {formatTime(hudView.time)}
                </span>
                {hudView.started && (
                  <span className="flex items-center gap-1.5 rounded-md border border-paper/25 bg-pine-deep/88 px-3 py-2 text-sm font-bold text-paper">
                    <span
                      aria-hidden
                      className="inline-block text-[#f0a37f] transition-transform duration-150"
                      style={{ transform: `rotate(${hudView.bearing}rad)` }}
                    >
                      ↑
                    </span>
                    {hudView.bearingToGate ? "Gate" : "Next"}
                  </span>
                )}
                {hudView.best !== null && (
                  <span className="rounded-md border border-accent bg-pine-deep/88 px-3 py-2 text-sm font-bold text-[#f0a37f]">
                    Best {formatTime(hudView.best)}
                  </span>
                )}
                {/* Portal chip: compass to the portal + tap to teleport.
                    The drive-through portal is the main route; this is the
                    discoverable alternative for touch players. */}
                <button
                  type="button"
                  onClick={() => {
                    command.current.enterRace = true;
                  }}
                  aria-label={t.gameRacePortal}
                  className="pointer-events-auto flex min-h-11 items-center gap-1.5 rounded-md border border-accent bg-accent px-3 text-sm font-bold text-on-accent transition-opacity hover:opacity-90"
                >
                  <span
                    aria-hidden
                    data-portal-bearing={hudView.portalBearing.toFixed(3)}
                    className="inline-block transition-transform duration-150"
                    style={{
                      transform: `rotate(${hudView.portalBearing}rad)`,
                    }}
                  >
                    ↑
                  </span>
                  {t.gameRacePortal}
                </button>
              </>
            )}
            {hudView.boosting && (
              <span className="hud-pop rounded-md bg-accent px-3 py-2 text-sm font-bold text-on-accent">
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
              className="flex min-h-11 min-w-11 items-center justify-center rounded-md border border-paper/35 bg-pine-deep/88 text-lg text-paper transition-colors hover:bg-accent hover:text-on-accent"
            >
              {muted ? "Off" : "On"}
            </button>
            <button
              type="button"
              onClick={restart}
              aria-label={t.gameRestart}
              title={t.gameRestart}
              className="flex min-h-11 min-w-11 items-center justify-center rounded-md border border-paper/35 bg-pine-deep/88 text-lg text-paper transition-colors hover:bg-accent hover:text-on-accent"
            >
              ↺
            </button>
            <button
              type="button"
              onClick={onExit}
              aria-label={t.gameExit}
              title={t.gameExit}
              className="flex min-h-11 min-w-11 items-center justify-center rounded-md border border-paper/35 bg-pine-deep/88 text-lg text-paper transition-colors hover:bg-accent hover:text-on-accent"
            >
              ✕
            </button>
          </div>

          {/* Start hint, plaza only, until the first throttle input */}
          {hudView.mode === "plaza" && !hudView.started && !toast && (
            <p className="pointer-events-none absolute bottom-44 left-1/2 md:bottom-24 w-max max-w-[90%] -translate-x-1/2 rounded-md border border-paper/25 bg-pine-deep/88 px-4 py-2 text-center text-sm font-bold text-paper">
              {t.gameStartHint}
            </p>
          )}

          {/* Toast */}
          {toast && (
            <p
              key={toast.id}
              className="toast-pop pointer-events-none absolute left-1/2 top-16 whitespace-nowrap rounded-md bg-accent px-4 py-2 text-sm font-bold text-on-accent"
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
              className="relative flex h-32 w-32 touch-none items-center justify-center rounded-full border-2 border-paper/35 bg-pine-deep/70"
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
                className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-xl font-bold text-on-accent"
                style={{
                  transform: `translate(${joy.x}px, ${joy.y}px)`,
                }}
              >
                H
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
              className="flex min-h-14 min-w-14 items-center justify-center rounded-md border-2 border-paper/35 bg-pine-deep/88 text-base font-bold text-paper active:bg-paper/20"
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
              className={`flex min-h-14 min-w-14 items-center justify-center rounded-md border-2 text-base font-bold active:bg-paper/20 ${
                hudView.boostReady
                  ? "border-accent bg-accent text-on-accent"
                  : "border-paper/35 bg-pine-deep/88 text-paper/55"
              }`}
            >
              {t.gameBoost}
            </button>
          </div>

          {/* Desktop boost hint */}
          <p className="pointer-events-none absolute bottom-4 right-4 hidden text-xs font-bold text-paper/75 md:block">
            Shift = {t.gameBoost} · Space = {t.gameHop} · R = {t.gameRestart} ·
            Esc = {t.gameExit}
          </p>

          {/* Contact-gate dialog */}
          {gateOpen && (
            <div
              className="modal-backdrop absolute inset-0 z-20 flex items-center justify-center bg-pine-deep/72 p-4"
              role="dialog"
              aria-modal="true"
              aria-label={t.gameGateTitle}
            >
              <div className="modal-panel w-full max-w-sm border border-line bg-canvas p-6 text-center text-ink shadow-[0_24px_60px_rgb(16_47_42/0.35)]">
                <p className="eyebrow text-accent-strong">Project plaza</p>
                <h3 className="mt-2 font-display text-3xl font-bold tracking-[-0.02em]">
                  {t.gameGateTitle}
                </h3>
                <p className="mt-2 text-base leading-relaxed text-muted">
                  {t.gameGateBody}
                </p>
                <div className="mt-5 flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      ensureAudio();
                      goToChat();
                    }}
                    className="btn-primary min-h-12 justify-center px-6"
                  >
                    {t.gameGateChat}
                  </button>
                  <button
                    type="button"
                    onClick={keepDriving}
                    className="btn-secondary min-h-12 justify-center px-6"
                  >
                    {t.gameGateKeep}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Race finish panel */}
          {finish && (
            <div
              className="modal-backdrop absolute inset-0 z-20 flex items-center justify-center bg-pine-deep/72 p-4"
              role="dialog"
              aria-modal="true"
              aria-label={t.gameRaceFinish}
            >
              <div className="modal-panel w-full max-w-sm border border-line bg-canvas p-6 text-center text-ink shadow-[0_24px_60px_rgb(16_47_42/0.35)]">
                <p className="eyebrow text-accent-strong">
                  {t.gameRaceFinish}
                </p>
                <p className="mt-2 font-display text-6xl font-bold tracking-[-0.02em]">
                  {finish.position}
                  <span className="text-3xl text-muted">/4</span>
                </p>
                <p className="mt-2 text-base font-bold">
                  {formatTime(finish.time)}
                </p>
                {finish.newBest ? (
                  <p className="mt-1 text-sm font-bold text-accent-strong">
                    {t.gameRaceNewBest}
                  </p>
                ) : (
                  hudView.raceBest !== null && (
                    <p className="mt-1 text-sm text-muted">
                      {t.gameRaceBest} {formatTime(hudView.raceBest)}
                    </p>
                  )
                )}
                <div className="mt-5 flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setFinish(null);
                      command.current.restartRace = true;
                    }}
                    className="btn-primary min-h-12 justify-center px-6"
                  >
                    {t.gameRaceAgain}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFinish(null);
                      command.current.exitRace = true;
                    }}
                    className="btn-secondary min-h-12 justify-center px-6"
                  >
                    {t.gameBackPlaza}
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Case-study modal — same component as Works  */}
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
