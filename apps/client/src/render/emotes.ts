/**
 * Hand-drawn emotes. Every one is drawn with canvas strokes in the game's pencil style; no emoji
 * or font symbols. Drawn centred at (x, y) inside a box about `size` across.
 */

const INK = '#2b2f7a';
const PAPER = '#fffdf4';

function bubble(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  // A rounded speech bubble with a little tail down to the soldier.
  const r = h * 0.42;
  c.beginPath();
  c.moveTo(x - w / 2 + r, y - h / 2);
  c.lineTo(x + w / 2 - r, y - h / 2);
  c.quadraticCurveTo(x + w / 2, y - h / 2, x + w / 2, y - h / 2 + r);
  c.lineTo(x + w / 2, y + h / 2 - r);
  c.quadraticCurveTo(x + w / 2, y + h / 2, x + w / 2 - r, y + h / 2);
  c.lineTo(x + w * 0.08, y + h / 2);
  c.lineTo(x - w * 0.02, y + h / 2 + h * 0.32);
  c.lineTo(x - w * 0.12, y + h / 2);
  c.lineTo(x - w / 2 + r, y + h / 2);
  c.quadraticCurveTo(x - w / 2, y + h / 2, x - w / 2, y + h / 2 - r);
  c.lineTo(x - w / 2, y - h / 2 + r);
  c.quadraticCurveTo(x - w / 2, y - h / 2, x - w / 2 + r, y - h / 2);
  c.closePath();
  c.fillStyle = PAPER;
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.stroke();
}

function face(c: CanvasRenderingContext2D, x: number, y: number, r: number, fill = '#ffd65c'): void {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.stroke();
}

function dotEye(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = INK;
  c.fill();
}

function hand(c: CanvasRenderingContext2D, x: number, y: number, s: number, tilt: number): void {
  // A simple open hand: palm and four fingers, like a doodle in a margin.
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.fillStyle = '#ffd9b0';
  c.strokeStyle = INK;
  c.lineWidth = 1.8;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-s * 0.32, s * 0.45);
  c.lineTo(-s * 0.36, -s * 0.05);
  for (let k = 0; k < 4; k++) {
    const fx = -s * 0.3 + k * s * 0.2;
    c.lineTo(fx, -s * (0.42 + (k === 1 || k === 2 ? 0.08 : 0)));
    c.quadraticCurveTo(fx + s * 0.08, -s * 0.55, fx + s * 0.14, -s * (0.42 + (k === 1 || k === 2 ? 0.08 : 0)));
    c.lineTo(fx + s * 0.14, -s * 0.1);
  }
  c.lineTo(s * 0.42, -s * 0.18);
  c.lineTo(s * 0.32, s * 0.45);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();
}

