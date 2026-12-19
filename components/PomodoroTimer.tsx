"use client";

import { useEffect, useState } from "react";
import {
  ArrowCounterClockwise,
  CaretDown,
  Coffee,
  GearSix,
  Pause,
  Play,
  Timer,
} from "@phosphor-icons/react";

type TimerMode = "study" | "break";

function playGentleChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startTime = ctx.currentTime + idx * 0.14;

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.exponentialRampToValueAtTime(0.11, startTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.75);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.8);
    });
  } catch {
    // Ignore audio context restrictions
  }
}

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function PomodoroTimer() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const [mode, setMode] = useState<TimerMode>("study");
  const [studyMinutes, setStudyMinutes] = useState(25);
  const [breakMinutes, setBreakMinutes] = useState(5);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);

  const totalSeconds = (mode === "study" ? studyMinutes : breakMinutes) * 60;
  const progressPct =
    totalSeconds > 0
      ? Math.max(
          0,
          Math.min(100, ((totalSeconds - secondsLeft) / totalSeconds) * 100)
        )
      : 0;

  useEffect(() => {
    if (!isRunning) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          playGentleChime();
          const nextMode: TimerMode = mode === "study" ? "break" : "study";
          const nextDuration =
            (nextMode === "study" ? studyMinutes : breakMinutes) * 60;
          setMode(nextMode);
          setIsRunning(false);
          return nextDuration;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isRunning, mode, studyMinutes, breakMinutes]);

  function handleSwitchMode(nextMode: TimerMode) {
    setIsRunning(false);
    setMode(nextMode);
    setSecondsLeft((nextMode === "study" ? studyMinutes : breakMinutes) * 60);
  }

  function handleReset() {
    setIsRunning(false);
    setSecondsLeft((mode === "study" ? studyMinutes : breakMinutes) * 60);
  }

  function handleDurationChange(target: TimerMode, rawVal: number) {
    const clamped = Math.max(1, Math.min(90, Math.round(rawVal || 1)));
    if (target === "study") {
      setStudyMinutes(clamped);
      if (mode === "study" && !isRunning) setSecondsLeft(clamped * 60);
    } else {
      setBreakMinutes(clamped);
      if (mode === "break" && !isRunning) setSecondsLeft(clamped * 60);
    }
  }

  if (!isExpanded) {
    return (
      <div className="no-print fixed right-4 bottom-4 z-30 flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)]/94 p-1 shadow-xl backdrop-blur-md">
        <button
          type="button"
          onClick={() => setIsExpanded(true)}
          aria-label="Open Pomodoro timer"
          className="flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isRunning ? "animate-pulse" : ""
            }`}
            style={{
              backgroundColor:
                mode === "study" ? "var(--accent-primary)" : "#10b981",
            }}
          />
          <Timer
            size={15}
            weight="duotone"
            style={{
              color:
                mode === "study" ? "var(--accent-primary)" : "#10b981",
            }}
          />
          <span className="note-code-typography font-semibold">
            {formatClock(secondsLeft)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setIsRunning((prev) => !prev)}
          aria-label={isRunning ? "Pause timer" : "Start timer"}
          title={isRunning ? "Pause" : "Start"}
          className="flex h-7 w-7 items-center justify-center rounded-full text-white transition hover:opacity-90"
          style={{
            backgroundColor:
              mode === "study" ? "var(--accent-primary)" : "#10b981",
          }}
        >
          {isRunning ? (
            <Pause size={13} weight="fill" />
          ) : (
            <Play size={13} weight="fill" className="translate-x-[0.5px]" />
          )}
        </button>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="Pomodoro Study Timer"
      className="no-print fixed right-4 bottom-4 z-30 w-68 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/96 text-[var(--text-primary)] shadow-2xl backdrop-blur-md"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-3.5 py-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold">
          <Timer
            size={15}
            weight="duotone"
            style={{ color: "var(--accent-primary)" }}
          />
          <span>Pomodoro Timer</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShowConfig((prev) => !prev)}
            aria-label="Customize timer durations"
            title="Customize durations"
            className="rounded-md p-1 text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <GearSix size={14} weight="duotone" />
          </button>
          <button
            type="button"
            onClick={() => setIsExpanded(false)}
            aria-label="Minimize Pomodoro timer"
            title="Minimize"
            className="rounded-md p-1 text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <CaretDown size={14} weight="bold" />
          </button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="space-y-3 p-3.5">
        <div className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-1 text-xs">
          <button
            type="button"
            onClick={() => handleSwitchMode("study")}
            className={`flex items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-medium transition ${
              mode === "study"
                ? "text-white"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
            style={
              mode === "study"
                ? { backgroundColor: "var(--accent-primary)" }
                : undefined
            }
          >
            <Timer size={13} weight="duotone" />
            <span>Study ({studyMinutes}m)</span>
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMode("break")}
            className={`flex items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-medium transition ${
              mode === "break"
                ? "bg-emerald-600 text-white"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Coffee size={13} weight="duotone" />
            <span>Break ({breakMinutes}m)</span>
          </button>
        </div>

        {/* Countdown Display */}
        <div className="text-center">
          <div className="note-code-typography text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            {formatClock(secondsLeft)}
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
            <div
              className="h-full transition-all duration-500"
              style={{
                width: `${progressPct}%`,
                backgroundColor:
                  mode === "study" ? "var(--accent-primary)" : "#10b981",
              }}
            />
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsRunning((prev) => !prev)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium text-white transition hover:opacity-90"
            style={{
              backgroundColor:
                mode === "study" ? "var(--accent-primary)" : "#10b981",
            }}
          >
            {isRunning ? (
              <>
                <Pause size={14} weight="fill" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play size={14} weight="fill" />
                <span>Start</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset timer"
            title="Reset"
            className="flex h-8.5 w-8.5 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <ArrowCounterClockwise size={15} weight="duotone" />
          </button>
        </div>

        {showConfig && (
          <div className="grid grid-cols-2 gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-[11px]">
            <label className="space-y-1 text-[var(--text-secondary)]">
              <span>Study (min)</span>
              <input
                type="number"
                min={1}
                max={90}
                value={studyMinutes}
                onChange={(e) =>
                  handleDurationChange("study", Number(e.target.value))
                }
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2 py-1 text-xs text-[var(--text-primary)] outline-none"
              />
            </label>
            <label className="space-y-1 text-[var(--text-secondary)]">
              <span>Break (min)</span>
              <input
                type="number"
                min={1}
                max={60}
                value={breakMinutes}
                onChange={(e) =>
                  handleDurationChange("break", Number(e.target.value))
                }
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2 py-1 text-xs text-[var(--text-primary)] outline-none"
              />
            </label>
          </div>
        )}
      </div>
    </div>
  );
}
