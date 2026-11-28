// Картинка с результатами: плотная карточка на canvas, чтобы сохранить или отправить.
// Без библиотек: рисуем сами, шрифты — те же веб-шрифты, что на сайте.

const W = 1080, PAD = 72, INNER = W - PAD * 2;
const C = { bg: '#f7f3ec', card: '#ffffff', ink: '#0b0b0d', soft: 'rgba(11,11,13,.64)', faint: 'rgba(11,11,13,.36)', line: 'rgba(11,11,13,.12)', gold: '#b8862f', goldSoft: '#e9c77e' };
const F = {
  title: '900 {s}px "Playfair Display", serif', head: '600 {s}px "Playfair Display", serif',
  serif: '500 {s}px "Cormorant Garamond", serif', italic: 'italic 400 {s}px "Cormorant Garamond", serif',
  sans: '400 {s}px Manrope, system-ui, sans-serif', sansB: '700 {s}px Manrope, system-ui, sans-serif',
};
const font = (k, s) => F[k].replace('{s}', s);

async function fontsReady() {
  try {
    await Promise.all([
      document.fonts.load(font('title', 80)), document.fonts.load(font('head', 40)),
      document.fonts.load(font('serif', 30)), document.fonts.load(font('italic', 30)),
      document.fonts.load(font('sans', 20)), document.fonts.load(font('sansB', 20)),
    ]);
  } catch { /* без веб-шрифтов нарисуем системными */ }
}

// ---------- примитивы ----------
function wrap(ctx, text, maxW) {
  const words = String(text).split(/\s+/), lines = []; let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}
function para(ctx, text, x, y, maxW, f, size, lh, color, align = 'left') {
  ctx.font = font(f, size); ctx.fillStyle = color; ctx.textAlign = align;
  const lines = wrap(ctx, text, maxW);
  lines.forEach((l, i) => ctx.fillText(l, align === 'center' ? x + maxW / 2 : x, y + size + i * lh));
  ctx.textAlign = 'left';
  return y + size + (lines.length - 1) * lh + (lh - size);
}
function spaced(ctx, text, x, y, size, color, sp = 0.32, align = 'left') {
  ctx.font = font('sansB', size); ctx.fillStyle = color;
  const chars = [...String(text).toUpperCase()], gap = size * sp;
  const total = chars.reduce((s, c) => s + ctx.measureText(c).width + gap, -gap);
  let cx = align === 'center' ? x - total / 2 : x;
  for (const c of chars) { ctx.fillText(c, cx, y); cx += ctx.measureText(c).width + gap; }
}
function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function bar(ctx, x, y, w, v, h = 10) {
  rrect(ctx, x, y, w, h, h / 2); ctx.fillStyle = C.line; ctx.fill();
  if (v > 0) {
    const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, C.goldSoft); g.addColorStop(1, C.gold);
    rrect(ctx, x, y, Math.max(h, w * Math.min(1, v)), h, h / 2); ctx.fillStyle = g; ctx.fill();
  }
}
function steps(ctx, x, y, w, L, h = 10) {
  const sw = (w - 12) / 3;
  for (let i = 0; i < 3; i++) { rrect(ctx, x + i * (sw + 6), y, sw, h, h / 2); ctx.fillStyle = i <= L ? C.gold : C.line; ctx.fill(); }
}
// Блок-карточка: рисуем содержимое во временном проходе, чтобы знать высоту
function card(ctx, y, h) {
  ctx.save(); ctx.shadowColor = 'rgba(40,50,80,.10)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
  rrect(ctx, PAD - 28, y, INNER + 56, h, 30); ctx.fillStyle = C.card; ctx.fill(); ctx.restore();
}
function section(ctx, y, title, body) {
  // body(ctx, y0) рисует и возвращает конец; сначала меряем на пустом холсте
  const probe = document.createElement('canvas').getContext('2d');
  const h = body(probe, y + 70) - y + 34;
  card(ctx, y, h);
  spaced(ctx, title, PAD, y + 50, 17, C.gold);
  body(ctx, y + 70);
  return y + h + 24;
}
function footer(ctx, y) {
  ctx.fillStyle = C.line; ctx.fillRect(PAD, y + 10, INNER, 1);
  spaced(ctx, 'ДВОЕ · оракул совместимости', PAD, y + 56, 16, C.soft, 0.3);
  ctx.font = font('sans', 20); ctx.fillStyle = C.faint; ctx.textAlign = 'right';
  ctx.fillText(location.host + location.pathname.replace(/\/$/, ''), W - PAD, y + 56); ctx.textAlign = 'left';
  return y + 90;
}
function finish(draw) {
  const tall = document.createElement('canvas'); tall.width = W; tall.height = 6000;
  const ctx = tall.getContext('2d'); ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, tall.height);
  const end = draw(ctx);
  const out = document.createElement('canvas'); out.width = W; out.height = Math.ceil(end);
  out.getContext('2d').drawImage(tall, 0, 0);
  return out;
}

