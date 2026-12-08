// Universal 1080x1920 30fps Vertical Companion Short Renderer for AnimStudio Remake Agent
(async () => {
  const reportError = async (err) => {
    try { await fetch('/error', { method: 'POST', body: String(err?.stack || err) }); } catch {}
  };
  try {
    const job = await (await fetch('/job.json')).json();
    const W = job.width || 1080;
    const H = job.height || 1920;
    const fps = job.fps || 24;
    const totalSec = job.totalDurationSec || 10;
    const totalFrames = Math.ceil(totalSec * fps);
    const scenes = job.scenes || [];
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
    const bgImg = await loadImg(job.bgAsset || '');

    for (const sc of scenes) {
      let words = sc.words || [];
      if (!words.length && sc.narration) {
        const toks = String(sc.narration).trim().split(/\s+/).filter(Boolean);
        const dur = Math.max(1, sc.speechDurationSec || (sc.sceneEndSec - sc.sceneStartSec));
        const totalW = toks.reduce((a, b) => a + Math.max(2, b.length), 0) || 1;
        let curT = 0;
        words = toks.map((tk) => { const d = (Math.max(2, tk.length) / totalW) * dur; const w = { start: curT, dur: d, text: tk }; curT += d; return w; });
      }
      const chunks = []; let cur = [], chars = 0;
      for (const w of words) {
        if (cur.length && (chars + w.text.length > 24 || cur.length >= 4)) {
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
      ctx.beginPath(); ctx.moveTo(x + k, y); ctx.arcTo(x + w, y, x + w, y + h, k);
      ctx.arcTo(x + w, y + h, x, y + h, k); ctx.arcTo(x, y + h, x, y, k); ctx.arcTo(x, y, x + w, y, k); ctx.closePath();
    }
    function fillRR(x, y, w, h, r, fill, stroke, lw = 2) {
      rr(x, y, w, h, r);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    }
    function fitFont(text, maxW, maxPx, minPx, weight = '900') {
      let sz = maxPx;
      while (sz > minPx) { ctx.font = `${weight} ${sz}px "Nirmala UI", "Segoe UI", sans-serif`; if (ctx.measureText(text).width <= maxW) break; sz -= 2; }
      return `${weight} ${sz}px "Nirmala UI", "Segoe UI", sans-serif`;
    }

    // Pre-bake base background
    const bgCanvas = document.createElement('canvas'); bgCanvas.width = W; bgCanvas.height = H;
    const bc = bgCanvas.getContext('2d');
    const bg = bc.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#070B19'); bg.addColorStop(0.5, '#111936'); bg.addColorStop(1, '#08131E');
    bc.fillStyle = bg; bc.fillRect(0, 0, W, H);
    if (bgImg) {
      bc.globalAlpha = 0.24;
      const s = Math.max(W / bgImg.width, H / bgImg.height) * 1.24;
      bc.drawImage(bgImg, (W - bgImg.width * s) / 2, (H - bgImg.height * s) / 2, bgImg.width * s, bgImg.height * s);
      bc.globalAlpha = 1;
    }

    for (let f = 0; f < totalFrames; f++) {
      const t = f / fps;
      let sc = scenes[scenes.length - 1];
      for (const s of scenes) { if (t >= s.sceneStartSec && t < s.sceneEndSec) { sc = s; break; } }
      const lt = Math.max(0, t - sc.sceneStartSec);
      const dur = Math.max(0.5, sc.sceneEndSec - sc.sceneStartSec);
      const accent = sc.accentHex || '#EF4444';

      ctx.drawImage(bgCanvas, 0, 0);
      const orb = ctx.createRadialGradient(W / 2, 520, 30, W / 2, 520, 560);
      orb.addColorStop(0, accent + '3A'); orb.addColorStop(1, '#00000000');
      ctx.fillStyle = orb; ctx.fillRect(0, 0, W, H);

      const progW = W - 120;
      fillRR(60, 128, progW, 14, 7, 'rgba(255,255,255,0.16)', null);
      fillRR(60, 128, Math.max(14, progW * (t / totalSec)), 14, 7, accent, null);

      fillRR(60, 166, 330, 48, 24, 'rgba(255,255,255,0.10)', 'rgba(255,255,255,0.22)', 2);
      ctx.font = '800 21px "Segoe UI", sans-serif'; ctx.fillStyle = '#F8FAFC'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`▶ ${brandLabel.slice(0, 18)}`, 225, 190);

      const pop = easeBack(lt / 0.35);
      ctx.save(); ctx.translate(W / 2, 302); ctx.scale(clamp(pop, 0.7, 1.04), clamp(pop, 0.7, 1.04));
      ctx.font = '900 30px "Segoe UI", sans-serif';
      const bw = Math.min(W - 140, ctx.measureText(sc.badge || 'TIP').width + 68);
      fillRR(-bw / 2, -35, bw, 70, 35, accent, '#FFFFFF', 3);
      ctx.fillStyle = accent === '#FACC15' ? '#090D1A' : '#FFFFFF';
      ctx.fillText(sc.badge || 'TIP', 0, 2);
      ctx.restore();

      ctx.save(); ctx.globalAlpha = easeOut(lt / 0.3); ctx.textAlign = 'center';
      ctx.font = fitFont(sc.headline || '', W - 120, 70, 38, '900');
      ctx.lineWidth = 10; ctx.strokeStyle = '#070B19'; ctx.strokeText(sc.headline || '', W / 2, 438);
      ctx.fillStyle = '#FFFFFF'; ctx.fillText(sc.headline || '', W / 2, 438);
      ctx.font = fitFont(sc.subline || '', W - 120, 36, 22, '800');
      ctx.fillStyle = '#FDE047'; ctx.fillText(sc.subline || '', W / 2, 518);
      ctx.restore();

      const cardX = 64, cardY = 594, cardW = W - 180, cardH = 540;
      fillRR(cardX, cardY, cardW, cardH, 34, 'rgba(15,23,42,0.92)', accent, 4);
      fillRR(cardX + 24, cardY + 26, cardW - 48, 60, 18, 'rgba(255,255,255,0.08)', null);
      ctx.font = '800 24px "Segoe UI", sans-serif'; ctx.fillStyle = '#93C5FD'; ctx.textAlign = 'left';
      ctx.fillText(`⚙  ${sc.pathLabel || brandLabel}`, cardX + 44, cardY + 56);

      const rows = [
        { k: sc.wrongLabel || 'Before', v: sc.wrongValue || 'Mistake ❌', bad: true },
        { k: sc.rightLabel || 'After', v: sc.rightValue || 'Winning Fix ✅', bad: false }
      ];
      rows.forEach((row, rIdx) => {
        const delay = rIdx === 0 ? 0.3 : dur * 0.4;
        const rp = easeBack((lt - delay) / 0.4);
        const ry = cardY + 120 + rIdx * 194;
        ctx.save(); ctx.globalAlpha = clamp((lt - delay + 0.1) / 0.25, 0.24, 1);
        ctx.translate(cardX + 28, ry + (1 - clamp(rp, 0, 1)) * 22);
        fillRR(0, 0, cardW - 56, 166, 24, row.bad ? 'rgba(127,29,29,0.55)' : 'rgba(6,78,59,0.62)', row.bad ? '#EF4444' : '#10B981', 3.5);
        ctx.font = '800 28px "Segoe UI", sans-serif'; ctx.fillStyle = '#E2E8F0'; ctx.textAlign = 'left';
        ctx.fillText(row.k, 26, 50);
        ctx.font = fitFont(row.v, cardW - 110, 38, 22, '900');
        ctx.fillStyle = row.bad ? '#FCA5A5' : '#6EE7B7';
        ctx.fillText(row.v, 26, 116);
        ctx.restore();
      });

      const se = t - sc.speechStartSec;
      const chunks = sc._chunks || [];
      let activeCh = null;
      for (const ch of chunks) { if (se >= ch.start - 0.1 && se <= ch.end + 0.3) { activeCh = ch; break; } }
      if (activeCh) {
        ctx.font = '900 46px "Nirmala UI", "Segoe UI", sans-serif';
        const fullTxt = activeCh.words.map((w) => w.text).join(' ');
        const tw = ctx.measureText(fullTxt).width;
        const pw = Math.min(W - 140, tw + 64), px = (W - 60 - pw) / 2, py = 1265;
        fillRR(px, py, pw, 110, 28, 'rgba(6,10,24,0.94)', '#FACC15', 3.5);
        let dx = px + (pw - tw) / 2;
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        for (const w of activeCh.words) {
          const cur = se >= w.start - 0.04 && se <= w.start + w.dur + 0.1;
          const ww = ctx.measureText(w.text + ' ').width;
          ctx.fillStyle = cur ? '#FDE047' : '#FFFFFF';
          ctx.fillText(w.text, dx, py + 55);
          dx += ww;
        }
      }

      fillRR(64, 1435, W - 180, 70, 35, 'rgba(250,204,21,0.18)', '#FACC15', 2.5);
      ctx.font = '800 26px "Nirmala UI", "Segoe UI", sans-serif'; ctx.fillStyle = '#FEF08A'; ctx.textAlign = 'center';
      ctx.fillText('👇 Full Step-by-Step Guide Live on Channel!', 64 + (W - 180) / 2, 1470);

      const imgData = ctx.getImageData(0, 0, W, H);
      const res = await fetch(`/frame/${f}`, { method: 'POST', body: imgData.data.buffer });
      if (!res.ok) throw new Error(`Short frame ${f} failed`);
      if (f % 12 === 11) await new Promise((r) => setTimeout(r, 1));
    }
    await fetch('/done', { method: 'POST' });
  } catch (err) {
    await reportError(err);
  }
})();