/** Draws one emote. t is the time in ms since it appeared, for a little movement. */
export function drawEmote(c: CanvasRenderingContext2D, id: string, x: number, y: number, size: number, t = 0): void {
  const s = size;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  switch (id) {
    case 'wave': {
      hand(c, x, y, s * 0.8, Math.sin(t / 120) * 0.35);
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      for (const k of [1, 2]) {
        c.beginPath();
        c.arc(x, y, s * (0.42 + k * 0.1), -Math.PI * 0.9, -Math.PI * 0.6);
        c.stroke();
        c.beginPath();
        c.arc(x, y, s * (0.42 + k * 0.1), -Math.PI * 0.4, -Math.PI * 0.1);
        c.stroke();
      }
      break;
    }
    case 'gg':
    case 'nice': {
      const text = id === 'gg' ? 'GG' : 'NICE!';
      bubble(c, x, y, s * (id === 'gg' ? 0.9 : 1.25), s * 0.58);
      c.fillStyle = id === 'gg' ? '#2b50e8' : '#e8436a';
      c.font = `800 ${Math.round(s * 0.34)}px "Shantell Sans", sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, x, y + 1);
      if (id === 'nice') {
        // A few sparkle strokes.
        c.strokeStyle = '#ffb800';
        c.lineWidth = 2;
        for (const [dx, dy] of [[-0.7, -0.4], [0.72, -0.38], [0.68, 0.34]] as const) {
          const px = x + dx * s;
          const py = y + dy * s;
          c.beginPath();
          c.moveTo(px - 4, py);
          c.lineTo(px + 4, py);
          c.moveTo(px, py - 4);
          c.lineTo(px, py + 4);
          c.stroke();
        }
      }
      break;
    }
    case 'think': {
      face(c, x, y, s * 0.36);
      dotEye(c, x - s * 0.12, y - s * 0.06, 2);
      dotEye(c, x + s * 0.12, y - s * 0.08, 2);
      c.strokeStyle = INK;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x - s * 0.1, y + s * 0.14);
      c.lineTo(x + s * 0.12, y + s * 0.1);
      c.stroke();
      // Thought dots drifting up.
      for (let k = 0; k < 3; k++) {
        c.beginPath();
        c.arc(x + s * (0.36 + k * 0.12), y - s * (0.3 + k * 0.14), 2 + k * 1.2, 0, Math.PI * 2);
        c.fillStyle = PAPER;
        c.fill();
        c.stroke();
      }
      break;
    }
    case 'laugh': {
      face(c, x, y, s * 0.38);
      c.strokeStyle = INK;
      c.lineWidth = 2;
      // Squeezed eyes.
      for (const dx of [-0.13, 0.13]) {
        c.beginPath();
        c.moveTo(x + dx * s - 4, y - s * 0.08);
        c.lineTo(x + dx * s, y - s * 0.12);
        c.lineTo(x + dx * s + 4, y - s * 0.08);
        c.stroke();
      }
      c.beginPath();
      c.arc(x, y + s * 0.04, s * 0.18, 0, Math.PI);
      c.closePath();
      c.fillStyle = '#c0304e';
      c.fill();
      c.stroke();
      // Happy tears.
      c.fillStyle = '#5fb0e8';
      for (const dx of [-0.36, 0.36]) {
        c.beginPath();
        c.ellipse(x + dx * s, y + s * 0.02 + Math.sin(t / 150) * 2, 2.6, 4, 0, 0, Math.PI * 2);
        c.fill();
      }
      break;
    }
    case 'shock': {
      face(c, x, y, s * 0.38, '#fff0a0');
      c.strokeStyle = INK;
      c.lineWidth = 2;
      for (const dx of [-0.13, 0.13]) {
        c.beginPath();
        c.arc(x + dx * s, y - s * 0.08, 4, 0, Math.PI * 2);
        c.fillStyle = '#fff';
        c.fill();
        c.stroke();
        dotEye(c, x + dx * s, y - s * 0.08, 1.6);
      }
      c.beginPath();
      c.ellipse(x, y + s * 0.15, 4, 6, 0, 0, Math.PI * 2);
      c.fillStyle = INK;
      c.fill();
      break;
    }
    case 'sweat': {
      face(c, x, y, s * 0.36);
      dotEye(c, x - s * 0.12, y - s * 0.05, 2);
      dotEye(c, x + s * 0.12, y - s * 0.05, 2);
      c.strokeStyle = INK;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x - s * 0.13, y + s * 0.14);
      c.quadraticCurveTo(x, y + s * 0.07, x + s * 0.13, y + s * 0.14);
      c.stroke();
      // A sweat drop sliding down.
      const dy = (t / 30) % 8;
      c.beginPath();
      c.moveTo(x + s * 0.3, y - s * 0.3 + dy);
      c.quadraticCurveTo(x + s * 0.4, y - s * 0.12 + dy, x + s * 0.3, y - s * 0.08 + dy);
      c.quadraticCurveTo(x + s * 0.2, y - s * 0.12 + dy, x + s * 0.3, y - s * 0.3 + dy);
      c.fillStyle = '#5fb0e8';
      c.fill();
      c.stroke();
      break;
    }
    case 'clap': {
      const k = Math.abs(Math.sin(t / 90));
      hand(c, x - s * 0.18 - k * 4, y, s * 0.6, 0.5);
      hand(c, x + s * 0.18 + k * 4, y, s * 0.6, -0.5);
      c.strokeStyle = '#ffb800';
      c.lineWidth = 2;
      for (const a of [-2.2, -1.57, -0.9]) {
        c.beginPath();
        c.moveTo(x + Math.cos(a) * s * 0.42, y + Math.sin(a) * s * 0.42);
        c.lineTo(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55);
        c.stroke();
      }
      break;
    }
    case 'heart': {
      const beat = 1 + Math.sin(t / 110) * 0.06;
      const r = s * 0.22 * beat;
      c.beginPath();
      c.moveTo(x, y + r * 1.5);
      c.bezierCurveTo(x - r * 2.4, y, x - r * 1.4, y - r * 1.8, x, y - r * 0.6);
      c.bezierCurveTo(x + r * 1.4, y - r * 1.8, x + r * 2.4, y, x, y + r * 1.5);
      c.fillStyle = '#ff4d6d';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2;
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.8)';
      c.beginPath();
      c.arc(x - r * 0.8, y - r * 0.6, r * 0.45, Math.PI * 1.1, Math.PI * 1.6);
      c.stroke();
      break;
    }
    case 'crown': {
      const w = s * 0.7;
      const h = s * 0.42;
      c.beginPath();
      c.moveTo(x - w / 2, y + h / 2);
      c.lineTo(x - w / 2, y - h / 4);
      c.lineTo(x - w / 4, y + h / 8);
      c.lineTo(x, y - h / 2);
      c.lineTo(x + w / 4, y + h / 8);
      c.lineTo(x + w / 2, y - h / 4);
      c.lineTo(x + w / 2, y + h / 2);
      c.closePath();
      c.fillStyle = '#ffcf2e';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2;
      c.stroke();
      for (const [dx, col] of [[-0.25, '#ff4d6d'], [0, '#5fb0e8'], [0.25, '#57d977']] as const) {
        c.beginPath();
        c.arc(x + dx * w, y + h * 0.22, 3, 0, Math.PI * 2);
        c.fillStyle = col;
        c.fill();
        c.stroke();
      }
      break;
    }
  }
  c.restore();
}
