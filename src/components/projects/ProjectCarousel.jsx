import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { shouldIgnoreShortcut } from '../../navigation';

const useCarouselLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect;

function getTrackPosition(track) {
  const step = track.children[1].offsetLeft;
  return step ? Math.round(track.scrollLeft / step) : 0;
}

function goToSlide(track, position, behavior = 'instant') {
  track.scrollTo({ left: track.children[position].offsetLeft, behavior });
}

export default function ProjectCarousel({ id, title, itemLabel, className, slides, loop = false, autoAdvanceMs, empty }) {
  const count = slides.length;
  const canNavigate = count > 1;
  const wraps = loop && canNavigate;
  const trackId = id + '-slides';
  const trackRef = useRef(null);
  const target = useRef(null);
  const [active, setActive] = useState(0);
  const hasAutoplay = canNavigate && Boolean(autoAdvanceMs);
  const atStart = !wraps && active === 0;
  const atEnd = !wraps && active === count - 1;

  useCarouselLayout(() => {
    if (!canNavigate) return;
    const track = trackRef.current;
    goToSlide(track, wraps ? 1 : 0);
    setActive(0);

    function settle() {
      const position = getTrackPosition(track);
      const index = wraps ? (position + count - 1) % count : position;
      if (wraps && (position === 0 || position === count + 1)) {
        // La copia del extremo y la foto original se ven iguales al cambiar de posición.
        goToSlide(track, index + 1);
      }
      target.current = null;
      const focusedSlide = document.activeElement?.closest('.project-carousel-slide');
      if (focusedSlide?.parentElement === track && focusedSlide !== track.children[index + Number(wraps)]) {
        track.focus({ preventScroll: true });
      }
      setActive(index);
    }

    let timer;
    function scheduleSettle() {
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, 160);
    }

    const eventName = 'onscrollend' in track ? 'scrollend' : 'scroll';
    const handler = eventName === 'scrollend' ? settle : scheduleSettle;
    track.addEventListener(eventName, handler);
    return () => {
      track.removeEventListener(eventName, handler);
      window.clearTimeout(timer);
      target.current = null;
    };
  }, [canNavigate, count, wraps]);

  const move = useCallback(direction => {
    const track = trackRef.current;
    let position = target.current ?? getTrackPosition(track);
    if (wraps && (position === 0 || position === count + 1)) {
      position = position === 0 ? count : 1;
      goToSlide(track, position);
    }
    const next = position + direction;
    if (!track.children[next]) return;
    target.current = next;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    goToSlide(track, next, reducedMotion ? 'instant' : 'smooth');
  }, [count, wraps]);

  // Cada foto dispone del intervalo completo, también al avanzar manualmente.
  useEffect(() => {
    if (!hasAutoplay) return;
    const track = trackRef.current;
    const hover = window.matchMedia('(hover: hover)');
    let timer;

    const observer = new IntersectionObserver(([entry]) => {
      window.clearInterval(timer);
      if (!entry.isIntersecting) return;
      timer = window.setInterval(() => {
        if (document.hidden || target.current !== null || track.closest('[inert]')) return;
        if (track.matches(':focus-within') || (hover.matches && track.matches(':hover'))) return;
        move(1);
      }, autoAdvanceMs);
    });
    observer.observe(track);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, [active, autoAdvanceMs, hasAutoplay, move]);

  function handleKeyDown(event) {
    if (!canNavigate || shouldIgnoreShortcut(event)) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    }
  }

  function renderSlide(slide, index, copy) {
    const hidden = Boolean(copy) || index !== active;
    return (
      <div className="project-carousel-slide" key={copy || slide.key} data-carousel-copy={copy}
        role="group" aria-roledescription="diapositiva" aria-label={`${index + 1} de ${count}`}
        aria-hidden={hidden || undefined} inert={hidden ? '' : undefined}>
        {slide}
      </div>
    );
  }

  return (
    <section className={`project-carousel ${className}`} aria-labelledby={id} aria-roledescription={canNavigate ? 'carrusel' : undefined} onKeyDown={handleKeyDown}>
      <header className="project-carousel-heading">
        <h4 id={id}>{title}</h4>
        {canNavigate && (
          <div className="project-carousel-controls">
            <button type="button" aria-label={`${itemLabel} anterior`} aria-controls={trackId} aria-disabled={atStart || undefined} onClick={() => move(-1)}>
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <span className="project-carousel-position" role="status" aria-live={hasAutoplay ? 'off' : undefined}>{active + 1} de {count}</span>
            <button type="button" aria-label={`${itemLabel} siguiente`} aria-controls={trackId} aria-disabled={atEnd || undefined} onClick={() => move(1)}>
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </div>
        )}
      </header>
      {count ? (
        <div className="project-carousel-track" id={trackId} ref={trackRef} tabIndex={canNavigate ? 0 : undefined} aria-labelledby={id} role="group">
          {wraps && renderSlide(slides[count - 1], count - 1, 'before')}
          {slides.map((slide, index) => renderSlide(slide, index))}
          {wraps && renderSlide(slides[0], 0, 'after')}
        </div>
      ) : empty}
    </section>
  );
}