// ---------- портрет ----------
export async function portraitCard({ me, pr, dp, date, love, comfort }) {
  await fontsReady();
  return finish(ctx => {
    let y = 96;
    spaced(ctx, `${me.name || 'Безымянный'} · отпечаток от ${date}`, W / 2, y, 18, C.soft, 0.3, 'center');
    y = para(ctx, pr.noun, PAD, y + 24, INNER, 'title', 96, 100, C.ink, 'center');
    y = para(ctx, pr.attach, PAD, y + 6, INNER, 'italic', 42, 48, C.soft, 'center');
    y = para(ctx, `Ведущая черта — ${dp.lead.name}`, PAD, y + 14, INNER, 'sansB', 22, 30, C.gold, 'center') + 36;

    y = section(ctx, y, 'Портрет', (c, y0) => {
      let yy = y0;
      for (const l of pr.lines) yy = para(c, l, PAD, yy, INNER, 'serif', 30, 40, C.ink) + 12;
      if (pr.now) yy = para(c, pr.now, PAD, yy, INNER, 'italic', 28, 36, C.soft) + 8;
      return yy;
    });

    y = section(ctx, y, 'Пять черт личности', (c, y0) => {
      let yy = y0;
      for (const t of dp.traits) {
        c.font = font('head', 28); c.fillStyle = C.ink; c.fillText(t.name, PAD, yy + 28);
        c.font = font('title', 28); c.fillStyle = C.gold; c.textAlign = 'right'; c.fillText(`${t.v}%`, W - PAD, yy + 28); c.textAlign = 'left';
        bar(c, PAD, yy + 42, INNER, t.v / 100);
        yy = para(c, t.t, PAD, yy + 58, INNER, 'sans', 20, 28, C.soft) + 18;
      }
      return yy - 8;
    });

    const cols = [['Чтобы чувствовать любовь', me.rec, love], ['Как ты любишь', me.giv, love], ['Счастливая жизнь', me.com, comfort]];
    y = section(ctx, y, 'Чаши', (c, y0) => {
      const cw = (INNER - 48) / 3; let maxY = y0;
      cols.forEach(([title, vals, asp], ci) => {
        const x = PAD + ci * (cw + 24); let yy = para(c, title, x, y0 - 4, cw, 'sansB', 18, 24, C.ink) + 12;
        vals.forEach((v, i) => {
          c.font = font('sans', 17); c.fillStyle = C.soft;
          const lines = wrap(c, asp[i].t, cw - 46);
          lines.forEach((l, k) => c.fillText(l, x, yy + 17 + k * 22));
          c.font = font('sansB', 17); c.fillStyle = C.ink; c.textAlign = 'right'; c.fillText(String(v), x + cw, yy + 17); c.textAlign = 'left';
          yy += 17 + (lines.length - 1) * 22 + 10; bar(c, x, yy, cw, v / 10, 8); yy += 22;
        });
        maxY = Math.max(maxY, yy);
      });
      return maxY - 6;
    });

    // Карта сердца + стиль в ссоре — две колонки
    y = section(ctx, y, 'Сердце и ссора', (c, y0) => {
      const cw = (INNER - 40) / 2, s = 220, hx = PAD + (cw - s) / 2, hy = y0 + 4;
      rrect(c, hx, hy, s, s, 16); c.strokeStyle = C.faint; c.lineWidth = 1.5; c.stroke();
      c.setLineDash([5, 6]); c.beginPath(); c.moveTo(hx + s / 2, hy); c.lineTo(hx + s / 2, hy + s); c.moveTo(hx, hy + s / 2); c.lineTo(hx + s, hy + s / 2); c.stroke(); c.setLineDash([]);
      c.font = font('italic', 22); c.fillStyle = C.soft; c.textAlign = 'center';
      c.fillText('Маяк', hx + s / 4, hy + s / 4 + 6); c.fillText('Лабиринт', hx + 3 * s / 4, hy + s / 4 + 6);
      c.fillText('Гавань', hx + s / 4, hy + 3 * s / 4 + 6); c.fillText('Крепость', hx + 3 * s / 4, hy + 3 * s / 4 + 6); c.textAlign = 'left';
      const dx = hx + dp.heart.x * s, dy = hy + s - dp.heart.y * s;
      c.fillStyle = 'rgba(233,199,126,.5)'; c.beginPath(); c.arc(dx, dy, 20, 0, 7); c.fill();
      c.fillStyle = C.gold; c.beginPath(); c.arc(dx, dy, 9, 0, 7); c.fill();
      let ly = para(c, dp.heart.name, PAD, hy + s + 8, cw, 'title', 36, 40, C.ink, 'center');
      ly = para(c, dp.heart.d, PAD, ly + 4, cw, 'sans', 19, 27, C.soft, 'center');
      ly = para(c, `тревога ${dp.heart.anx}% · дистанция ${dp.heart.avo}%`, PAD, ly + 6, cw, 'sans', 16, 22, C.faint, 'center');

      const rx = PAD + cw + 40; let ry = para(c, dp.rider.name, rx, y0, cw, 'title', 36, 42, C.ink);
      ry = para(c, dp.rider.d, rx, ry + 6, cw, 'sans', 19, 27, C.soft);
      ry = para(c, 'Противоядие: ' + dp.rider.fix, rx, ry + 10, cw, 'sans', 19, 27, C.ink);
      c.font = font('sans', 17); c.fillStyle = C.soft; c.fillText(`Умение мириться — ${dp.rider.repair}%`, rx, ry + 34);
      bar(c, rx, ry + 46, cw, dp.rider.repair / 100, 8);
      return Math.max(ly, ry + 56);
    });

    y = section(ctx, y, 'Ритм и подбор', (c, y0) => {
      let yy = para(c, `${dp.rhythm.t} Пик — около ${dp.rhythm.peak}:00, энергия ${dp.rhythm.energy}%.`, PAD, y0, INNER, 'sans', 20, 28, C.ink) + 18;
      const cw = (INNER - 40) / 2;
      const col = (x, title, lines) => { let q = para(c, title, x, yy, cw, 'sansB', 18, 24, C.gold) + 6; for (const l of lines) q = para(c, l, x, q, cw, 'sans', 18, 26, C.soft) + 8; return q; };
      return Math.max(col(PAD, 'С кем легко', dp.match.easy), col(PAD + cw + 40, 'С кем трудно', dp.match.hard));
    });

    return footer(ctx, y);
  });
}

