"use client";

import { useState, useRef, useCallback, useEffect } from "react";

/* ラップタイムの型定義 */
interface Lap {
  id: number;
  time: number; // ラップ時点の累積時間 (ms)
  split: number; // 前ラップからの差分 (ms)
}

/* ミリ秒を MM:SS.cc 形式にフォーマット */
function formatTime(ms: number): string {
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const centiseconds = Math.floor((ms % 1000) / 10);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(centiseconds).padStart(2, "0")}`;
}

export default function StopwatchPage() {
  const [isRunning, setIsRunning] = useState(false);
  const [displayTime, setDisplayTime] = useState(0); // 表示用の経過時間 (ms)
  const [laps, setLaps] = useState<Lap[]>([]);

  /* タイマーの内部状態をRefで管理（再レンダリングに依存しない） */
  const startTimeRef = useRef<number>(0); // 最後に開始した時刻
  const accumulatedRef = useRef<number>(0); // 停止中に蓄積した時間
  const rafRef = useRef<number>(0); // requestAnimationFrameのID
  const lapCounterRef = useRef<number>(0); // ラップIDの採番

  /* アニメーションフレームごとに表示時間を更新 */
  const tick = useCallback(() => {
    setDisplayTime(accumulatedRef.current + (Date.now() - startTimeRef.current));
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  /* スタート / ストップ切り替え */
  const handleStartStop = useCallback(() => {
    if (isRunning) {
      // 停止：蓄積時間を更新してアニメーション停止
      cancelAnimationFrame(rafRef.current);
      accumulatedRef.current += Date.now() - startTimeRef.current;
      setIsRunning(false);
    } else {
      // 開始：現在時刻を記録してアニメーション開始
      startTimeRef.current = Date.now();
      rafRef.current = requestAnimationFrame(tick);
      setIsRunning(true);
    }
  }, [isRunning, tick]);

  /* リセット：全状態を初期化 */
  const handleReset = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    accumulatedRef.current = 0;
    lapCounterRef.current = 0;
    setDisplayTime(0);
    setLaps([]);
    setIsRunning(false);
  }, []);

  /* ラップ記録：現在時刻とスプリット時間を保存（最大10件） */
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
      // 最新ラップを先頭に追加し、最大10件に制限
      return [newLap, ...prev].slice(0, 10);
    });
  }, [isRunning]);

  /* アンマウント時にアニメーションフレームをクリーンアップ */
  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  return (
    <main
      className="min-h-screen flex flex-col items-center justify-center px-4 py-12"
      style={{ backgroundColor: "#121212" }}
    >
      {/* ヘッダー：Spotifyロゴ風 */}
      <div className="mb-10 flex items-center gap-3">
        {/* Spotify風の緑の丸アイコン */}
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center"
          style={{ backgroundColor: "#1DB954" }}
        >
          <svg viewBox="0 0 24 24" className="w-6 h-6 fill-black">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 13.5v-7l6 3.5-6 3.5z" />
          </svg>
        </div>
        <span
          className="text-xl font-bold tracking-widest uppercase"
          style={{ color: "#B3B3B3", letterSpacing: "0.3em" }}
        >
          Stopwatch
        </span>
      </div>

      {/* メインカード */}
      <div
        className="w-full max-w-md rounded-2xl p-8 flex flex-col items-center gap-8"
        style={{ backgroundColor: "#181818" }}
      >
        {/* 時間表示 */}
        <div
          className="text-7xl font-mono font-bold tracking-tight select-none"
          style={{ color: "#FFFFFF", fontVariantNumeric: "tabular-nums" }}
          aria-live="polite"
          aria-label={`経過時間: ${formatTime(displayTime)}`}
        >
          {formatTime(displayTime)}
        </div>

        {/* ボタン群 */}
        <div className="flex gap-4 w-full justify-center">
          {/* ラップボタン：停止中はグレーアウト */}
          <button
            onClick={handleLap}
            disabled={!isRunning}
            className="flex-1 py-3 rounded-full font-semibold text-sm uppercase tracking-wider transition-all duration-150"
            style={{
              backgroundColor: isRunning ? "#282828" : "#181818",
              color: isRunning ? "#FFFFFF" : "#535353",
              border: `1px solid ${isRunning ? "#535353" : "#282828"}`,
              cursor: isRunning ? "pointer" : "not-allowed",
            }}
          >
            Lap
          </button>

          {/* スタート / ストップボタン */}
          <button
            onClick={handleStartStop}
            className="flex-1 py-3 rounded-full font-bold text-sm uppercase tracking-wider transition-all duration-150 active:scale-95"
            style={{
              backgroundColor: isRunning ? "#E91429" : "#1DB954",
              color: "#FFFFFF",
            }}
          >
            {isRunning ? "Stop" : "Start"}
          </button>

          {/* リセットボタン */}
          <button
            onClick={handleReset}
            className="flex-1 py-3 rounded-full font-semibold text-sm uppercase tracking-wider transition-all duration-150 active:scale-95"
            style={{
              backgroundColor: "#282828",
              color: "#B3B3B3",
              border: "1px solid #535353",
            }}
          >
            Reset
          </button>
        </div>

        {/* ラップ一覧 */}
        {laps.length > 0 && (
          <div className="w-full">
            {/* ラップテーブルのヘッダー */}
            <div
              className="flex justify-between text-xs uppercase tracking-wider mb-2 px-2"
              style={{ color: "#B3B3B3" }}
            >
              <span>#</span>
              <span>スプリット</span>
              <span>累積</span>
            </div>

            {/* ラップ一覧：スクロール可能・最大5件分の高さ */}
            <ul className="lap-list overflow-y-auto" style={{ maxHeight: "220px" }}>
              {laps.map((lap, index) => (
                <li
                  key={lap.id}
                  className="flex justify-between items-center py-3 px-2 text-sm"
                  style={{
                    // 最新ラップ（index=0）をSpotifyグリーンでハイライト
                    color: index === 0 ? "#1DB954" : "#B3B3B3",
                    borderTop: index > 0 ? "1px solid #282828" : "none",
                  }}
                >
                  <span className="font-mono w-8">#{lap.id}</span>
                  <span className="font-mono">{formatTime(lap.split)}</span>
                  <span className="font-mono">{formatTime(lap.time)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* フッター */}
      <p className="mt-8 text-xs" style={{ color: "#535353" }}>
        Spotify Style Stopwatch
      </p>
    </main>
  );
}
