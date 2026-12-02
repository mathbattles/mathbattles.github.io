import { EMOTES, EMOTE_COOLDOWN_MS } from '@mathbattles/sim';
import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../i18n';
import { drawEmote } from '../render/emotes';
import { ownedEmotes, profile } from '../store';
import { sound } from '../util';
import { Icon } from './Icons';

/** A small canvas showing one emote, sharp at any size. */
export function EmoteThumb({ id, size = 44 }: { id: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const dpr = Math.min(3, globalThis.devicePixelRatio || 1);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    const c = canvas.getContext('2d')!;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, size, size);
    drawEmote(c, id, size / 2, size / 2, size * 0.86, 300);
  }, [id, size]);
  return <canvas class="emote-thumb" ref={ref} style={{ width: `${size}px`, height: `${size}px` }} aria-hidden="true" />;
}

/** The Emote button and its wheel of owned emotes. Sending is limited to one every few seconds. */
export function EmoteButton({ onSend, disabled }: { onSend: (id: string) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const [coolUntil, setCoolUntil] = useState(0);
  const [now, setNow] = useState(Date.now());
  const root = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', away, true);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away, true);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  useEffect(() => {
    if (coolUntil <= Date.now()) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [coolUntil]);
  const cooling = coolUntil > now;
  const owned = ownedEmotes();
  return (
    <span class="emote-anchor" ref={root}>
      <button type="button" class={`small emote-button ${open ? 'on' : ''}`} aria-haspopup="dialog" aria-expanded={open} disabled={disabled} onClick={() => setOpen(!open)}>
        <Icon name="emote" /> {t('emote.button')}
      </button>
      {open && (
        <div class="emote-wheel sheet" role="dialog" aria-label={t('emote.choose')}>
          {EMOTES.filter((e) => owned.includes(e.id)).map((e) => (
            <button
              type="button"
              class="emote-choice"
              data-sfx="none"
              disabled={cooling}
              aria-label={e.name}
              title={e.name}
              onClick={() => {
                onSend(e.id);
                sound('emote', profile.muted);
                setCoolUntil(Date.now() + EMOTE_COOLDOWN_MS);
                setNow(Date.now());
                setOpen(false);
              }}
            >
              <EmoteThumb id={e.id} size={40} />
            </button>
          ))}
          {cooling && <small class="muted emote-cool">{t('emote.wait')}</small>}
        </div>
      )}
    </span>
  );
}
