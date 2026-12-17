'use client';

import type { Playback } from '@nexatech/shared';
import { Maximize, Pause, Play } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiRequestError } from '@/lib/api';
import { getPlayback, reportWatch } from '@/lib/lessons.client';
import { cn } from '@/lib/utils';

const SPEEDS = [1, 1.25, 1.5, 2, 0.75];
const REPORT_EVERY_MS = 15_000;

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

const chip =
  'min-h-9 cursor-pointer rounded-input border border-lineStrong bg-bg/60 px-2.5 text-xs font-semibold text-textSoft hover:text-text';

interface Props {
  slug: string;
  lessonId: string;
  title: string;
  hasVideo: boolean;
  /** Where the learner stopped last time. */
  resumeAt: number;
  /** Only enrolled learners have their progress saved. */
  saveProgress: boolean;
}

export function VideoPlayer({ slug, lessonId, title, hasVideo, resumeAt, saveProgress }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  // Where to start once the next source has loaded: the last position, or the saved one.
  const startAt = useRef(resumeAt);
  const keepPlaying = useRef(false);

  const [playback, setPlayback] = useState<Playback | null>(null);
  const [problem, setProblem] = useState<string | null>(hasVideo ? null : 'none');
  const [attempt, setAttempt] = useState(0);
  const [quality, setQuality] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);

  useEffect(() => {
    if (!hasVideo) return;
    let current = true;
    getPlayback(lessonId)
      .then((result) => {
        if (!current) return;
        setPlayback(result);
        setProblem(null);
      })
      .catch((error: unknown) => {
        if (!current) return;
        setProblem(
          error instanceof ApiRequestError && error.code === 'NOT_CONFIGURED'
            ? 'unavailable'
            : 'failed',
        );
      });
    return () => {
      current = false;
    };
  }, [lessonId, hasVideo, attempt]);

  const report = useCallback(() => {
    const element = video.current;
    if (!saveProgress || !element || element.currentTime < 1) return;
    // Progress is a convenience: a failed save is not worth interrupting the lesson for.
    void reportWatch(slug, lessonId, Math.floor(element.currentTime)).catch(() => undefined);
  }, [saveProgress, slug, lessonId]);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(report, REPORT_EVERY_MS);
    return () => clearInterval(timer);
  }, [playing, report]);

  const toggle = useCallback(() => {
    const element = video.current;
    if (!element) return;
    if (element.paused) void element.play().catch(() => undefined);
    else element.pause();
  }, []);

  const seekBy = useCallback((seconds: number) => {
    const element = video.current;
    if (element) element.currentTime = Math.max(0, element.currentTime + seconds);
  }, []);

  const fullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void stage.current?.requestFullscreen().catch(() => undefined);
  }, []);

  // Space or K plays, the arrow keys skip 5 seconds, F is full screen. Not while a control has focus.
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest('input, select, button') || event.metaKey || event.ctrlKey) return;
      const keys: Record<string, () => void> = {
        ' ': toggle,
        k: toggle,
        ArrowLeft: () => seekBy(-5),
        ArrowRight: () => seekBy(5),
        f: fullscreen,
      };
      const action = keys[event.key];
      if (!action) return;
      event.preventDefault();
      action();
    };
    element.addEventListener('keydown', onKey);
    return () => element.removeEventListener('keydown', onKey);
  }, [toggle, seekBy, fullscreen]);

  if (problem || !playback) {
    return (
      <div className="flex aspect-video flex-col items-center justify-center gap-3 rounded-panel border border-line bg-surface2 p-6 text-center">
        {problem === null ? (
          <p role="status" className="text-textMuted">
            Loading the video…
          </p>
        ) : (
          <>
            <p className="font-display text-lg font-semibold">
              {problem === 'none' && 'The video for this lesson is not ready yet'}
              {problem === 'unavailable' && 'Video is not available right now'}
              {problem === 'failed' && 'We could not load the video'}
            </p>
            <p className="max-w-[44ch] text-textMuted">
              {problem === 'none' &&
                'Read the notes below. Your instructor will add the video soon.'}
              {problem === 'unavailable' && 'Video streaming is not set up on this server yet.'}
              {problem === 'failed' && 'Check your connection and try again.'}
            </p>
            {problem === 'failed' && (
              <button
                type="button"
                className="min-h-11 cursor-pointer rounded-pill border border-lineStrong px-5 text-sm font-semibold text-textSoft hover:text-text"
                onClick={() => {
                  setProblem(null);
                  setAttempt((n) => n + 1);
                }}
              >
                Try again
              </button>
            )}
          </>
        )}
      </div>
    );
  }

  const source = playback.sources.find((s) => s.label === quality) ?? playback.sources[0];
  const played = duration > 0 ? (time / duration) * 100 : 0;

  return (
    <div
      ref={stage}
      className="group relative aspect-video overflow-hidden rounded-panel border border-line bg-bg"
    >
      {/* Captions are not supplied by the video host yet, so there is no <track> to add. */}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <video
        ref={video}
        key={source?.url}
        src={source?.url}
        aria-label={title}
        playsInline
        preload="metadata"
        className="size-full bg-black object-contain"
        onClick={toggle}
        onLoadedMetadata={(event) => {
          const element = event.currentTarget;
          setDuration(element.duration);
          // Pick up where the learner left off, unless they were nearly done.
          if (startAt.current > 5 && startAt.current < element.duration - 10) {
            element.currentTime = startAt.current;
          }
          element.playbackRate = speed;
          if (keepPlaying.current) void element.play().catch(() => undefined);
        }}
        onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => {
          setPlaying(false);
          report();
        }}
        onError={() => setProblem('failed')}
      />

      {!playing && (
        <button
          type="button"
          aria-label="Play video"
          onClick={toggle}
          className="absolute top-1/2 left-1/2 flex size-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-lime text-bg transition-transform hover:scale-105 focus-visible:ring-4 focus-visible:ring-violet/40 motion-reduce:hover:scale-100"
        >
          <Play aria-hidden className="size-8 translate-x-0.5 fill-current" />
        </button>
      )}

      {/* The scrim keeps the controls readable over any picture. */}
      <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-gradient-to-t from-bg/90 to-transparent px-4 pt-10 pb-3">
        <button
          type="button"
          aria-label={playing ? 'Pause' : 'Play'}
          onClick={toggle}
          className="flex size-9 shrink-0 cursor-pointer items-center justify-center text-text hover:text-lime"
        >
          {playing ? (
            <Pause aria-hidden className="size-5 fill-current" />
          ) : (
            <Play aria-hidden className="size-5 fill-current" />
          )}
        </button>
        <span className="w-10 shrink-0 font-mono text-xs text-textSoft tabular-nums">
          {clock(time)}
        </span>
        <input
          type="range"
          aria-label="Seek"
          aria-valuetext={`${clock(time)} of ${clock(duration)}`}
          min={0}
          max={duration || 0}
          step={1}
          value={Math.min(time, duration || 0)}
          onChange={(event) => {
            if (video.current) video.current.currentTime = Number(event.target.value);
          }}
          style={{
            background: `linear-gradient(to right, var(--color-lime) ${played}%, var(--color-lineStrong) ${played}%)`,
          }}
          className="h-1.5 min-w-0 flex-1 cursor-pointer appearance-none rounded-pill accent-lime"
        />
        <span className="w-10 shrink-0 text-right font-mono text-xs text-textSoft tabular-nums">
          {clock(duration)}
        </span>
        <button
          type="button"
          className={chip}
          aria-label={`Playback speed ${speed}x. Change speed`}
          onClick={() => {
            const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length] ?? 1;
            setSpeed(next);
            if (video.current) video.current.playbackRate = next;
          }}
        >
          {speed}x
        </button>
        {playback.sources.length > 1 && (
          <select
            aria-label="Video quality"
            value={source?.label}
            className={cn(chip, 'appearance-none pr-2.5')}
            onChange={(event) => {
              startAt.current = video.current?.currentTime ?? 0;
              keepPlaying.current = !video.current?.paused;
              setQuality(event.target.value);
            }}
          >
            {playback.sources.map((s) => (
              <option key={s.label} value={s.label}>
                {s.label}
              </option>
            ))}
          </select>
        )}
        <button
          type="button"
          aria-label="Full screen"
          onClick={fullscreen}
          className="flex size-9 shrink-0 cursor-pointer items-center justify-center text-textSoft hover:text-text"
        >
          <Maximize aria-hidden className="size-4.5" />
        </button>
      </div>
    </div>
  );
}
