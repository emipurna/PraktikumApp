import React, { useState, useEffect, useRef } from 'react';
import { formatTimeMs, formatMissionLabel } from '../utils/ranking';

export default function SpectatorTimerLane({
  laneLabel = 'Lajur A',
  accentColor = 'bg-blue-500',
  syncedTimer = null,
  serverClockOffset = 0,
  matchStatus,
}) {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const intervalRef = useRef(null);
  const startTimeRef = useRef(0);

  const mode = syncedTimer?.mode === 'persiapan' ? 'persiapan' : 'pertandingan';
  const teamName = syncedTimer?.teamName || '';
  const completedMissions = syncedTimer?.completedMissions ?? 0;

  useEffect(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (!syncedTimer) {
      setIsRunning(false);
      setElapsedMs(0);
      return undefined;
    }

    const isFrozenOrPaused = matchStatus === 'selesai' || matchStatus === 'jeda';

    if (syncedTimer.isRunning && !isFrozenOrPaused) {
      const baseElapsed = syncedTimer.elapsedMs || 0;
      const startedAtServerMs = syncedTimer.startedAtMs || Date.now();
      const localStart = startedAtServerMs - serverClockOffset - baseElapsed;
      startTimeRef.current = localStart;
      setIsRunning(true);
      setElapsedMs(Math.max(0, Date.now() - localStart));

      intervalRef.current = setInterval(() => {
        setElapsedMs(Math.max(0, Date.now() - startTimeRef.current));
      }, 30);
    } else {
      setIsRunning(false);
      setElapsedMs(syncedTimer.elapsedMs || 0);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [
    syncedTimer?.isRunning,
    syncedTimer?.elapsedMs,
    syncedTimer?.startedAtMs,
    syncedTimer?.updatedAt,
    serverClockOffset,
    matchStatus,
  ]);

  const isPaused = !isRunning && elapsedMs > 0;

  const statusBadge = isRunning ? (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
      BERJALAN
    </span>
  ) : isPaused ? (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
      <span className="w-2 h-2 rounded-full bg-amber-500"></span>
      JEDA
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
      <span className="w-2 h-2 rounded-full bg-slate-400 dark:bg-slate-500"></span>
      STANDBY
    </span>
  );

  const isPrep = mode === 'persiapan';

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-800 p-6 flex flex-col gap-4 relative overflow-hidden transition-colors">
      <div className={`absolute top-0 left-0 w-full h-1 ${accentColor}`}></div>

      {/* Header Lajur */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
            {laneLabel}
          </span>
          {teamName ? (
            <span className="text-xs font-bold bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 px-2.5 py-0.5 rounded-full">
              {teamName}
            </span>
          ) : (
            <span className="text-xs italic text-slate-400 dark:text-slate-500">
              Menunggu kelompok...
            </span>
          )}
        </div>
        {statusBadge}
      </div>

      {/* Mode Indicator Bar */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-lg border ${
            isPrep
              ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
              : 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
          }`}
        >
          {isPrep ? 'Waktu Persiapan' : 'Waktu Pertandingan'}
        </span>

        {!isPrep && completedMissions > 0 && (
          <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
            <i className="fa-solid fa-list-check text-indigo-500 text-[11px]"></i>
            {formatMissionLabel(completedMissions)}
          </span>
        )}
      </div>

      {/* Digital Display */}
      <div className="bg-slate-950 rounded-xl h-36 flex flex-col items-center justify-center shadow-inner relative border-4 border-slate-800">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/30 rounded-lg pointer-events-none"></div>
        <div
          className={`font-digital text-4xl sm:text-5xl md:text-6xl tracking-wider ${
            isPrep
              ? 'text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.75)]'
              : 'text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.8)]'
          }`}
        >
          {formatTimeMs(elapsedMs)}
        </div>
        <span className="text-[11px] text-slate-400 font-mono mt-1 uppercase tracking-widest">
          {isPrep ? 'Mode Uji Coba / Persiapan' : 'Mode Kompetisi Resmi'}
        </span>
      </div>
    </div>
  );
}
