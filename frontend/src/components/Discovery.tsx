import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { EventDto } from '../api/types';
import { formatCategory, formatPrice, formatDateTime, seatsLabel } from '../lib/format';
import { useEventStarted } from '../hooks/useEventStarted';
import { Dialog } from './Dialog';
import './discovery.css';

function Artwork({ event }: { event: EventDto }) {
  const seed = Array.from(event.id).reduce((n, c) => (31 * n + c.charCodeAt(0)) >>> 0, 0);
  const phase = seed % 41;
  return (
    <svg
      data-art={event.category}
      viewBox="0 0 400 200"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {Array.from({ length: 32 }, (_, i) => {
        const height = 25 + 125 * Math.abs(Math.sin(i * 0.25 + phase) * Math.cos(i * 0.07 + phase));
        const props = { style: { animationDelay: -i * 0.12 + 's' } };
        switch (event.category) {
          case 'SPORTS':
            return (
              <ellipse
                key={i}
                {...props}
                cx={240 + phase}
                cy="200"
                rx={40 + i * 11}
                ry={12 + i * 6}
                stroke="#a5ffc9"
                fill="none"
                strokeWidth={i % 6 === 0 ? 4 : 1}
              />
            );
          case 'THEATRE':
            return (
              <path
                key={i}
                {...props}
                d={`M${200 + phase} 220 L${i * 24 - 180} 0 h14 Z`}
                fill="#ffb277"
                opacity={height / 230}
              />
            );
          case 'CONFERENCE':
            return (
              <rect
                key={i}
                {...props}
                x={i * 12 - 90}
                y={20 + height / 2}
                width="80"
                height="80"
                transform="skewX(30)"
                fill="none"
                stroke="#8aeaff"
              />
            );
          default:
            return (
              <rect
                key={i}
                {...props}
                x={i * 13}
                y={100 - height / 2}
                width="8"
                height={height}
                rx="4"
                fill={`hsl(${265 + i * 4} 95% 63%)`}
              />
            );
        }
      })}
    </svg>
  );
}

export function Poster({ event }: { event: EventDto }) {
  const [failed, setFailed] = useState(false);
  const sample = /^b14722ec-60c7-41cb-850e-0000000000(0[1-9]|1\d|20)$/.exec(event.id);
  return sample && !failed ? (
    <img alt="" loading="lazy" src={`/posters/${Number(sample[1])}.webp`} onError={() => setFailed(true)} />
  ) : (
    <Artwork event={event} />
  );
}

function pick(event: EventDto) {
  document
    .getElementById('event-' + event.id)
    ?.querySelector<HTMLElement>('select,input')
    ?.focus();
}

export function Details({ event, hero = false }: { event: EventDto; hero?: boolean }) {
  const [open, setOpen] = useState(false);
  const started = useEventStarted(event.startsAt);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };
  return (
    <>
      <button ref={trigger} className={hero ? 'feature-action' : 'detail-link'} onClick={() => setOpen(true)}>
        {hero ? (
          <>
            <span aria-hidden="true">▷ </span>Watch preview
          </>
        ) : (
          'View details'
        )}
      </button>
      {open &&
        createPortal(
          <Dialog title={event.name} onClose={close}>
            <div className="preview-stage">
              <Artwork event={event} />
              <strong>Animated preview · {formatCategory(event.category)}</strong>
            </div>
            <p className="mt-4">{event.venue}</p>
            <p>{formatDateTime(event.startsAt)}</p>
            <p className="my-3">
              {formatPrice(event.price)} · {started ? 'Booking closed' : seatsLabel(event.seatsAvailable)}
            </p>
            {!started && event.seatsAvailable > 0 && (
              <button
                autoFocus
                className="feature-action primary"
                onClick={() => {
                  close();
                  pick(event);
                }}
              >
                Book tickets
              </button>
            )}
          </Dialog>,
          document.body,
        )}
    </>
  );
}

export function Featured({ events }: { events: EventDto[] }) {
  const [index, change] = useState(0);
  const [paused, pause] = useState(
    () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  );
  const [hover, setHover] = useState(false);
  const [focused, setFocused] = useState(false);
  const count = events.length;
  const event = events[index % count];
  const started = useEventStarted(event.startsAt);
  useEffect(() => {
    if (paused || hover || focused || count < 2) return;
    const timer = setInterval(() => change((i) => (i + 1) % count), 8000);
    return () => clearInterval(timer);
  }, [paused, hover, focused, count]);
  return (
    <section
      aria-label="Featured events"
      className="feature"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) =>
        setFocused(e.currentTarget.contains(e.relatedTarget) || !!e.relatedTarget?.closest?.('[role=dialog]'))
      }
    >
      <Poster key={event.id} event={event} />
      <div className="feature-copy">
        <span className="ah-kicker">Featured {formatCategory(event.category)}</span>
        <strong>{event.name}</strong>
        <p>
          {event.venue} · {formatPrice(event.price)}
        </p>
        <p>{formatDateTime(event.startsAt)}</p>
        <div className="flex flex-wrap gap-2 mt-5">
          {!started && event.seatsAvailable > 0 ? (
            <button className="feature-action primary" onClick={() => pick(event)}>
              Book tickets
            </button>
          ) : (
            <span>{started ? 'Booking closed' : 'Sold out'}</span>
          )}
          <Details key={event.id} event={event} hero />
        </div>
      </div>
      {count > 1 && (
        <div className="feature-controls">
          <button aria-label={paused ? 'Resume rotation' : 'Pause rotation'} onClick={() => pause(!paused)}>
            {paused ? '▷' : 'Ⅱ'}
          </button>
          <button aria-label="Previous event" onClick={() => change((index + count - 1) % count)}>
            ‹
          </button>
          <span>
            {(index % count) + 1} / {count}
          </span>
          <button aria-label="Next event" onClick={() => change((index + 1) % count)}>
            ›
          </button>
        </div>
      )}
    </section>
  );
}
