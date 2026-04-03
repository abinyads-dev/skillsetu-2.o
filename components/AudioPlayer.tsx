'use client';

import { useState, useRef, useEffect } from 'react';
import { Play, Pause, Volume2 } from 'lucide-react';

interface AudioPlayerProps {
  audioUrl?: string;
  title?: string;
  description?: string;
}

export function AudioPlayer({ audioUrl, title = 'Tamil Vocational Lesson', description = 'Translated learning audio with adaptive pacing and voice clarity.' }: AudioPlayerProps) {
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loading, setLoading] = useState(false);
  const [waveformData, setWaveformData] = useState<number[]>(Array(40).fill(0.3));
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      
      // Generate animated waveform based on time
      const newWaveform = Array(40).fill(0).map(() => {
        return 0.15 + Math.random() * (playing ? 0.6 : 0.3);
      });
      setWaveformData(newWaveform);
    };

    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
      setLoading(false);
    };

    const handleEnded = () => {
      setPlaying(false);
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [playing]);

  const handlePlayPause = async () => {
    if (!audioRef.current) return;

    try {
      if (playing) {
        audioRef.current.pause();
        setPlaying(false);
      } else {
        setLoading(true);
        await audioRef.current.play();
        setPlaying(true);
      }
    } catch (error) {
      console.error('Error playing audio:', error);
      setLoading(false);
    }
  };

  const formatTime = (time: number) => {
    if (!time || isNaN(time)) return '00:00';
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  };

  return (
    <div className="glass-panel rounded-[2rem] border border-white/10 p-6 shadow-soft">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.28em] text-slate-400">Audio Output</p>
          <h3 className="mt-2 text-2xl font-semibold text-white">{title}</h3>
          <p className="mt-2 text-sm text-slate-300">{description}</p>
        </div>
        <div className="rounded-full bg-white/10 p-4 text-cyan-300 shadow-glow">
          <Volume2 className="h-5 w-5" />
        </div>
      </div>

      <audio ref={audioRef} src={audioUrl} crossOrigin="anonymous" />

      <div className="mt-7 rounded-[1.8rem] bg-slate-950/80 p-5">
        <div className="flex items-end justify-center gap-1 h-16">
          {waveformData.map((height, i) => (
            <div
              key={i}
              className="flex-1 bg-gradient-to-t from-cyan-400 to-violet-500 rounded-full transition-all duration-75"
              style={{
                height: `${height * 100}%`,
                opacity: playing ? 0.8 : 0.5,
              }}
            />
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between gap-3 text-sm text-slate-300">
          <span>{formatTime(currentTime)} / {formatTime(duration)}</span>
          <button
            type="button"
            onClick={handlePlayPause}
            disabled={loading || !audioUrl}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 px-4 py-2 text-white shadow-glow disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            {loading ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            ) : playing ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4" />
            )}
            {loading ? 'Loading…' : playing ? 'Pause' : 'Play'}
          </button>
        </div>
      </div>
    </div>
  );
}
