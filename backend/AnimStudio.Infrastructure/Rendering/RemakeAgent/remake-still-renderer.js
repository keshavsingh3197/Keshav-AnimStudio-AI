// Universal High-CTR 16:9 Thumbnail & 1:1 Community Card Renderer for Remake Agent
(async () => {
  const reportError = async (err) => {
    try { await fetch('/error', { method: 'POST', body: String(err?.stack || err) }); } catch {}
  };
  try {
    const job = await (await fetch('/job.json')).json();
    const W = job.width || 1280;
    const H = job.height || 720;
    const canvas = document.getElementById('stage');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const loadImg = (name) => new Promise((res) => {
      if (!name) return res(null);
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = () => res(null);
      img.src = `/asset/${encodeURIComponent(name)}`;
    });
    const bgImg = await loadImg(job.bgAsset || '');

    function rr(x, y, w, h, r) {
      const k = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + k, y);
      ctx.arcTo(x + w, y, x + w, y + h, k);
      ctx.arcTo(x + w, y + h, x, y + h, k);
      ctx.arcTo(x, y + h, x, y, k);
      ctx.arcTo(x, y, x + w, y, k);
      ctx.closePath();
    }

    function fitFont(text, maxW, maxPx, minPx, weight = '900', family = '"Nirmala UI", "Segoe UI", sans-serif') {
      let sz = maxPx;
      while (sz > minPx) {
        ctx.font = `${weight} ${sz}px ${family}`;
        if (ctx.measureText(text).width <= maxW) break;
        sz -= 2;
      }
      return `${weight} ${sz}px ${family}`;
    }

    if (job.kind === 'community') {
      // 1:1 1080x1080 Community Promo Card
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#090F24');
      bg.addColorStop(0.5, '#111B36');
      bg.addColorStop(1, '#071D1B');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      if (bgImg) {
        ctx.save();
        ctx.globalAlpha = 0.22;
        const sc = Math.max(W / bgImg.width, H / bgImg.height) * 1.24;
        ctx.drawImage(bgImg, (W - bgImg.width * sc) / 2, (H - bgImg.height * sc) / 2, bgImg.width * sc, bgImg.height * sc);
        ctx.restore();
      }

      const g1 = ctx.createRadialGradient(220, 180, 20, 220, 180, 480);
      g1.addColorStop(0, 'rgba(239, 68, 68, 0.26)');
      g1.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H);

      const g2 = ctx.createRadialGradient(860, 860, 20, 860, 860, 500);
      g2.addColorStop(0, 'rgba(16, 185, 129, 0.28)');
      g2.addColorStop(1, 'rgba(16, 185, 129, 0)');
      ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);

      rr(36, 36, W - 72, H - 72, 42);
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)'; ctx.stroke();

      rr(W / 2 - 310, 74, 620, 56, 28);
      ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = fitFont(`▶  ${(job.brandLabel || 'ANIMSTUDIO CREATOR').toUpperCase()}  •  CHECKLIST`, 580, 24, 16, '800');
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(`▶  ${(job.brandLabel || 'ANIMSTUDIO CREATOR').toUpperCase()}  •  CHECKLIST`, W / 2, 102);

      const hl = job.cardHeadline || 'CREATOR GROWTH GUIDE';
      ctx.font = fitFont(hl, W - 150, 68, 36, '900');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(hl, W / 2, 206);

      const sub = job.cardSubheadline || 'Complete Step-by-Step Breakdown';
      ctx.font = fitFont(sub, W - 160, 48, 26, '900');
      const hlG = ctx.createLinearGradient(0, 250, 0, 316);
      hlG.addColorStop(0, '#FEF08A'); hlG.addColorStop(1, '#F59E0B');
      ctx.fillStyle = hlG;
      ctx.fillText(sub, W / 2, 284);

      rr(120, 348, W - 240, 118, 28);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)'; ctx.fill();
      ctx.lineWidth = 3.5; ctx.strokeStyle = '#34D399'; ctx.stroke();
      const scorePrompt = job.cardScorePrompt || 'Check Your Score & Vote Below!';
      ctx.font = fitFont(scorePrompt, W - 300, 42, 24, '900');
      ctx.fillStyle = '#6EE7B7';
      ctx.fillText(scorePrompt, W / 2, 407);

      const colors = ['#EF4444', '#F59E0B', '#10B981', '#8B5CF6'];
      const highlights = (job.cardHighlights || []).slice(0, 4);
      let y = 510;
      highlights.forEach((txt, idx) => {
        rr(88, y, W - 176, 94, 22);
        ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.stroke();

        rr(110, y + 22, 148, 50, 14);
        ctx.fillStyle = colors[idx % colors.length]; ctx.fill();
        ctx.font = '900 22px "Segoe UI", sans-serif'; ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center';
        ctx.fillText(`KEY #${idx + 1}`, 184, y + 47);

        ctx.textAlign = 'left';
        ctx.font = fitFont(txt, W - 400, 28, 19, '800');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(txt, 282, y + 47);
        y += 108;
      });

      rr(72, H - 126, W - 144, 68, 34);
      const ctaG = ctx.createLinearGradient(72, 0, W - 72, 0);
      ctaG.addColorStop(0, '#FACC15'); ctaG.addColorStop(1, '#10B981');
      ctx.fillStyle = ctaG; ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = '900 25px "Nirmala UI", "Segoe UI", sans-serif';
      ctx.fillStyle = '#090D1A';
      ctx.fillText('▶  FULL STEP-BY-STEP VIDEO LIVE NOW  •  VOTE & COMMENT!', W / 2, H - 92);
    } else {
      // 16:9 High-CTR Split Thumbnail (supersampled 2560x1440 or 1280x720)
      const S = W / 1280;
      if (bgImg) {
        const sc = Math.max(W / bgImg.width, H / bgImg.height) * 1.28;
        ctx.drawImage(bgImg, (W - bgImg.width * sc) / 2, (H - bgImg.height * sc) / 2, bgImg.width * sc, bgImg.height * sc);
        const gL = ctx.createLinearGradient(0, 0, W * 0.5, 0);
        gL.addColorStop(0, 'rgba(20, 5, 10, 0.50)'); gL.addColorStop(1, 'rgba(20, 5, 10, 0.08)');
        ctx.fillStyle = gL; ctx.fillRect(0, 0, W * 0.5, H);
        const gR = ctx.createLinearGradient(W * 0.5, 0, W, 0);
        gR.addColorStop(0, 'rgba(4, 24, 18, 0.08)'); gR.addColorStop(1, 'rgba(4, 24, 18, 0.52)');
        ctx.fillStyle = gR; ctx.fillRect(W * 0.5, 0, W * 0.5, H);
      } else {
        const bgL = ctx.createRadialGradient(W * 0.25, H * 0.55, 30 * S, W * 0.25, H * 0.55, W * 0.45);
        bgL.addColorStop(0, '#6B101E'); bgL.addColorStop(0.65, '#250810'); bgL.addColorStop(1, '#0F060A');
        ctx.fillStyle = bgL; ctx.fillRect(0, 0, W * 0.5, H);

        const bgR = ctx.createRadialGradient(W * 0.76, H * 0.52, 30 * S, W * 0.76, H * 0.52, W * 0.48);
        bgR.addColorStop(0, '#076E4E'); bgR.addColorStop(0.62, '#062C24'); bgR.addColorStop(1, '#041214');
        ctx.fillStyle = bgR; ctx.fillRect(W * 0.5, 0, W * 0.5, H);

        // Dramatic lightning split line for procedural mode
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(W * 0.51, H * 0.22);
        ctx.lineTo(W * 0.495, H * 0.48);
        ctx.lineTo(W * 0.515, H * 0.52);
        ctx.lineTo(W * 0.49, H);
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 6 * S;
        ctx.shadowColor = '#F59E0B'; ctx.shadowBlur = 24 * S;
        ctx.stroke();
        ctx.restore();
      }

      // Top dark readability scrim
      const topV = ctx.createLinearGradient(0, 0, 0, H * 0.34);
      topV.addColorStop(0, 'rgba(5, 8, 18, 0.92)'); topV.addColorStop(1, 'rgba(5, 8, 18, 0)');
      ctx.fillStyle = topV; ctx.fillRect(0, 0, W, H * 0.35);

      // Top Headline + Highlight Badge
      const topTxt = job.topHeadline || 'FIX THESE NOW!';
      const badgeTxt = job.highlightBadge || 'PRO GUIDE';
      ctx.textBaseline = 'middle';
      ctx.font = fitFont(topTxt, W * 0.64, 82 * S, 44 * S, '900');
      const tw = ctx.measureText(topTxt).width;
      ctx.font = `900 ${46 * S}px "Segoe UI", sans-serif`;
      const bw = ctx.measureText(badgeTxt).width + 46 * S;
      const startX = (W - (tw + bw + 24 * S)) / 2;

      rr(startX, 46 * S, bw, 84 * S, 20 * S);
      const pillG = ctx.createLinearGradient(0, 46 * S, 0, 130 * S);
      pillG.addColorStop(0, '#FDE047'); pillG.addColorStop(1, '#F59E0B');
      ctx.fillStyle = pillG; ctx.fill();
      ctx.textAlign = 'center'; ctx.fillStyle = '#090D1A';
      ctx.fillText(badgeTxt, startX + bw / 2, 89 * S);

      ctx.textAlign = 'left';
      ctx.font = fitFont(topTxt, W * 0.64, 82 * S, 44 * S, '900');
      ctx.lineWidth = 14 * S; ctx.strokeStyle = '#090D1A'; ctx.lineJoin = 'round';
      ctx.strokeText(topTxt, startX + bw + 24 * S, 89 * S);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(topTxt, startX + bw + 24 * S, 89 * S);

      // Left (OFF / Danger) & Right (ON / Win) 3D Cards
      const cardW = 470 * S, cardH = 340 * S, cardY = 266 * S;
      const drawSideCard = (x, isRight, metric, subline) => {
        ctx.save();
        rr(x, cardY, cardW, cardH, 30 * S);
        ctx.fillStyle = isRight ? 'rgba(4, 24, 18, 0.78)' : 'rgba(18, 6, 12, 0.78)';
        ctx.shadowColor = isRight ? 'rgba(16, 185, 129, 0.7)' : 'rgba(239, 68, 68, 0.65)';
        ctx.shadowBlur = 34 * S; ctx.fill(); ctx.shadowBlur = 0;
        ctx.lineWidth = 5 * S; ctx.strokeStyle = isRight ? '#10B981' : '#EF4444'; ctx.stroke();

        const togW = 274 * S, togH = 110 * S, togX = x + (cardW - togW) / 2, togY = cardY + 34 * S;
        rr(togX, togY, togW, togH, 55 * S);
        const tg = ctx.createLinearGradient(togX, togY, togX, togY + togH);
        if (isRight) { tg.addColorStop(0, '#34D399'); tg.addColorStop(1, '#047857'); }
        else { tg.addColorStop(0, '#EF4444'); tg.addColorStop(1, '#991B1B'); }
        ctx.fillStyle = tg; ctx.fill();
        ctx.lineWidth = 4 * S; ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.stroke();

        const knobX = isRight ? togX + togW - 58 * S : togX + 58 * S;
        ctx.beginPath(); ctx.arc(knobX, togY + togH / 2, 41 * S, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF'; ctx.fill();

        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `900 ${48 * S}px "Segoe UI", sans-serif`;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(isRight ? 'ON' : 'OFF', isRight ? togX + 90 * S : togX + 184 * S, togY + togH / 2 + 2 * S);

        ctx.font = fitFont(metric, cardW - 44 * S, 76 * S, 42 * S, '900');
        ctx.fillStyle = isRight ? '#6EE7B7' : '#FCA5A5';
        ctx.fillText(metric, x + cardW / 2, cardY + 218 * S);

        ctx.font = fitFont(subline, cardW - 48 * S, 32 * S, 20 * S, '800');
        ctx.fillStyle = isRight ? '#A7F3D0' : '#F87171';
        ctx.fillText(subline, x + cardW / 2, cardY + 290 * S);
        ctx.restore();
      };

      drawSideCard(56 * S, false, job.leftMetric || 'BEFORE ❌', job.leftSubline || 'Common Trap');
      drawSideCard(W - 56 * S - cardW, true, job.rightMetric || 'AFTER 🚀', job.rightSubline || 'Proven Fix');

      // Center transition arrow badge
      const midX = W * 0.5, midY = cardY + 90 * S;
      ctx.beginPath(); ctx.arc(midX, midY, 50 * S, 0, Math.PI * 2);
      ctx.fillStyle = '#FACC15'; ctx.fill();
      ctx.lineWidth = 6 * S; ctx.strokeStyle = '#FFFFFF'; ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.moveTo(midX - 22 * S, midY - 10 * S); ctx.lineTo(midX + 4 * S, midY - 10 * S);
      ctx.lineTo(midX + 4 * S, midY - 24 * S); ctx.lineTo(midX + 26 * S, midY);
      ctx.lineTo(midX + 4 * S, midY + 24 * S); ctx.lineTo(midX + 4 * S, midY + 10 * S);
      ctx.lineTo(midX - 22 * S, midY + 10 * S); ctx.closePath(); ctx.fill();

      // Bottom-left footer badge (keeps bottom-right clear for YouTube duration timestamp)
      const foot = job.footerTag || 'STEP-BY-STEP GUIDE';
      rr(56 * S, H - 72 * S, 540 * S, 50 * S, 25 * S);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)'; ctx.fill();
      ctx.lineWidth = 2.5 * S; ctx.strokeStyle = 'rgba(250, 204, 21, 0.78)'; ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = fitFont(foot, 500 * S, 24 * S, 16 * S, '800');
      ctx.fillStyle = '#FDE047';
      ctx.fillText(foot, (56 + 270) * S, H - 47 * S);
    }

    const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
    await fetch('/still', { method: 'POST', body: await blob.arrayBuffer() });
  } catch (err) {
    await reportError(err);
  }
})();
