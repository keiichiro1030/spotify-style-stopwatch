"use client";

import { useState, useRef, useCallback, useEffect, useMemo } from "react";

/* ラップタイムの型定義 */
interface Lap {
  id: number;
  time: number;  /* ラップ時点の累積時間 (ms) */
  split: number; /* 前ラップからの差分 (ms) */
}

/* ミリ秒を MM:SS.cc 形式にフォーマット */
function formatTime(ms: number): { mm: string; ss: string; cc: string } {
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const centiseconds = Math.floor((ms % 1000) / 10);
  return {
    mm: String(minutes).padStart(2, "0"),
    ss: String(seconds).padStart(2, "0"),
    cc: String(centiseconds).padStart(2, "0"),
  };
}

/* ラップ用のフラットフォーマット */
function formatFlat(ms: number): string {
  const { mm, ss, cc } = formatTime(ms);
  return `${mm}:${ss}.${cc}`;
}

/* SVGリングの定数 */
const RING_R = 130;           /* リングの半径 */
const RING_STROKE = 10;       /* ストローク幅 */
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_R; /* 円周長 */

/* 経過秒数（0〜60）から dashoffset を計算 */
function calcDashOffset(ms: number): number {
  const secondsInMinute = (ms / 1000) % 60;
  const progress = secondsInMinute / 60;
  return RING_CIRCUMFERENCE * (1 - progress);
}

