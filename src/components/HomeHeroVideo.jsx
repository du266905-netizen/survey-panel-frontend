import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage, withLanguage } from './LanguageContext';
import './HomeHero.css';

/* Homepage hero frame that plays a clip instead of holding a still.

   2026-11-29: the owner replaced both first-screen pictures with footage — the
   waterfront ("Every voice has its echo.") and the open book ("Beyond the
   obvious."). One component serves both so the geometry cannot drift.

   The clips are several MB, so they are not forced on everyone: phones,
   save-data connections and "reduce motion" readers get the poster frame.
   Every poster is a frame taken from its own clip, so the swap is invisible.
   The inactive frame is paused rather than left running behind the fade. */
export default function HomeHeroVideo({
  videoSrc,
  posterSrc,
  title = '',
  note = '',
  ctaLabel = 'Learn more',
  ctaTo = null,
  ctaHash = null,
  titleId,
  still = false,
  active = true,
}) {
  const { language } = useLanguage();
  const videoRef = useRef(null);
  const [useVideo, setUseVideo] = useState(false);

  useEffect(() => {
    if (still) { setUseVideo(false); return; }
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const narrow = window.matchMedia?.('(max-width: 900px)').matches;
    const saveData = navigator.connection?.saveData === true;
    setUseVideo(!reduce && !narrow && !saveData);
  }, [still]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (active && useVideo) el.play().catch(() => {});
    else el.pause();
  }, [active, useVideo]);

  return (
    <section className="home-hero home-hero--night" aria-labelledby={titleId}>
      {useVideo ? (
        <video
          ref={videoRef}
          className="home-hero-image"
          src={videoSrc}
          poster={posterSrc}
          muted
          loop
          playsInline
          preload={active ? 'auto' : 'metadata'}
          aria-hidden="true"
        />
      ) : (
        <img className="home-hero-image" src={posterSrc} alt="" decoding="async" />
      )}
      <div className="home-hero-scrim home-hero-scrim--night" aria-hidden="true" />
      <div className="home-hero-inner">
        <div className="home-hero-copy">
          <h1 className="home-hero-title" id={titleId}>{title}</h1>
          {note ? <p className="home-hero-note">{note}</p> : null}
        </div>
        {ctaHash ? (
          <a className="home-hero-cta" href={ctaHash}>{ctaLabel}</a>
        ) : (
          <Link className="home-hero-cta" to={withLanguage(ctaTo || '/about', language)}>{ctaLabel}</Link>
        )}
      </div>
    </section>
  );
}
