import { useEffect, useRef, useState } from 'react';
import './cinema.css';

const filmUrl = '/assets/elsewhere-film.mp4';
const posterUrl = '/assets/elsewhere-film-poster.webp';
const timestamp = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export function Cinema({ progress, onReveal }: { progress: React.RefObject<HTMLElement | null>; onReveal: () => void }) {
  const player = useRef<HTMLVideoElement>(null);
  const playbackButton = useRef<HTMLButtonElement>(null);
  const [starting, setStarting] = useState(false);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    if (started && !progress.current?.inert) playbackButton.current?.focus({ preventScroll: true });
  }, [started, progress]);

  useEffect(() => {
    const section = progress.current;
    if (!section) return;
    const observer = new MutationObserver(() => {
      if (section.inert) player.current?.pause();
    });
    observer.observe(section, { attributeFilter: ['inert'] });
    const visibility = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < .25) player.current?.pause();
    }, { threshold: .25 });
    visibility.observe(section);
    return () => { observer.disconnect(); visibility.disconnect(); };
  }, [progress]);

  const play = async () => {
    const video = player.current;
    if (!video || starting) return;
    setStarting(true);
    setFailed(false);
    if (!video.getAttribute('src') || video.error) {
      video.src = filmUrl;
      video.load();
    }
    try {
      await video.play();
      if (progress.current?.inert) video.pause();
      setStarted(true);
    } catch {
      if (!progress.current?.inert) setFailed(true);
    } finally {
      setStarting(false);
    }
  };

  return <section ref={progress} id="cinema" className="cinema" aria-labelledby="cinema-title" inert>
    <figure className="cinema-scene">
      <div className="cinema-frame">
        <img className="cinema-frame-art" src="/assets/elsewhere-metal-frame.png" width="1672" height="941" alt="" />
        <div className="cinema-screen" data-revealed={started && !failed}>
          <video ref={player} poster={posterUrl} playsInline preload="none" disablePictureInPicture disableRemotePlayback muted={muted}
            aria-label="Beyond the Familiar" onError={() => setFailed(true)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
            onTimeUpdate={event => setPosition(event.currentTarget.currentTime)}
            onDurationChange={event => { if (Number.isFinite(event.currentTarget.duration)) setDuration(event.currentTarget.duration); }} />
          <div className="cinema-spoiler" aria-hidden="true"><img src={posterUrl} alt="" width="1120" height="630" /></div>
          {(!started || failed) && <button className="cinema-reveal" aria-label="Смотреть фильм Beyond the Familiar" aria-busy={starting}
            onClick={() => {
              void play();
              onReveal();
            }}>{starting ? 'Загрузка…' : failed ? 'Повторить' : 'Клик'}</button>}
          {started && !failed && <div className="cinema-controls" role="group" aria-label="Управление фильмом">
            <button ref={playbackButton} type="button" aria-label={playing ? 'Пауза' : 'Продолжить фильм'} onClick={() => {
              if (playing) player.current?.pause();
              else void play();
            }}>{playing ? 'Ⅱ' : '▶'}</button>
            <input type="range" min="0" max={duration || 1} step=".1" value={position} disabled={!duration} aria-label="Позиция фильма" aria-valuetext={timestamp(position)} onChange={event => {
              if (!player.current) return;
              player.current.currentTime = event.currentTarget.valueAsNumber;
              setPosition(event.currentTarget.valueAsNumber);
            }} />
            <span className="cinema-time" aria-hidden="true">{timestamp(position)} / {timestamp(duration)}</span>
            <button type="button" onClick={() => setMuted(!muted)}>{muted ? 'Включить звук' : 'Без звука'}</button>
          </div>}
        </div>
      </div>
      <figcaption className="cinema-caption">
        <h2 id="cinema-title">Beyond the Familiar</h2>
        <span lang="ru">Фильм ELSEWHERE <span aria-hidden="true">/</span> 00:47</span>
      </figcaption>
    </figure>
    {failed && <p className="cinema-error" role="status">Не удалось запустить фильм. Нажмите «Повторить».</p>}
  </section>;
}