export default function StopwatchPage() {
  const [isRunning, setIsRunning] = useState(false);
  const [displayTime, setDisplayTime] = useState(0);
  const [laps, setLaps] = useState<Lap[]>([]);

  /* タイマーの内部状態はRefで管理（再レンダリング不要） */
  const startTimeRef = useRef<number>(0);
  const accumulatedRef = useRef<number>(0);
  const rafRef = useRef<number>(0);
  const lapCounterRef = useRef<number>(0);

  /* requestAnimationFrameで毎フレーム時刻を更新 */
  const tick = useCallback(() => {
    setDisplayTime(accumulatedRef.current + (Date.now() - startTimeRef.current));
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  /* スタート / ストップ切り替え */
  const handleStartStop = useCallback(() => {
    if (isRunning) {
      cancelAnimationFrame(rafRef.current);
      accumulatedRef.current += Date.now() - startTimeRef.current;
      setIsRunning(false);
    } else {
      startTimeRef.current = Date.now();
      rafRef.current = requestAnimationFrame(tick);
      setIsRunning(true);
    }
  }, [isRunning, tick]);

  /* リセット：全状態をゼロに戻す */
  const handleReset = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    accumulatedRef.current = 0;
    lapCounterRef.current = 0;
    setDisplayTime(0);
    setLaps([]);
    setIsRunning(false);
  }, []);

  /* ラップ記録（最大10件） */
  const handleLap = useCallback(() => {
    if (!isRunning) return;
    const currentTime = accumulatedRef.current + (Date.now() - startTimeRef.current);
    setLaps((prev) => {
      const lastLapTime = prev.length > 0 ? prev[0].time : 0;
      const newLap: Lap = {
        id: ++lapCounterRef.current,
        time: currentTime,
        split: currentTime - lastLapTime,
      };
      return [newLap, ...prev].slice(0, 10);
    });
  }, [isRunning]);

  /* アンマウント時にアニメーションフレームを解放 */
  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const { mm, ss, cc } = formatTime(displayTime);
  const dashOffset = useMemo(() => calcDashOffset(displayTime), [displayTime]);

  return (
    <main className="relative min-h-screen flex flex-col items-center justify-center px-4 py-16 overflow-hidden">

      {/* ===== アニメーション背景ブロブ ===== */}
      <div className="blob blob-1" aria-hidden="true" />
      <div className="blob blob-2" aria-hidden="true" />
      <div className="blob blob-3" aria-hidden="true" />

      {/* ===== タイトル ===== */}
      <h1 className="relative z-10 mb-10 text-sm font-semibold uppercase tracking-[0.4em] text-white/30">
        Stopwatch
      </h1>

      {/* ===== メインカード ===== */}
      <div className="glass-card relative z-10 w-full max-w-sm rounded-3xl px-8 py-10 flex flex-col items-center gap-8">

        {/* ===== 円形プログレスリング ===== */}
        <div className="relative flex items-center justify-center">
          <svg
            width={300}
            height={300}
            viewBox="0 0 300 300"
            className={isRunning ? "ring-running" : ""}
            role="img"
            aria-label={`経過時間 ${mm}分${ss}秒`}
          >
            {/* 背景トラック */}
            <circle
              cx={150}
              cy={150}
              r={RING_R}
              fill="none"
              stroke="rgba(255,255,255,0.05)"
              strokeWidth={RING_STROKE}
            />
            {/* 小目盛り（12本） */}
            {Array.from({ length: 60 }).map((_, i) => {
              const angle = (i / 60) * 2 * Math.PI - Math.PI / 2;
              const isMajor = i % 5 === 0;
              const r1 = RING_R + RING_STROKE * 0.9;
              const r2 = RING_R + RING_STROKE * 0.9 + (isMajor ? 8 : 4);
              return (
                <line
                  key={i}
                  x1={150 + r1 * Math.cos(angle)}
                  y1={150 + r1 * Math.sin(angle)}
                  x2={150 + r2 * Math.cos(angle)}
                  y2={150 + r2 * Math.sin(angle)}
                  stroke={isMajor ? "rgba(255,255,255,0.25)" : "rgba(255,255,255,0.08)"}
                  strokeWidth={isMajor ? 2 : 1}
                  strokeLinecap="round"
                />
              );
            })}
            {/* プログレスアーク（グラデーション） */}
            <defs>
              <linearGradient id="arcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#a855f7" />
                <stop offset="100%" stopColor="#6366f1" />
              </linearGradient>
            </defs>
            <circle
              cx={150}
              cy={150}
              r={RING_R}
              fill="none"
              stroke="url(#arcGrad)"
              strokeWidth={RING_STROKE}
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              /* 12時方向を起点にする */
              transform="rotate(-90 150 150)"
              style={{ transition: isRunning ? "none" : "stroke-dashoffset 0.4s ease" }}
            />
            {/* 先端のグロードット */}
            {displayTime > 0 && (() => {
              const angle = ((displayTime / 1000) % 60 / 60) * 2 * Math.PI - Math.PI / 2;
              return (
                <circle
                  cx={150 + RING_R * Math.cos(angle)}
                  cy={150 + RING_R * Math.sin(angle)}
                  r={RING_STROKE / 2 + 1}
                  fill="#a855f7"
                  style={{ filter: "drop-shadow(0 0 6px #a855f7)" }}
                />
              );
            })()}
          </svg>

          {/* リング中央の時刻表示 */}
          <div
            className={`absolute flex flex-col items-center select-none ${isRunning ? "time-running" : ""}`}
            aria-live="polite"
          >
            {/* 分：秒 */}
            <div className="flex items-end gap-1">
              <span className="text-6xl font-bold tabular-nums leading-none" style={{ fontVariantNumeric: "tabular-nums" }}>
                {mm}
              </span>
              <span className="text-4xl font-light text-white/40 mb-1">:</span>
              <span className="text-6xl font-bold tabular-nums leading-none">
                {ss}
              </span>
            </div>
            {/* センチ秒 */}
            <div className="mt-2 text-2xl font-mono text-white/40 tabular-nums">
              .{cc}
            </div>
            {/* ステータスラベル */}
            <div className="mt-3 text-xs uppercase tracking-widest font-medium"
              style={{ color: isRunning ? "#a855f7" : "rgba(255,255,255,0.2)" }}>
              {isRunning ? "● running" : displayTime > 0 ? "paused" : "ready"}
            </div>
          </div>
        </div>

        {/* ===== ボタン群 ===== */}
        <div className="flex w-full gap-3">
          {/* Lapボタン */}
          <button
            onClick={handleLap}
            disabled={!isRunning}
            className="btn-secondary flex-1 py-3.5 rounded-2xl text-sm font-semibold text-white/70 active:scale-95"
            aria-label="ラップを記録"
          >
            Lap
          </button>

          {/* Start / Stop ボタン（メイン） */}
          <button
            onClick={handleStartStop}
            className={`${isRunning ? "btn-stop" : "btn-primary"} flex-[1.5] py-3.5 rounded-2xl text-sm font-bold text-white active:scale-95`}
            aria-label={isRunning ? "停止" : "開始"}
          >
            {isRunning ? "Stop" : "Start"}
          </button>

          {/* Resetボタン */}
          <button
            onClick={handleReset}
            className="btn-secondary flex-1 py-3.5 rounded-2xl text-sm font-semibold text-white/70 active:scale-95"
            aria-label="リセット"
          >
            Reset
          </button>
        </div>
      </div>

      {/* ===== ラップリスト ===== */}
      {laps.length > 0 && (
        <div className="glass-card relative z-10 w-full max-w-sm mt-4 rounded-3xl px-6 py-5">
          {/* ラップヘッダー */}
          <div className="flex justify-between text-xs uppercase tracking-wider text-white/25 mb-3 px-1">
            <span className="w-8">#</span>
            <span>Split</span>
            <span>Total</span>
          </div>

          {/* ラップ行（スクロール可能） */}
          <ul className="lap-scroll overflow-y-auto space-y-1" style={{ maxHeight: "220px" }}>
            {laps.map((lap, index) => (
              <li
                key={lap.id}
                className="lap-card flex justify-between items-center px-3 py-2.5 rounded-xl text-sm font-mono"
                style={{
                  /* 最新ラップをハイライト */
                  background: index === 0
                    ? "rgba(168, 85, 247, 0.12)"
                    : "rgba(255,255,255,0.03)",
                  borderLeft: index === 0
                    ? "2px solid rgba(168, 85, 247, 0.6)"
                    : "2px solid transparent",
                  color: index === 0 ? "#d8b4fe" : "rgba(255,255,255,0.5)",
                }}
              >
                <span className="w-8 text-white/30">#{lap.id}</span>
                <span>{formatFlat(lap.split)}</span>
                <span className={index === 0 ? "text-white/80" : ""}>{formatFlat(lap.time)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ===== フッター ===== */}
      <p className="relative z-10 mt-8 text-xs text-white/15 tracking-widest uppercase">
        Precision Stopwatch
      </p>
    </main>
  );
}
