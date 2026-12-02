import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { calculateLeaderboard, formatMissionLabel } from '../utils/ranking';
import SpectatorTimerLane from './SpectatorTimerLane';
import ConfettiBurst from './ConfettiBurst';

export default function SpectatorView({
  activeTab,
  participants,
  matchStatus,
  eventConfig,
  timers = {},
  serverClockOffset = 0,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);

  const prevMatchStatusRef = useRef(matchStatus);
  const prevTabRef = useRef(activeTab);
  const cardRefs = useRef({});
  const prevPositionsRef = useRef({});

  // Trigger confetti otomatis saat pertandingan baru selesai
  useEffect(() => {
    if (prevTabRef.current !== activeTab) {
      prevTabRef.current = activeTab;
      prevMatchStatusRef.current = matchStatus;
      prevPositionsRef.current = {};
      return;
    }

    if (prevMatchStatusRef.current !== 'selesai' && matchStatus === 'selesai') {
      setConfettiKey((k) => k + 1);
    }
    prevMatchStatusRef.current = matchStatus;
  }, [matchStatus, activeTab]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(
        Boolean(document.fullscreenElement || document.webkitFullscreenElement)
      );
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      const fsElement =
        document.fullscreenElement || document.webkitFullscreenElement;
      if (!fsElement) {
        const target = document.documentElement;
        if (target.requestFullscreen) {
          await target.requestFullscreen();
        } else if (target.webkitRequestFullscreen) {
          await target.webkitRequestFullscreen();
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        await document.webkitExitFullscreen();
      }
    } catch (err) {
      console.error('Fullscreen toggle error:', err);
    }
  };

  const rankedData = calculateLeaderboard(participants);
  const filteredData = rankedData.filter(
    (item) =>
      item.team.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.participantId || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  // FLIP Animation: animasikan pergeseran kartu saat urutan peringkat berubah
  useLayoutEffect(() => {
    const newPositions = {};
    const movedNodes = [];

    filteredData.forEach((row) => {
      const node = cardRefs.current[row.id];
      if (!node) return;
      const rect = node.getBoundingClientRect();
      newPositions[row.id] = rect.top;

      const prevTop = prevPositionsRef.current[row.id];
      if (prevTop !== undefined && Math.abs(prevTop - rect.top) > 1) {
        const deltaY = prevTop - rect.top;
        node.style.transition = 'none';
        node.style.transform = `translateY(${deltaY}px)`;
        movedNodes.push(node);
      }
    });

    if (movedNodes.length > 0) {
      // Force reflow agar browser mencatat posisi awal sebelum transisi
      movedNodes[0].getBoundingClientRect();
      requestAnimationFrame(() => {
        movedNodes.forEach((node) => {
          node.style.transition = 'transform 550ms cubic-bezier(0.22, 1, 0.36, 1)';
          node.style.transform = '';
        });
      });
    }

    prevPositionsRef.current = newPositions;
  }, [filteredData]);

  const boardTitle = activeTab === 'lb1' ? 'LEADERBOARD 1' : 'LEADERBOARD 2';

  const getStatusBadge = (status) => {
    if (status === 'Pemenang') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
          <i className="fa-solid fa-crown text-amber-500"></i> Pemenang
        </span>
      );
    }
    if (status === 'Lolos') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
          <i className="fa-solid fa-circle-check text-emerald-600 dark:text-emerald-400"></i> Lolos
        </span>
      );
    }
    if (status === 'Belum Full Misi') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
          <i className="fa-solid fa-hourglass-half text-amber-500"></i> Belum Full Misi
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
        <i className="fa-solid fa-circle-xmark text-rose-500 dark:text-rose-400"></i> Gugur
      </span>
    );
  };

  const getRankBadge = (rank) => {
    if (rank === 1) {
      return {
        badge: 'bg-yellow-400 text-yellow-900 shadow-md ring-2 ring-yellow-300',
        row: 'bg-gradient-to-r from-yellow-50/90 to-white dark:from-yellow-950/40 dark:to-slate-900 border-yellow-300 dark:border-yellow-700/60 text-yellow-950 dark:text-yellow-100 font-bold shadow-sm',
        medal: <i className="fa-solid fa-medal text-yellow-500 ml-1.5 text-base" title="Juara 1"></i>,
      };
    }
    if (rank === 2) {
      return {
        badge: 'bg-slate-300 text-slate-800 shadow ring-2 ring-slate-200',
        row: 'bg-gradient-to-r from-slate-100/80 to-white dark:from-slate-800/80 dark:to-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-semibold',
        medal: <i className="fa-solid fa-medal text-slate-400 ml-1.5 text-base" title="Juara 2"></i>,
      };
    }
    if (rank === 3) {
      return {
        badge: 'bg-amber-600 text-white shadow ring-2 ring-amber-400/50',
        row: 'bg-gradient-to-r from-orange-50/80 to-white dark:from-orange-950/40 dark:to-slate-900 border-orange-200 dark:border-orange-800/60 text-amber-950 dark:text-amber-100 font-semibold',
        medal: <i className="fa-solid fa-medal text-amber-600 ml-1.5 text-base" title="Juara 3"></i>,
      };
    }
    return {
      badge: 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300',
      row: 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-200',
      medal: null,
    };
  };

  const renderMatchBanner = () => {
    if (matchStatus === 'selesai') {
      return (
        <div className="w-full max-w-5xl mb-5 bg-emerald-600 text-white px-5 py-3.5 rounded-xl shadow-md flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center">
              <i className="fa-solid fa-flag-checkered text-lg"></i>
            </div>
            <div>
              <h4 className="font-bold text-sm sm:text-base">
                Pertandingan Telah Selesai — Peringkat Akhir Resmi Terkunci
              </h4>
              <p className="text-xs text-emerald-100">
                Peringkat telah dihitung otomatis berdasarkan waktu tercepat.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfettiKey((k) => k + 1)}
              title="Putar ulang animasi perayaan"
              className="text-xs font-bold bg-white/20 hover:bg-white/30 text-white px-2.5 py-1 rounded-full transition-colors flex items-center gap-1"
            >
              <i className="fa-solid fa-sparkles"></i> Rayakan
            </button>
            <span className="text-xs font-extrabold uppercase tracking-wider bg-white text-emerald-800 px-3 py-1 rounded-full">
              FINAL RESULT
            </span>
          </div>
        </div>
      );
    }

    if (matchStatus === 'jeda') {
      return (
        <div className="w-full max-w-5xl mb-5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-300 px-5 py-3 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            <i className="fa-solid fa-circle-pause text-amber-500 text-lg"></i>
            <span>Pertandingan sedang dijeda sementara oleh panitia.</span>
          </div>
          <span className="text-xs bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-200 px-2.5 py-0.5 rounded-full font-bold">
            PAUSED
          </span>
        </div>
      );
    }

    if (matchStatus === 'belum_mulai') {
      return (
        <div className="w-full max-w-5xl mb-5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 px-5 py-3 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-sm font-medium">
            <i className="fa-solid fa-clock text-slate-400"></i>
            <span>Pertandingan belum dimulai. Menunggu aba-aba dari Admin/Panitia.</span>
          </div>
          <span className="text-xs bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 px-2.5 py-0.5 rounded-full font-bold">
            STANDBY
          </span>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="flex flex-col items-center justify-start pt-2 w-full animate-fade-in pb-10">
      <ConfettiBurst triggerKey={confettiKey} />
      {/* Header Title */}
      <div className="flex items-center gap-3 mb-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">
            Papan Peringkat Kelompok Praktikum
          </h2>
        </div>
      </div>

      {renderMatchBanner()}

      {/* Live Timer Section (Sinkron Real-time dengan Admin per Leaderboard) */}
      <div className="w-full max-w-7xl mb-8">
        <div className="flex items-center justify-between mb-3 px-1">
          <div className="flex items-center gap-2">
            <h3 className="text-sm sm:text-base font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wide">
              Timer Live — {boardTitle}
            </h3>
          </div>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Waktu Persiapan &amp; Pertandingan
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SpectatorTimerLane
            key={`${activeTab}-A`}
            laneLabel="Lajur A"
            accentColor="bg-blue-500"
            syncedTimer={timers.A}
            serverClockOffset={serverClockOffset}
            matchStatus={matchStatus}
          />
          <SpectatorTimerLane
            key={`${activeTab}-B`}
            laneLabel="Lajur B"
            accentColor="bg-purple-500"
            syncedTimer={timers.B}
            serverClockOffset={serverClockOffset}
            matchStatus={matchStatus}
          />
        </div>
      </div>

      {/* Main Leaderboard Card Box */}
      <div
        className={`w-full ${
          isFullscreen ? 'max-w-7xl' : 'max-w-5xl'
        } bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-indigo-100 dark:border-slate-800 flex flex-col relative overflow-hidden card-hover transition-all`}
      >
        {/* Card Header */}
        <div className="bg-indigo-50 dark:bg-slate-800/80 border-b border-indigo-100 dark:border-slate-700 px-6 py-4 flex flex-wrap justify-between items-center gap-3">
          <div className="flex items-center gap-3">
            <span className="font-bold text-indigo-900 dark:text-indigo-300 uppercase tracking-wider text-sm">
              {boardTitle}
            </span>
            {matchStatus === 'selesai' ? (
              <span className="text-xs bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 px-2.5 py-1 rounded-full font-bold flex items-center gap-1">
                <i className="fa-solid fa-lock text-[10px]"></i> DATA TERKUNCI
              </span>
            ) : (
              <span className="text-xs bg-indigo-200 dark:bg-indigo-900/70 text-indigo-800 dark:text-indigo-300 px-2.5 py-1 rounded-full font-bold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400 animate-ping"></span>
                LIVE UPDATE
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Search Box */}
            <div className="relative">
              <i className="fa-solid fa-magnifying-glass text-slate-400 text-xs absolute left-3 top-2.5"></i>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari ID / Nama Tim..."
                className="pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-indigo-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>

            {/* Fullscreen Toggle Button */}
            <button
              type="button"
              onClick={toggleFullscreen}
              title={isFullscreen ? 'Keluar dari Mode Layar Penuh (Esc)' : 'Tampilkan Layar Penuh (Fullscreen)'}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all flex items-center gap-1.5 shadow-xs ${
                isFullscreen
                  ? 'bg-indigo-600 text-white border-indigo-600 hover:bg-indigo-700'
                  : 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-slate-700 hover:bg-indigo-100 dark:hover:bg-slate-700'
              }`}
            >
              <i className={`fa-solid ${isFullscreen ? 'fa-compress' : 'fa-expand'}`}></i>
              <span className="hidden sm:inline">
                {isFullscreen ? 'Keluar Fullscreen' : 'Fullscreen'}
              </span>
            </button>
          </div>
        </div>

        {/* Ranking Content (Tampilan Kartu) */}
        <div
          className={`w-full min-h-[320px] ${
            isFullscreen ? 'max-h-none' : 'max-h-[540px]'
          } overflow-y-auto p-4`}
        >
          {filteredData.length === 0 ? (
            <div className="p-12 text-center text-slate-400 italic flex flex-col items-center gap-2">
              <i className="fa-solid fa-clipboard-list text-3xl text-slate-300 dark:text-slate-600"></i>
              <span>Belum ada data peserta untuk papan peringkat ini...</span>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {filteredData.map((row) => {
                const style = getRankBadge(row.rank);
                return (
                  <div
                    key={row.id}
                    ref={(el) => {
                      if (el) {
                        cardRefs.current[row.id] = el;
                      } else {
                        delete cardRefs.current[row.id];
                      }
                    }}
                    className={`flex flex-wrap justify-between items-center p-4 rounded-xl border gap-3 rank-card-interactive ${
                      row.rank === 1 ? 'rank-first-card' : ''
                    } ${style.row}`}
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg ${style.badge}`}
                      >
                        {row.rank}
                      </div>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded">
                            {row.participantId}
                          </span>
                          <span className="text-base tracking-wide flex items-center">
                            {row.team} {style.medal}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <span className="block text-[10px] uppercase text-slate-400 font-bold">
                          Jumlah Misi
                        </span>
                        <span className="font-bold text-base text-indigo-600 dark:text-indigo-400">
                          {formatMissionLabel(row.completedMissions ?? 0)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="block text-[10px] uppercase text-slate-400 font-bold">
                          Waktu
                        </span>
                        <span className="font-digital text-xl text-slate-700 dark:text-slate-200">
                          {row.timeStr}
                        </span>
                      </div>
                      {getStatusBadge(row.status)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Action */}
        <div className="bg-slate-50 dark:bg-slate-800/70 border-t border-slate-100 dark:border-slate-800 px-6 py-4 flex flex-wrap justify-between items-center gap-3">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <i className="fa-solid fa-circle-info text-indigo-500 dark:text-indigo-400"></i>
            <span>
              Total Peserta: <b>{rankedData.length} Tim</b> • Syarat Peringkat Utama: <b>Full 8 Misi</b> + Waktu Tercepat
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
