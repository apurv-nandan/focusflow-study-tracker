import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useSettings } from '@/context/SettingsContext';
import { soundEngine } from '@/services/soundEngine';
import { AmbientSoundId } from '@/types';

interface AmbientSoundContextValue {
  isPlaying: boolean;
  selectedSound: AmbientSoundId;
  volume: number;
  loop: boolean;
  togglePlay: () => void;
  selectSound: (sound: AmbientSoundId, autoPlay?: boolean) => void;
  setVolume: (volume: number) => void;
  setLoop: (loop: boolean) => void;
}

const AmbientSoundContext = createContext<AmbientSoundContextValue | undefined>(undefined);

export const AmbientSoundProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings, updateSettings } = useSettings();
  const [isPlaying, setIsPlaying] = useState(false);

  const selectedSound = settings.selectedSound;
  const volume = settings.soundVolume;
  const loop = settings.soundLoop;

  useEffect(() => {
    soundEngine.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    return () => {
      soundEngine.stop();
    };
  }, []);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      soundEngine.stop();
      setIsPlaying(false);
    } else {
      soundEngine.play(selectedSound, volume, loop, () => setIsPlaying(false));
      setIsPlaying(true);
    }
  }, [isPlaying, loop, selectedSound, volume]);

  const selectSound = useCallback(
    (sound: AmbientSoundId, autoPlay = true) => {
      updateSettings({ selectedSound: sound });
      if (isPlaying || autoPlay) {
        soundEngine.play(sound, volume, loop, () => setIsPlaying(false));
        setIsPlaying(true);
      }
    },
    [isPlaying, loop, updateSettings, volume]
  );

  const setVolume = useCallback(
    (nextVolume: number) => {
      updateSettings({ soundVolume: nextVolume });
      soundEngine.setVolume(nextVolume);
    },
    [updateSettings]
  );

  const setLoop = useCallback(
    (nextLoop: boolean) => {
      updateSettings({ soundLoop: nextLoop });
      if (isPlaying) {
        soundEngine.play(selectedSound, volume, nextLoop, () => setIsPlaying(false));
      }
    },
    [isPlaying, selectedSound, updateSettings, volume]
  );

  const value = useMemo(
    () => ({
      isPlaying,
      selectedSound,
      volume,
      loop,
      togglePlay,
      selectSound,
      setVolume,
      setLoop,
    }),
    [isPlaying, selectedSound, volume, loop, togglePlay, selectSound, setVolume, setLoop]
  );

  return <AmbientSoundContext.Provider value={value}>{children}</AmbientSoundContext.Provider>;
};

export const useAmbientSound = (): AmbientSoundContextValue => {
  const ctx = useContext(AmbientSoundContext);
  if (!ctx) throw new Error('useAmbientSound must be used inside AmbientSoundProvider');
  return ctx;
};
