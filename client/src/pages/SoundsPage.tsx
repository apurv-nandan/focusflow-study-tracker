import { motion } from 'framer-motion';
import React from 'react';
import { FiPause, FiPlay, FiRepeat, FiVolume2 } from 'react-icons/fi';
import { useAmbientSound } from '@/context/AmbientSoundContext';
import { AMBIENT_SOUNDS } from '@/utils/constants';

const SoundsPage: React.FC = () => {
  const { isPlaying, selectedSound, volume, loop, togglePlay, selectSound, setVolume, setLoop } =
    useAmbientSound();

  const activeMeta = AMBIENT_SOUNDS.find((s) => s.id === selectedSound) ?? AMBIENT_SOUNDS[0];

  return (
    <div className="space-y-6">
      <div>
        <span className="bl-badge mb-1.5">Blue Lock // Flow Frequency</span>
        <h1 className="font-display text-2xl font-bold tracking-wide text-slate-900 uppercase dark:text-white">
          Ambient Soundscapes
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Offline-ready procedural audio synthesized in real time to deepen concentration.
        </p>
      </div>

      {/* Master Player Card */}
      <div className="apple-card flex flex-col justify-between gap-6 p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-2xl">
            {activeMeta.emoji}
          </div>
          <div>
            <p className="text-xs font-semibold tracking-wider text-accent uppercase">
              {isPlaying ? 'Now Playing' : 'Selected Sound'}
            </p>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {activeMeta.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{activeMeta.description}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2.5">
            <FiVolume2 className="h-4 w-4 text-slate-500" />
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              aria-label="Ambient volume"
              className="w-28 accent-accent sm:w-36"
            />
            <span className="w-9 text-right font-mono text-xs text-slate-500">
              {Math.round(volume * 100)}%
            </span>
          </div>

          <button
            type="button"
            onClick={() => setLoop(!loop)}
            className={`apple-btn-secondary py-2 text-xs ${
              loop ? 'border-accent/40 text-accent' : ''
            }`}
          >
            <FiRepeat className="h-3.5 w-3.5" />
            {loop ? 'Loop On' : 'Loop Off'}
          </button>

          <button type="button" onClick={togglePlay} className="apple-btn-primary px-5 py-2.5">
            {isPlaying ? <FiPause className="h-4 w-4" /> : <FiPlay className="h-4 w-4" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>
        </div>
      </div>

      {/* Sound Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {AMBIENT_SOUNDS.map((sound, idx) => {
          const isSelected = sound.id === selectedSound;
          return (
            <motion.button
              key={sound.id}
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              onClick={() => {
                if (isSelected) {
                  togglePlay();
                } else {
                  selectSound(sound.id, true);
                }
              }}
              className={`apple-card flex flex-col items-start p-5 text-left transition ${
                isSelected
                  ? 'border-accent ring-2 ring-accent/20'
                  : 'hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span className="text-2xl">{sound.emoji}</span>
                {isSelected && isPlaying && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                    Playing
                  </span>
                )}
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
                {sound.name}
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sound.description}</p>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};

export default SoundsPage;
