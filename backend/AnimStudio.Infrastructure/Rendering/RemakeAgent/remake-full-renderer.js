// Universal 1920x1080 Motion-Graphics Full Video Renderer for AnimStudio Remake Agent
(async () => {
  const reportError = async (err) => {
    try { await fetch('/error', { method: 'POST', body: String(err?.stack || err) }); } catch {}
  };
  try {
    const job = await (await fetch('/job.json')).json();
    const W = job.width || 1920;
    const H = job.height || 1080;
    const fps = job.fps || 20;
    const totalSec = job.totalDurationSec || 10;
    const totalFrames = Math.ceil(totalSec * fps);
    const startFrame = Math.max(0, job.startFrame | 0);
    const endFrame = job.endFrame ? Math.min(totalFrames, job.endFrame | 0) : totalFrames;
    const scenes = job.scenes || [];
    const myths = job.myths || [];
    const brandLabel = job.brandLabel || 'KESHAV STUDIO';

    const canvas = document.getElementById('stage');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d', { willReadFrequently: true, alpha: false });

    const loadImg = (name) => new Promise((res) => {
      if (!name) return res(null);
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = () => res(null);
      img.src = `/asset/${encodeURIComponent(name)}`;
    });
    const bgHero = await loadImg(job.bgAsset || '');

    // Build karaoke subtitle chunks per scene (proportional word timing from narration if exact boundaries absent)
    for (const sc of scenes) {
      let words = sc.words || [];
      if (!words.length && sc.narration) {
        const toks = String(sc.narration).trim().split(/\s+/).filter(Boolean);
        const dur = Math.max(1, sc.speechDurationSec || (sc.sceneEndSec - sc.sceneStartSec));
        const totalW = toks.reduce((a, b) => a + Math.max(2, b.length), 0) || 1;
        let curT = 0;
        words = toks.map((tk) => {
          const d = (Math.max(2, tk.length) / totalW) * dur;
          const w = { start: curT, dur: d, text: tk };
          curT += d;
          return w;
        });
      }
      const chunks = [];
      let cur = [], chars = 0;
      for (const w of words) {
        if (cur.length && (chars + w.text.length > 48 || cur.length >= 7)) {
          chunks.push({ start: cur[0].start, end: cur[cur.length - 1].start + cur[cur.length - 1].dur, words: cur });
          cur = []; chars = 0;
        }
        cur.push(w); chars += w.text.length + 1;
      }
      if (cur.length) chunks.push({ start: cur[0].start, end: cur[cur.length - 1].start + cur[cur.length - 1].dur, words: cur });
      sc._chunks = chunks;
    }

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
    const easeBack = (t) => { const x = clamp(t, 0, 1), c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

    function rr(x, y, w, h, r) {
      const k = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + k, y); ctx.arcTo(x + w, y, x + w, y + h, k);
      ctx.arcTo(x + w, y + h, x, y + h, k); ctx.arcTo(x, y + h, x, y, k);
      ctx.arcTo(x, y, x + w, y, k); ctx.closePath();
    }
    function fillRR(x, y, w, h, r, fill, stroke, lw = 2) {
      rr(x, y, w, h, r);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    }
    function drawWrapped(text, x, cy, maxW, font, color, lineH = 28, align = 'left') {
      ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
      const words = String(text || '').split(/\s+/).filter(Boolean);
      const lines = []; let cur = '';
      for (const w of words) {
        const cand = cur ? `${cur} ${w}` : w;
        if (ctx.measureText(cand).width <= maxW) cur = cand;
        else { if (cur) lines.push(cur); cur = w; }
      }
      if (cur) lines.push(cur);
      const y0 = cy - ((lines.length - 1) * lineH) / 2;
      lines.forEach((ln, i) => ctx.fillText(ln, x, y0 + i * lineH));
    }

    // Pre-bake backgrounds once for fast multi-chunk throughput
    const makeBg = (fn) => { const c = document.createElement('canvas'); c.width = W; c.height = H; fn(c.getContext('2d')); return c; };
    const bgLight = makeBg((c) => {
      const g = c.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#E3F0FF'); g.addColorStop(0.5, '#F8FAFC'); g.addColorStop(1, '#FFECE1');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(15, 23, 42, 0.045)';
      for (let gx = 40; gx < W; gx += 48) for (let gy = 110; gy < H; gy += 48) c.fillRect(gx, gy, 2.5, 2.5);
    });
    const bgDark = makeBg((c) => {
      const g = c.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#070E20'); g.addColorStop(0.55, '#111B36'); g.addColorStop(1, '#081C1E');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      if (bgHero) {
        c.globalAlpha = 0.34;
        const s = Math.max(W / bgHero.width, H / bgHero.height) * 1.24;
        c.drawImage(bgHero, (W - bgHero.width * s) / 2, (H - bgHero.height * s) / 2, bgHero.width * s, bgHero.height * s);
        c.globalAlpha = 1;
      }
    });
    const bgMyths = makeBg((c) => {
      const g = c.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#0B0616'); g.addColorStop(0.55, '#1B0A22'); g.addColorStop(1, '#220812');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    });

    const stepCount = Math.max(1, scenes.filter((s) => s.number > 0 && s.visualKind !== 'outro_cta' && s.visualKind !== 'myths_grid').length);

    function drawTopBar(sc, t, dark) {
      fillRR(36, 18, W - 72, 54, 27, dark ? 'rgba(15,23,42,0.86)' : 'rgba(255,255,255,0.92)', dark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.08)', 2);
      fillRR(48, 27, 224, 36, 18, '#DC2626', null);
      ctx.font = '900 17px "Segoe UI", sans-serif'; ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`▶ ${brandLabel.slice(0, 16)}`, 160, 45);

      const pillsArea = W - 440;
      const pillGap = 8;
      const pillW = Math.min(96, Math.floor((pillsArea - (stepCount - 1) * pillGap) / stepCount));
      const startX = 290;

      for (let i = 1; i <= stepCount; i++) {
        const px = startX + (i - 1) * (pillW + pillGap);
        const done = sc.number > i || sc.visualKind === 'outro_cta' || sc.visualKind === 'myths_grid';
        const active = sc.number === i && sc.visualKind !== 'outro_cta' && sc.visualKind !== 'myths_grid';
        const bg = done ? '#10B981' : active ? '#EF4444' : (dark ? 'rgba(255,255,255,0.08)' : '#F1F5F9');
        const fg = (done || active) ? '#FFFFFF' : (dark ? '#94A3B8' : '#64748B');
        fillRR(px, 27, pillW, 36, 12, bg, active ? '#FDE047' : null, active ? 2.5 : 0);
        ctx.font = '800 17px "Segoe UI", sans-serif'; ctx.fillStyle = fg;
        ctx.fillText(done ? `${i} ✓` : String(i), px + pillW / 2, 45);
      }

      if (myths.length > 0) {
        const fx = W - 156;
        const onMyths = sc.visualKind === 'myths_grid';
        fillRR(fx, 27, 108, 36, 18, onMyths ? '#DC2626' : (dark ? 'rgba(239,68,68,0.28)' : '#FEE2E2'), '#EF4444', 2);
        ctx.font = '900 16px "Segoe UI", sans-serif'; ctx.fillStyle = onMyths ? '#FFFFFF' : (dark ? '#FCA5A5' : '#B91C1C');
        ctx.fillText(`MYTH ×${myths.length}`, fx + 54, 45);
      }
    }

    function drawHeader(sc, lt, dark) {
      const enter = easeOut(lt / 0.45);
      ctx.save(); ctx.globalAlpha = enter; ctx.translate(0, (1 - enter) * -14);
      ctx.font = '800 19px "Segoe UI", sans-serif';
      const act = sc.actLabel || 'GUIDE';
      const aw = ctx.measureText(act).width + 32;
      fillRR(64, 94, aw, 36, 18, dark ? 'rgba(250,204,21,0.18)' : '#0F172A', dark ? '#FACC15' : null, 1.5);
      ctx.fillStyle = dark ? '#FDE047' : '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(act, 64 + aw / 2, 112);

      const bc = sc.breadcrumb || brandLabel;
      ctx.font = '700 19px "Segoe UI", sans-serif';
      const bw = ctx.measureText(bc).width + 36;
      fillRR(64 + aw + 14, 94, bw, 36, 18, dark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.92)', dark ? 'rgba(255,255,255,0.18)' : '#CBD5E1', 1.5);
      ctx.fillStyle = dark ? '#E2E8F0' : '#334155';
      ctx.fillText(bc, 64 + aw + 14 + bw / 2, 112);

      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = '900 52px "Nirmala UI", "Segoe UI", sans-serif';
      ctx.fillStyle = dark ? '#FFFFFF' : '#0F172A';
      ctx.fillText(sc.title || '', 64, 144);
      ctx.font = '700 26px "Nirmala UI", "Segoe UI", sans-serif';
      ctx.fillStyle = dark ? '#FDE047' : '#DC2626';
      ctx.fillText(sc.subtitle || '', 64, 210);
      ctx.restore();
    }

    function drawMainStage(sc, lt, dur, dark) {
      const boxX = 64, boxY = 276, boxW = 1216, boxH = 640;

      if (sc.visualKind === 'myths_grid' && myths.length > 0) {
        const cardH = Math.min(116, Math.floor((boxH - (myths.length - 1) * 14) / myths.length));
        myths.forEach((m, idx) => {
          const revealT = dur * 0.08 + idx * (dur * 0.17);
          const stampT = revealT + 1.0;
          const cy = boxY + idx * (cardH + 14);
          ctx.save();
          ctx.globalAlpha = clamp((lt - (revealT - 0.5)) / 0.4, 0.30, 1);
          const active = lt >= revealT && lt < revealT + dur * 0.17;
          fillRR(boxX, cy, boxW, cardH, 20, active ? 'rgba(220,38,38,0.24)' : 'rgba(255,255,255,0.06)', active ? '#EF4444' : 'rgba(255,255,255,0.14)', active ? 3 : 1.5);
          fillRR(boxX + 18, cy + (cardH - 58) / 2, 58, 58, 14, '#DC2626', null);
          ctx.font = '900 28px "Segoe UI", sans-serif'; ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(`#${m.number}`, boxX + 47, cy + cardH / 2);
          drawWrapped(m.claim, boxX + 96, cy + cardH * 0.34, boxW - 310, '800 25px "Nirmala UI", "Segoe UI", sans-serif', '#FFFFFF', 28);
          drawWrapped(`↳  ${m.verdict}`, boxX + 96, cy + cardH * 0.72, boxW - 310, '700 21px "Nirmala UI", "Segoe UI", sans-serif', '#FCA5A5', 24);
          if (lt >= stampT) {
            const sp = easeBack((lt - stampT) / 0.25);
            const scale = 1.55 - 0.55 * clamp(sp, 0, 1.1);
            ctx.save(); ctx.translate(boxX + boxW - 118, cy + cardH / 2); ctx.rotate(-0.14); ctx.scale(scale, scale);
            fillRR(-80, -25, 160, 50, 12, 'rgba(220,38,38,0.92)', '#FDE047', 3);
            ctx.font = '900 24px "Segoe UI", sans-serif'; ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center';
            ctx.fillText('FAKE ✕', 0, 1);
            ctx.restore();
          }
          ctx.restore();
        });
        return;
      }

      if (sc.visualKind === 'hook_chart') {
        fillRR(boxX, boxY, boxW, boxH, 28, 'rgba(12, 19, 38, 0.88)', 'rgba(255,255,255,0.18)', 2.5);
        ctx.font = '800 26px "Segoe UI", sans-serif'; ctx.fillStyle = '#F8FAFC'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(sc.panelTitle || 'BEFORE vs AFTER GROWTH IMPACT', boxX + 36, boxY + 46);
        const gx = boxX + 44, gy = boxY + 94, gw = boxW - 88, gh = 330;
        fillRR(gx, gy, gw, gh, 20, 'rgba(6, 10, 24, 0.85)', 'rgba(255,255,255,0.10)', 1.5);
        const pts = [[0.04, 0.85], [0.22, 0.83], [0.42, 0.84], [0.54, 0.78], [0.68, 0.44], [0.82, 0.24], [0.95, 0.14]];
        const segCount = (pts.length - 1) * easeOut(lt / Math.min(5.0, dur * 0.55));
        ctx.save(); ctx.lineWidth = 7; ctx.lineCap = 'round';
        for (let i = 0; i < pts.length - 1; i++) {
          const sp = clamp(segCount - i, 0, 1); if (sp <= 0) break;
          ctx.strokeStyle = i < 3 ? '#EF4444' : '#10B981';
          ctx.beginPath();
          ctx.moveTo(gx + pts[i][0] * gw, gy + pts[i][1] * gh);
          ctx.lineTo(gx + (pts[i][0] + (pts[i + 1][0] - pts[i][0]) * sp) * gw, gy + (pts[i][1] + (pts[i + 1][1] - pts[i][1]) * sp) * gh);
          ctx.stroke();
        }
        ctx.restore();
        const ptsList = sc.points || [];
        ptsList.slice(0, 3).forEach((pt, idx) => {
          const pw = (gw - 28) / Math.max(1, Math.min(3, ptsList.length));
          const px = gx + idx * (pw + 14);
          fillRR(px, boxY + 454, pw, 146, 18, 'rgba(255,255,255,0.07)', 'rgba(250,204,21,0.45)', 2);
          drawWrapped(`#${idx + 1}  ${pt}`, px + 18, boxY + 527, pw - 36, '800 21px "Nirmala UI", "Segoe UI", sans-serif', '#F8FAFC', 27);
        });
        return;
      }

      if (sc.visualKind === 'outro_cta') {
        fillRR(boxX, boxY, boxW, boxH, 28, 'rgba(8, 22, 34, 0.90)', '#34D399', 3);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '900 42px "Nirmala UI", "Segoe UI", sans-serif'; ctx.fillStyle = '#FDE047';
        ctx.fillText(sc.panelTitle || 'COMPLETE ACTION PLAN', boxX + boxW / 2, boxY + 86);
        const bw = boxW - 140, bx = boxX + 70;
        fillRR(bx, boxY + 144, bw, 42, 21, 'rgba(255,255,255,0.12)', null);
        const gBar = ctx.createLinearGradient(bx, 0, bx + bw, 0); gBar.addColorStop(0, '#34D399'); gBar.addColorStop(1, '#FACC15');
        fillRR(bx, boxY + 144, Math.max(42, bw * easeOut(lt / 1.4)), 42, 21, gBar, null);
        (sc.points || []).slice(0, 3).forEach((lnk, idx) => {
          const ly = boxY + 236 + idx * 112;
          fillRR(bx, ly, bw, 88, 20, 'rgba(255,255,255,0.08)', 'rgba(52,211,153,0.5)', 2);
          drawWrapped(lnk, boxX + boxW / 2, ly + 44, bw - 48, '800 28px "Nirmala UI", "Segoe UI", sans-serif', '#FFFFFF', 32, 'center');
        });
        return;
      }

      // Clean Studio Window Frame (light_studio or dark_security)
      fillRR(boxX, boxY, boxW, boxH, 24, dark ? '#111827' : '#FFFFFF', dark ? 'rgba(255,255,255,0.16)' : '#E2E8F0', 2);
      ctx.save(); rr(boxX, boxY, boxW, boxH, 24); ctx.clip();
      ctx.fillStyle = dark ? '#1E293B' : '#F8FAFC'; ctx.fillRect(boxX, boxY, boxW, 56);
      ['#EF4444', '#F59E0B', '#10B981'].forEach((c, i) => { ctx.beginPath(); ctx.arc(boxX + 28 + i * 22, boxY + 28, 7, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill(); });
      ctx.font = '800 21px "Segoe UI", sans-serif'; ctx.fillStyle = dark ? '#F8FAFC' : '#0F172A'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(sc.panelTitle || sc.title || 'Studio Walkthrough', boxX + 106, boxY + 28);
      ctx.restore();

      const px = boxX + 36, py = boxY + 84, pw = boxW - 72, ph = boxH - 114;

      if (sc.visualKind === 'split_compare' && (sc.leftItems?.length || sc.rightItems?.length)) {
        const colW = pw / 2 - 14;
        fillRR(px, py, colW, ph, 20, dark ? 'rgba(127,29,29,0.45)' : '#FEF2F2', '#EF4444', 3);
        fillRR(px + 20, py + 20, colW - 40, 50, 14, '#DC2626', null);
        ctx.font = '900 22px "Segoe UI", sans-serif'; ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center';
        ctx.fillText('❌  AVOID / MISTAKE', px + colW / 2, py + 45);
        (sc.leftItems || []).slice(0, 3).forEach((it, idx) => {
          fillRR(px + 20, py + 94 + idx * 124, colW - 40, 102, 14, dark ? 'rgba(0,0,0,0.35)' : '#FFFFFF', '#FCA5A5', 1.8);
          drawWrapped(it, px + 36, py + 145 + idx * 124, colW - 72, '700 22px "Nirmala UI", "Segoe UI", sans-serif', dark ? '#FECACA' : '#7F1D1D', 27);
        });

        const rx = px + colW + 28;
        fillRR(rx, py, colW, ph, 20, dark ? 'rgba(6,78,59,0.48)' : '#ECFDF5', '#10B981', 3);
        fillRR(rx + 20, py + 20, colW - 40, 50, 14, '#059669', null);
        ctx.font = '900 22px "Segoe UI", sans-serif'; ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center';
        ctx.fillText('✅  WINNING SETUP', rx + colW / 2, py + 45);
        (sc.rightItems || []).slice(0, 3).forEach((it, idx) => {
          fillRR(rx + 20, py + 94 + idx * 124, colW - 40, 102, 14, dark ? 'rgba(0,0,0,0.35)' : '#FFFFFF', '#6EE7B7', 1.8);
          drawWrapped(it, rx + 36, py + 145 + idx * 124, colW - 72, '700 22px "Nirmala UI", "Segoe UI", sans-serif', dark ? '#A7F3D0' : '#065F46', 27);
        });
      } else {
        const pts = sc.points?.length ? sc.points : [sc.subtitle || sc.title];
        const rowH = Math.min(130, Math.floor((ph - (pts.length - 1) * 16) / pts.length));
        pts.forEach((pt, idx) => {
          const ry = py + idx * (rowH + 16);
          const ticked = lt > 0.7 + idx * Math.min(2.6, dur * 0.22);
          fillRR(px, ry, pw, rowH, 18,
            ticked ? (dark ? 'rgba(6,78,59,0.52)' : '#ECFDF5') : (dark ? 'rgba(255,255,255,0.06)' : '#F8FAFC'),
            ticked ? '#10B981' : (dark ? 'rgba(255,255,255,0.14)' : '#CBD5E1'), ticked ? 3 : 1.5);
          fillRR(px + 22, ry + (rowH - 44) / 2, 44, 44, 12, ticked ? '#059669' : '#334155', null);
          ctx.font = '900 24px "Segoe UI", sans-serif'; ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(ticked ? '✓' : String(idx + 1), px + 44, ry + rowH / 2);
          drawWrapped(pt, px + 84, ry + rowH / 2, pw - 110, '800 25px "Nirmala UI", "Segoe UI", sans-serif', dark ? '#F8FAFC' : '#0F172A', 30);
        });
      }
    }

    function drawCallouts(sc, lt, dur, dark) {
      const items = sc.callouts || [];
      let y = 276;
      items.slice(0, 3).forEach((c, idx) => {
        const delay = 0.5 + idx * Math.min(2.4, dur * 0.24);
        if (lt < delay) return;
        const prog = easeBack((lt - delay) / 0.45);
        const tones = {
          danger: { bg: dark ? 'rgba(127,29,29,0.55)' : '#FEF2F2', bd: '#EF4444', b: '#DC2626', fg: dark ? '#FECACA' : '#7F1D1D' },
          warn:   { bg: dark ? 'rgba(120,53,15,0.55)' : '#FFFBEB', bd: '#F59E0B', b: '#D97706', fg: dark ? '#FDE68A' : '#78350F' },
          ok:     { bg: dark ? 'rgba(6,78,59,0.55)'   : '#ECFDF5', bd: '#10B981', b: '#059669', fg: dark ? '#A7F3D0' : '#065F46' },
          gold:   { bg: dark ? 'rgba(113,63,18,0.62)' : '#FEFCE8', bd: '#EAB308', b: '#CA8A04', fg: dark ? '#FEF08A' : '#713F12' },
        };
        const st = tones[c.tone] || tones.ok;
        ctx.save();
        ctx.globalAlpha = clamp((lt - delay) / 0.25, 0, 1);
        ctx.translate(1320 + (1 - clamp(prog, 0, 1.08)) * 50, y);
        fillRR(0, 0, 536, 134, 22, st.bg, st.bd, 2.5);
        ctx.beginPath(); ctx.arc(46, 67, 24, 0, Math.PI * 2); ctx.fillStyle = st.b; ctx.fill();
        ctx.font = '900 22px "Segoe UI", sans-serif'; ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(c.badge || idx + 1), 46, 67);
        drawWrapped(c.text, 88, 67, 424, '800 23px "Nirmala UI", "Segoe UI", sans-serif', st.fg, 30);
        ctx.restore();
        y += 154;
      });
    }

    function drawSubtitles(sc, speechElapsed) {
      const chunks = sc._chunks || [];
      if (!chunks.length || speechElapsed < 0) return;
      let active = null;
      for (const ch of chunks) { if (speechElapsed >= ch.start - 0.12 && speechElapsed <= ch.end + 0.35) { active = ch; break; } }
      if (!active) return;
      ctx.save();
      ctx.font = '800 31px "Nirmala UI", "Segoe UI", sans-serif';
      const toks = active.words;
      const fullStr = toks.map((w) => w.text).join(' ');
      const textW = ctx.measureText(fullStr).width;
      const pillW = Math.min(1440, textW + 64), pillH = 66;
      const pillX = Math.max(42, (W - 340 - pillW) / 2 + 20), pillY = H - pillH - 30;
      fillRR(pillX, pillY, pillW, pillH, 22, 'rgba(10,15,30,0.92)', 'rgba(255,255,255,0.18)', 2);
      let dx = pillX + (pillW - textW) / 2;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      for (const w of toks) {
        const cur = speechElapsed >= w.start - 0.04 && speechElapsed <= w.start + w.dur + 0.12;
        const ww = ctx.measureText(w.text + ' ').width;
        if (cur) { fillRR(dx - 5, pillY + 10, ctx.measureText(w.text).width + 10, pillH - 20, 10, 'rgba(250,204,21,0.24)', null); ctx.fillStyle = '#FDE047'; }
        else ctx.fillStyle = '#F8FAFC';
        ctx.fillText(w.text, dx, pillY + pillH / 2 + 1);
        dx += ww;
      }
      ctx.restore();
    }

    for (let f = startFrame; f < endFrame; f++) {
      const t = f / fps;
      let sc = scenes[scenes.length - 1];
      for (const s of scenes) { if (t >= s.sceneStartSec && t < s.sceneEndSec) { sc = s; break; } }
      const lt = Math.max(0, t - sc.sceneStartSec);
      const dur = Math.max(0.5, sc.sceneEndSec - sc.sceneStartSec);
      const dark = sc.theme !== 'light_studio';

      ctx.drawImage(sc.theme === 'dark_myths' ? bgMyths : (dark ? bgDark : bgLight), 0, 0);
      drawTopBar(sc, t, dark);
      drawHeader(sc, lt, dark);
      drawMainStage(sc, lt, dur, dark);
      drawCallouts(sc, lt, dur, dark);

      // Bottom-right Score / Progress tracker
      fillRR(W - 348, H - 102, 306, 74, 20, 'rgba(15,23,42,0.92)', '#FACC15', 2.5);
      ctx.font = '800 19px "Segoe UI", sans-serif'; ctx.fillStyle = '#CBD5E1'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('PROGRESS:', W - 324, H - 65);
      fillRR(W - 190, H - 88, 128, 46, 14, 'rgba(250,204,21,0.16)', '#FDE047', 1.8);
      ctx.font = '900 24px "Segoe UI", sans-serif'; ctx.fillStyle = '#FDE047'; ctx.textAlign = 'center';
      ctx.fillText(`${Math.min(sc.number, stepCount)} / ${stepCount}`, W - 126, H - 65);

      drawSubtitles(sc, t - sc.speechStartSec);

      const imgData = ctx.getImageData(0, 0, W, H);
      const res = await fetch(`/frame/${f}`, { method: 'POST', body: imgData.data.buffer });
      if (!res.ok) throw new Error(`Frame ${f} failed (${res.status})`);
      if ((f - startFrame) % 12 === 11) await new Promise((r) => setTimeout(r, 1));
    }
    await fetch('/done', { method: 'POST' });
  } catch (err) {
    await reportError(err);
  }
})();