// ---------- пророчество пары ----------
export async function pairCard(P) {
  await fontsReady();
  return finish(ctx => {
    let y = 96;
    spaced(ctx, `${P.nA} · ${P.nB}`, W / 2, y, 20, C.soft, 0.36, 'center');
    y = para(ctx, P.fate.sigil, PAD, y + 20, INNER, 'title', 120, 124, C.gold, 'center');
    y = para(ctx, P.fate.title, PAD, y, INNER, 'title', 104, 108, C.ink, 'center');
    y = para(ctx, P.fate.verdict, PAD, y + 10, INNER, 'italic', 42, 50, C.ink, 'center') + 18;
    spaced(ctx, `${P.counts.hi} опоры · ${P.counts.lo} трения · ${P.winter}% на седьмую зиму`, W / 2, y + 20, 18, C.soft, 0.18, 'center');
    y += 56;

    y = section(ctx, y, 'Пророчество', (c, y0) => {
      let yy = y0;
      for (const b of P.fate.body) yy = para(c, b, PAD, yy, INNER, 'serif', 29, 39, C.ink) + 12;
      return para(c, P.children, PAD, yy, INNER, 'italic', 27, 36, C.soft);
    });

    y = section(ctx, y, 'Сезоны и седьмая зима', (c, y0) => {
      const n = P.seasons.length, cw = (INNER - 24 * (n - 1)) / n; let maxY = y0;
      P.seasons.forEach((s, i) => {
        const x = PAD + i * (cw + 24);
        let q = para(c, s.name, x, y0, cw, 'title', 32, 36, C.ink, 'center');
        q = para(c, s.sub, x, q + 2, cw, 'sansB', 15, 20, C.faint, 'center') + 12;
        if (s.k === 'trial') { steps(c, x + cw * 0.2, q + 10, cw * 0.6, s.L, 10); q += 34; }
        else q = para(c, `${Math.round(s.v * 100)}%`, x, q - 6, cw, 'title', 40, 44, C.gold, 'center') + 4;
        q = para(c, s.level, x, q, cw, 'sansB', 18, 24, C.ink, 'center');
        maxY = Math.max(maxY, q);
      });
      let yy = maxY + 34; c.fillStyle = C.line; c.fillRect(PAD, yy - 14, INNER, 1);
      c.font = font('title', 96); c.fillStyle = C.gold; c.fillText(`${P.winterCard.pct}%`, PAD, yy + 88);
      const tx = PAD + c.measureText(`${P.winterCard.pct}%`).width + 30, tw = W - PAD - tx;
      let q = para(c, 'Зима', tx, yy + 6, tw, 'title', 40, 44, C.ink);
      q = para(c, P.winterCard.level, tx, q, tw, 'italic', 30, 34, C.soft);
      q = para(c, P.winterCard.text, tx, q + 4, tw, 'sans', 18, 26, C.soft);
      return Math.max(yy + 100, q);
    });

    y = section(ctx, y, 'Характеры и чаши', (c, y0) => {
      let yy = para(c, P.type.t, PAD, y0, INNER, 'title', 38, 44, C.ink);
      yy = para(c, P.type.d, PAD, yy + 6, INNER, 'sans', 20, 28, C.soft) + 22;
      for (const [from, to, l] of [[P.nA, P.nB, P.love.ab], [P.nB, P.nA, P.love.ba]]) {
        c.font = font('head', 26); c.fillStyle = C.ink; c.fillText(`${from} → ${to}`, PAD, yy + 26);
        c.font = font('title', 26); c.fillStyle = C.gold; c.textAlign = 'right'; c.fillText(`${l.pct}%`, W - PAD, yy + 26); c.textAlign = 'left';
        bar(c, PAD, yy + 40, INNER, l.pct / 100); yy += 70;
      }
      const R = P.rhythm;
      return para(c, `Общее окно энергии — примерно с ${R.from}:00 до ${R.to}:00.`, PAD, yy, INNER, 'sans', 20, 28, C.ink);
    });

    const good = P.omens.filter(o => o.kind !== 'lo'), grow = P.omens.filter(o => o.kind === 'lo');
    y = section(ctx, y, 'Что вас держит', (c, y0) => {
      let yy = y0;
      for (const o of good) { c.font = font('title', 26); c.fillStyle = C.gold; c.fillText('✦', PAD, yy + 28); yy = para(c, o.t, PAD + 40, yy, INNER - 40, 'serif', 27, 36, C.ink) + 14; }
      if (grow.length) {
        yy += 10; spaced(c, 'Над чем стоит поработать', PAD, yy + 18, 17, C.gold); yy += 34;
        for (const o of grow) {
          c.font = font('title', 26); c.fillStyle = C.gold; c.fillText('◇', PAD, yy + 28);
          yy = para(c, o.t, PAD + 40, yy, INNER - 40, 'serif', 27, 36, C.ink);
          if (o.do) yy = para(c, 'Что делать: ' + o.do, PAD + 40, yy + 4, INNER - 40, 'sans', 18, 26, C.soft);
          yy += 14;
        }
      }
      return yy - 10;
    });

    return footer(ctx, y);
  });
}

// ---------- сохранить / поделиться ----------
export async function saveCanvas(canvas, filename) {
  const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
  const file = new File([blob], filename, { type: 'image/png' });
  // На телефоне — системное меню «Поделиться»: оттуда «Сохранить изображение» в галерею
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return 'shared'; } catch (e) { if (e?.name === 'AbortError') return 'cancel'; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}
