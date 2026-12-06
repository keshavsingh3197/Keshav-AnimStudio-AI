(async () => {
  const reportError = async (err) => {
    try {
      await fetch('/error', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: String(err && (err.stack || err.message) ? (err.stack || err.message) : err),
      });
    } catch { /* ignore */ }
  };

  try {
    const jobRes = await fetch('/job.json');
    if (!jobRes.ok) throw new Error(`Failed loading /job.json (${jobRes.status})`);
    const job = await jobRes.json();

    const width = job.width | 0;
    const height = job.height | 0;
    const fps = job.fps || 30;
    const totalFrames = job.totalFrames | 0;
    const isPortrait = height > width;

    const canvas = document.getElementById('stage');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true, alpha: false });
    if (!ctx) throw new Error('2D canvas context unavailable.');

    const loadImage = (fileName) => {
      if (!fileName) return Promise.resolve(null);
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = `/asset/${encodeURIComponent(fileName)}`;
      });
    };

    const uniqueNames = new Set();
    if (job.presenterClosed) uniqueNames.add(job.presenterClosed);
    if (job.presenterOpen) uniqueNames.add(job.presenterOpen);
    for (const s of job.uiSteps || []) {
      if (s.screenshotFileName) uniqueNames.add(s.screenshotFileName);
      for (const sf of s.subFrameFileNames || []) {
        if (sf) uniqueNames.add(sf);
      }
      if (s.clipFramePrefix && s.clipFrameCount > 0) {
        for (let k = 1; k <= s.clipFrameCount; k++) {
          uniqueNames.add(`${s.clipFramePrefix}${String(k).padStart(4, '0')}.jpg`);
        }
      }
    }

    const imageCache = new Map();
    const allNames = [...uniqueNames];
    const batchSize = 24;
    for (let i = 0; i < allNames.length; i += batchSize) {
      const slice = allNames.slice(i, i + batchSize);
      await Promise.all(slice.map(async (name) => {
        imageCache.set(name, await loadImage(name));
      }));
    }

    const presenterClosedImg = imageCache.get(job.presenterClosed) || null;
    const presenterOpenImg = imageCache.get(job.presenterOpen) || presenterClosedImg;

    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
    const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
    const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
    const easeInOutCubic = (t) => {
      const x = clamp(t, 0, 1);
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    };

    function roundRectPath(x, y, w, h, r) {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }

    function fillRoundRect(x, y, w, h, r, fillStyle, strokeStyle, lineWidth = 2) {
      roundRectPath(x, y, w, h, r);
      if (fillStyle) {
        ctx.fillStyle = fillStyle;
        ctx.fill();
      }
      if (strokeStyle) {
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      }
    }

    function wrapLines(text, maxWidth, font) {
      ctx.font = font;
      const words = String(text || '').split(/\s+/).filter(Boolean);
      const lines = [];
      let current = '';
      for (const word of words) {
        const candidate = current ? `${current} ${word}` : word;
        if (ctx.measureText(candidate).width <= maxWidth) {
          current = candidate;
        } else {
          if (current) lines.push(current);
          current = word;
        }
      }
      if (current) lines.push(current);
      return lines;
    }

    function drawCenteredText(text, cx, y, maxWidth, font, color, lineHeight) {
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const lines = wrapLines(text, maxWidth, font);
      lines.forEach((line, i) => ctx.fillText(line, cx, y + i * lineHeight));
      return lines.length * lineHeight;
    }

    function drawBackground(timeSec) {
      const grad = ctx.createLinearGradient(0, 0, width * 0.4, height);
      grad.addColorStop(0, '#070B18');
      grad.addColorStop(0.55, '#0F1830');
      grad.addColorStop(1, '#080D1C');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Subtle animated creator neon studio orbs
      const orb1 = ctx.createRadialGradient(
        width * (0.22 + 0.04 * Math.sin(timeSec * 0.6)),
        height * 0.16,
        20,
        width * 0.25,
        height * 0.16,
        width * 0.65
      );
      orb1.addColorStop(0, 'rgba(56, 189, 248, 0.18)');
      orb1.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = orb1;
      ctx.fillRect(0, 0, width, height);

      const orb2 = ctx.createRadialGradient(
        width * (0.82 - 0.03 * Math.cos(timeSec * 0.5)),
        height * 0.68,
        20,
        width * 0.80,
        height * 0.68,
        width * 0.58
      );
      orb2.addColorStop(0, 'rgba(244, 63, 94, 0.16)');
      orb2.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.fillStyle = orb2;
      ctx.fillRect(0, 0, width, height);

      // Drifting crisp studio grid
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
      ctx.lineWidth = 1;
      const step = isPortrait ? 64 : 72;
      const shiftY = (timeSec * 14) % step;
      for (let x = 0; x <= width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = -step + shiftY; y <= height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
    }

    function drawTopHeader(badgeText, titleText, activeStepIndex, totalSteps) {
      const topY = isPortrait ? 115 : 42;
      const badgeFont = `700 ${isPortrait ? 24 : 20}px "Segoe UI", Arial, sans-serif`;
      ctx.font = badgeFont;
      const pillW = Math.min(width - 96, ctx.measureText(badgeText).width + 58);
      const pillX = (width - pillW) / 2;
      const pillGrad = ctx.createLinearGradient(pillX, topY, pillX + pillW, topY);
      pillGrad.addColorStop(0, '#0284C7');
      pillGrad.addColorStop(1, '#E11D48');
      fillRoundRect(pillX, topY, pillW, 48, 24, pillGrad, 'rgba(255,255,255,0.22)', 1.5);
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeText, width / 2, topY + 25);

      const headlineY = topY + 66;
      const titleFont = `800 ${isPortrait ? 44 : 40}px "Segoe UI", Arial, sans-serif`;
      const usedH = drawCenteredText(
        titleText,
        width / 2,
        headlineY,
        width - (isPortrait ? 96 : 160),
        titleFont,
        '#F8FAFC',
        isPortrait ? 54 : 48
      );

      if (totalSteps > 0 && activeStepIndex >= 0) {
        const dotY = headlineY + usedH + 18;
        const barW = Math.min(width - 140, totalSteps * 130);
        const startX = (width - barW) / 2;
        const segW = barW / totalSteps;
        for (let i = 0; i < totalSteps; i++) {
          const sx = startX + i * segW + 6;
          const sw = segW - 12;
          const done = i < activeStepIndex;
          const active = i === activeStepIndex;
          fillRoundRect(
            sx,
            dotY,
            sw,
            10,
            5,
            active ? '#38BDF8' : done ? '#22C55E' : 'rgba(148, 163, 184, 0.25)',
            null
          );
        }
        return dotY + 28;
      }
      return headlineY + usedH + 20;
    }

    function drawHookScene(tScene, durScene, amp, timeSec) {
      const contentY = drawTopHeader(job.hookBadge || 'CREATOR HACK', job.title, -1, 0);
      const cardX = isPortrait ? 64 : 130;
      const cardW = isPortrait ? width - 128 : width - 480;
      const cardY = contentY + 28;
      const cardH = isPortrait ? 660 : 480;
      const enter = easeOutCubic(tScene / 0.6);

      ctx.save();
      ctx.globalAlpha = enter;
      fillRoundRect(cardX, cardY, cardW, cardH, 30, 'rgba(15, 23, 42, 0.88)', 'rgba(56, 189, 248, 0.45)', 2.5);

      // Animated YouTube red + Studio speed ring graphic
      const badgeCx = cardX + cardW / 2;
      const badgeCy = cardY + (isPortrait ? 190 : 155);
      const pulse = 1 + 0.05 * Math.sin(timeSec * 5) + amp * 0.08;

      ctx.save();
      ctx.translate(badgeCx, badgeCy);
      ctx.scale(pulse, pulse);
      fillRoundRect(-92, -62, 184, 124, 32, '#EF4444', 'rgba(255,255,255,0.28)', 2);
      ctx.beginPath();
      ctx.moveTo(-20, -28);
      ctx.lineTo(36, 0);
      ctx.lineTo(-20, 28);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.restore();

      drawCenteredText(
        'STOP RETYPING EVERY UPLOAD',
        badgeCx,
        badgeCy + 95,
        cardW - 80,
        `800 ${isPortrait ? 38 : 34}px "Segoe UI", Arial, sans-serif`,
        '#38BDF8',
        46
      );
      drawCenteredText(
        'Auto-Fill Description, Tags & Visibility (Browser + Mobile Guide)',
        badgeCx,
        badgeCy + 158,
        cardW - 96,
        `600 ${isPortrait ? 27 : 23}px "Segoe UI", Arial, sans-serif`,
        '#CBD5E1',
        36
      );

      // Animated live equalizer wave reacting to speech envelope
      const eqY = cardY + cardH - 120;
      const barCount = 26;
      const eqW = cardW - 140;
      const eqX = cardX + 70;
      const bw = eqW / barCount;
      for (let i = 0; i < barCount; i++) {
        const wave = 0.22 + Math.abs(Math.sin(timeSec * 6.5 + i * 0.52)) * (0.28 + amp * 0.72);
        const bh = clamp(wave * 78, 12, 82);
        fillRoundRect(
          eqX + i * bw + 4,
          eqY + (82 - bh) / 2,
          bw - 8,
          bh,
          4,
          i % 3 === 0 ? '#F43F5E' : '#38BDF8',
          null
        );
      }

      // Privacy badge
      const privText = 'Live UI Walkthrough • Personal Email Masked';
      ctx.font = '700 22px "Segoe UI", Arial, sans-serif';
      const privW = Math.min(cardW - 40, ctx.measureText(privText).width + 64);
      fillRoundRect(cardX + (cardW - privW) / 2, cardY + cardH - 36, privW, 52, 26, '#0F172A', '#22C55E', 2);
      ctx.fillStyle = '#86EFAC';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(privText, badgeCx, cardY + cardH - 10);
      ctx.restore();
    }

    function drawStatsScene(tScene) {
      const contentY = drawTopHeader('CREATOR EFFICIENCY STATS', 'Why Top Channels Set Upload Defaults', -1, 0);
      const stats = job.stats || [];
      const marginX = isPortrait ? 62 : 110;
      const usableW = isPortrait ? width - marginX * 2 : width - marginX - 380;
      let cursorY = contentY + 24;

      stats.forEach((stat, idx) => {
        const delay = idx * 0.35;
        const p = easeOutCubic((tScene - delay) / 1.15);
        const cardH = isPortrait ? 185 : 132;
        if (p > 0.02) {
          ctx.save();
          ctx.globalAlpha = clamp(p * 1.4, 0, 1);
          const slideX = (1 - p) * 45;
          fillRoundRect(
            marginX + slideX,
            cursorY,
            usableW,
            cardH,
            24,
            'rgba(15, 23, 42, 0.90)',
            stat.accentHex || '#38BDF8',
            2
          );

          const displayed = Math.round(stat.value * p);
          const bigText = `${displayed}${stat.suffix || ''}`;
          ctx.fillStyle = stat.accentHex || '#38BDF8';
          ctx.font = `900 ${isPortrait ? 62 : 46}px "Segoe UI", Arial, sans-serif`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(bigText, marginX + slideX + 34, cursorY + cardH * 0.40);

          const metricW = ctx.measureText(bigText).width;
          const labelX = marginX + slideX + Math.max(210, metricW + 58);
          ctx.fillStyle = '#F8FAFC';
          ctx.font = `700 ${isPortrait ? 30 : 24}px "Segoe UI", Arial, sans-serif`;
          ctx.fillText(stat.label, labelX, cursorY + cardH * 0.33);

          ctx.fillStyle = '#94A3B8';
          ctx.font = `500 ${isPortrait ? 22 : 18}px "Segoe UI", Arial, sans-serif`;
          ctx.fillText(stat.subtext, labelX, cursorY + cardH * 0.60);

          // Animated progress bar along card bottom
          const barX = marginX + slideX + 34;
          const barW = usableW - 68;
          const barY = cursorY + cardH - 30;
          fillRoundRect(barX, barY, barW, 14, 7, 'rgba(148, 163, 184, 0.18)', null);
          fillRoundRect(barX, barY, Math.max(16, barW * clamp(stat.barRatio * p, 0, 1)), 14, 7, stat.accentHex || '#38BDF8', null);
          ctx.restore();
        }
        cursorY += cardH + (isPortrait ? 24 : 18);
      });

      // Animated Before vs After comparison panel
      const compP = easeOutCubic((tScene - 1.2) / 1.3);
      if (compP > 0.02) {
        const compH = isPortrait ? 225 : 168;
        ctx.save();
        ctx.globalAlpha = compP;
        fillRoundRect(marginX, cursorY + 6, usableW, compH, 24, 'rgba(15, 23, 42, 0.92)', 'rgba(148, 163, 184, 0.35)', 2);
        ctx.fillStyle = '#E2E8F0';
        ctx.font = `700 ${isPortrait ? 24 : 20}px "Segoe UI", Arial, sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('TIME SPENT SETTING UP EACH UPLOAD', marginX + 30, cursorY + 26);

        const maxBarW = usableW - 60;
        const b1Y = cursorY + (isPortrait ? 76 : 62);
        ctx.fillStyle = '#FCA5A5';
        ctx.font = `600 ${isPortrait ? 22 : 18}px "Segoe UI", Arial, sans-serif`;
        ctx.fillText(`${job.beforeLabel} — ${job.beforeMetric}`, marginX + 30, b1Y);
        fillRoundRect(marginX + 30, b1Y + 30, maxBarW, 18, 9, 'rgba(255,255,255,0.08)', null);
        fillRoundRect(marginX + 30, b1Y + 30, maxBarW * (job.beforeRatio || 0.9) * compP, 18, 9, '#F43F5E', null);

        const b2Y = b1Y + (isPortrait ? 72 : 52);
        ctx.fillStyle = '#86EFAC';
        ctx.font = `700 ${isPortrait ? 22 : 18}px "Segoe UI", Arial, sans-serif`;
        ctx.fillText(`${job.afterLabel} — ${job.afterMetric}`, marginX + 30, b2Y);
        fillRoundRect(marginX + 30, b2Y + 30, maxBarW, 18, 9, 'rgba(255,255,255,0.08)', null);
        fillRoundRect(marginX + 30, b2Y + 30, Math.max(24, maxBarW * (job.afterRatio || 0.2) * compP), 18, 9, '#22C55E', null);
        ctx.restore();
      }
    }

    function drawImageWithContainOrCover(img, viewX, viewY, viewW, viewH, step, tStep, durStep, timeSec, useContain) {
      if (!img) return;
      ctx.save();
      roundRectPath(viewX, viewY, viewW, viewH, 14);
      ctx.clip();

      const zoomProgress = easeInOutCubic(tStep / Math.min(2.2, Math.max(0.9, durStep * 0.45)));
      const fx = clamp(step.focusX ?? 0.25, 0, 0.9);
      const fy = clamp(step.focusY ?? 0.25, 0, 0.9);
      const fw = clamp(step.focusW ?? 0.45, 0.12, 1.0);
      const fh = clamp(step.focusH ?? 0.45, 0.10, 1.0);

      const hasClip = step.clipFramePrefix && step.clipFrameCount > 0;
      const containScale = Math.min(viewW / img.width, viewH / img.height);
      const coverScale = Math.max(viewW / img.width, viewH / img.height);
      let baseScale;
      let zoomScale;
      if (useContain || hasClip) {
        baseScale = containScale;
        zoomScale = containScale;
      } else {
        // Fit wide desktop dialogs cleanly inside 9:16 frames without clipping edge labels
        const safeFitScale = Math.min(viewW / Math.max(240, fw * img.width + 110), viewH / Math.max(180, fh * img.height + 70));
        baseScale = isPortrait && img.width > viewW * 1.1 ? containScale : coverScale;
        const maxZoom = isPortrait && img.width > viewW * 1.1 ? clamp(safeFitScale, containScale, coverScale * 1.18) : clamp(Math.min(1 / (fw + 0.14), 1 / (fh + 0.14)), 1.05, 1.55);
        zoomScale = lerp(baseScale, Math.max(baseScale, maxZoom), zoomProgress);
      }
      const drawnW = img.width * zoomScale;
      const drawnH = img.height * zoomScale;

      const focusCenterX = fx + fw / 2;
      const focusCenterY = fy + fh / 2;
      const fullCenterOffsetX = (viewW - drawnW) / 2;
      const fullCenterOffsetY = (viewH - drawnH) / 2;
      const targetOffsetX = drawnW <= viewW ? fullCenterOffsetX : clamp(viewW / 2 - focusCenterX * drawnW, viewW - drawnW, 0);
      const targetOffsetY = drawnH <= viewH ? fullCenterOffsetY : clamp(viewH / 2 - focusCenterY * drawnH, viewH - drawnH, 0);

      const drawX = viewX + lerp(fullCenterOffsetX, hasClip || useContain ? fullCenterOffsetX : targetOffsetX, zoomProgress);
      const drawY = viewY + lerp(fullCenterOffsetY, hasClip || useContain ? fullCenterOffsetY : targetOffsetY, zoomProgress);

      ctx.fillStyle = '#090D16';
      ctx.fillRect(viewX, viewY, viewW, viewH);
      ctx.drawImage(img, drawX, drawY, drawnW, drawnH);

      // Progressive subframe gentle fade when moving between recorded milestone frames
      const subFrames = step.subFrameFileNames || [];
      let clickPhase = tStep - 1.25;
      if (!hasClip && subFrames.length > 1) {
        const segDur = Math.max(0.6, durStep / subFrames.length);
        const segIdx = Math.min(subFrames.length - 1, Math.floor(tStep / segDur));
        const segLocal = tStep - segIdx * segDur;
        clickPhase = segLocal - 0.18;
        if (segIdx > 0 && segLocal < 0.22) {
          const prevImg = imageCache.get(subFrames[segIdx - 1]);
          if (prevImg) {
            ctx.save();
            ctx.globalAlpha = 1 - clamp(segLocal / 0.22, 0, 1);
            ctx.drawImage(prevImg, drawX, drawY, drawnW, drawnH);
            ctx.restore();
          }
        }
      }

      // Apply normalized privacy mask rectangles (e.g., mobile notification bar, email/account bar)
      const masks = [...(step.maskRects || [])];
      if (step.frameDevice === 'mobile' && hasClip) {
        masks.push({ x: 0, y: 0, w: 1, h: 0.048 });
      }
      for (const m of masks) {
        const mx = drawX + clamp(m.x ?? 0, 0, 1) * drawnW;
        const my = drawY + clamp(m.y ?? 0, 0, 1) * drawnH;
        const mw = clamp(m.w ?? 0, 0, 1) * drawnW;
        const mh = clamp(m.h ?? 0, 0, 1) * drawnH;
        fillRoundRect(mx, my, mw, mh, 8, 'rgba(15, 23, 42, 0.94)', 'rgba(148, 163, 184, 0.28)', 1);
      }

      // Soft spotlight dim outside focus region + pulsing focus box (for Studio screenshot steps)
      const boxX = drawX + fx * drawnW;
      const boxY = drawY + fy * drawnH;
      const boxW = fw * drawnW;
      const boxH = fh * drawnH;

      if (!hasClip) {
        ctx.fillStyle = `rgba(2, 6, 23, ${0.34 * zoomProgress})`;
        ctx.fillRect(viewX, viewY, viewW, Math.max(0, boxY - viewY));
        ctx.fillRect(viewX, boxY + boxH, viewW, Math.max(0, viewY + viewH - (boxY + boxH)));
        ctx.fillRect(viewX, boxY, Math.max(0, boxX - viewX), boxH);
        ctx.fillRect(boxX + boxW, boxY, Math.max(0, viewX + viewW - (boxX + boxW)), boxH);
      }

      const glowAlpha = 0.68 + 0.32 * Math.sin(timeSec * 6);
      roundRectPath(boxX, boxY, boxW, boxH, 14);
      ctx.strokeStyle = `rgba(56, 189, 248, ${glowAlpha})`;
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Animated cursor gliding toward focus target + click ripple
      const moveP = easeOutCubic((tStep - 0.25) / 0.85);
      const cx = lerp(viewX + viewW * 0.78, boxX + boxW * 0.55, moveP);
      const cy = lerp(viewY + viewH * 0.85, boxY + boxH * 0.55, moveP);
      const modClick = ((clickPhase % 2.4) + 2.4) % 2.4;
      if (clickPhase >= 0 && modClick < 0.72) {
        const rp = modClick / 0.72;
        ctx.beginPath();
        ctx.arc(cx, cy, 14 + rp * 40, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(244, 63, 94, ${1 - rp})`;
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      ctx.save();
      ctx.translate(cx, cy);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 32);
      ctx.lineTo(9, 24);
      ctx.lineTo(18, 37);
      ctx.lineTo(23, 33);
      ctx.lineTo(15, 21);
      ctx.lineTo(26, 19);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      if (step.cursorLabel) {
        const lbl = step.cursorLabel;
        ctx.font = '700 17px "Segoe UI", Arial, sans-serif';
        const lw = ctx.measureText(lbl).width + 24;
        const labelOffsetX = cx + lw + 30 > viewX + viewW ? -(lw + 12) : 24;
        fillRoundRect(labelOffsetX, 24, lw, 32, 16, '#E11D48', '#FFFFFF', 1.5);
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lbl, labelOffsetX + lw / 2, 40);
      }
      ctx.restore();
      ctx.restore();
    }

    function resolveStepMediaImage(step, stepIndex, tStep, durStep) {
      if (step.clipFramePrefix && step.clipFrameCount > 0) {
        const clipFps = step.clipFps || 12;
        const k = Math.min(step.clipFrameCount, Math.max(1, Math.floor(tStep * clipFps) + 1));
        const key = `${step.clipFramePrefix}${String(k).padStart(4, '0')}.jpg`;
        const clipImg = imageCache.get(key);
        if (clipImg) return clipImg;
      }
      const subFrames = step.subFrameFileNames || [];
      if (subFrames.length > 0) {
        const segDur = Math.max(0.6, durStep / subFrames.length);
        const segIdx = Math.min(subFrames.length - 1, Math.floor(tStep / segDur));
        const subImg = imageCache.get(subFrames[segIdx]);
        if (subImg) return subImg;
      }
      return imageCache.get(step.screenshotFileName) || null;
    }

    function drawUiStepScene(step, stepIndex, totalSteps, tStep, durStep, timeSec) {
      const contentY = drawTopHeader(step.badge, step.headline, stepIndex, totalSteps);

      ctx.fillStyle = '#BAE6FD';
      ctx.font = `600 ${isPortrait ? 25 : 22}px "Segoe UI", Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(step.subline || '', width / 2, contentY);

      const shot = resolveStepMediaImage(step, stepIndex, tStep, durStep);
      const isMobileFrame = step.frameDevice === 'mobile';

      if (isMobileFrame) {
        const phoneW = isPortrait ? 520 : 388;
        const phoneH = isPortrait ? 865 : 648;
        const phoneX = isPortrait ? (width - phoneW) / 2 : 96;
        const phoneY = contentY + (isPortrait ? 44 : 42);

        // Sleek titanium smartphone bezel
        fillRoundRect(phoneX - 10, phoneY - 10, phoneW + 20, phoneH + 20, 48, '#090D16', 'rgba(56, 189, 248, 0.55)', 2.5);
        fillRoundRect(phoneX, phoneY, phoneW, phoneH, 38, '#0F172A', 'rgba(148, 163, 184, 0.35)', 1.5);
        // Clean phone speaker notch hiding system status bar area
        fillRoundRect(phoneX + phoneW / 2 - 74, phoneY + 12, 148, 22, 11, '#020617', 'rgba(51, 65, 85, 0.7)', 1);

        const viewX = phoneX + 12;
        const viewY = phoneY + 44;
        const viewW = phoneW - 24;
        const viewH = phoneH - 60;
        drawImageWithContainOrCover(shot, viewX, viewY, viewW, viewH, step, tStep, durStep, timeSec, true);

        // Mobile reality callout panel on wide 16:9 layout beside smartphone
        if (!isPortrait) {
          const cardX = phoneX + phoneW + 52;
          const cardW = width - cardX - 360;
          const cardY = phoneY + 24;
          const cardH = phoneH - 48;
          fillRoundRect(cardX, cardY, cardW, cardH, 26, 'rgba(15, 23, 42, 0.92)', 'rgba(56, 189, 248, 0.4)', 2);
          ctx.fillStyle = '#38BDF8';
          ctx.font = '800 22px "Segoe UI", Arial, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText('ANDROID / MOBILE REALITY CHECK', cardX + 34, cardY + 34);

          const tips = [
            { tag: 'AUTO-FILL', color: '#22C55E', title: 'Mobile Chrome → Desktop Site', desc: 'Open studio.youtube.com with Desktop Site checked — all Upload Defaults auto-fill cleanly!' },
            { tag: 'APP TIP', color: '#F59E0B', title: 'Native YouTube App (+)', desc: 'YouTube app ignores web Upload Defaults — pin your template in Gboard Clipboard for 1-tap paste.' },
            { tag: 'SAVED', color: '#38BDF8', title: 'Draft Syncs Back to Studio', desc: 'Open YouTube Studio afterwards to review Unlisted visibility, tags, category & publish cleanly.' }
          ];
          let ty = cardY + 94;
          for (const tip of tips) {
            fillRoundRect(cardX + 30, ty, cardW - 60, 148, 18, 'rgba(30, 41, 59, 0.78)', 'rgba(148, 163, 184, 0.22)', 1.5);
            fillRoundRect(cardX + 48, ty + 20, 126, 30, 15, tip.color, null);
            ctx.fillStyle = '#090D16';
            ctx.font = '800 15px "Segoe UI", Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(tip.tag, cardX + 111, ty + 35);

            ctx.fillStyle = '#F8FAFC';
            ctx.font = '700 23px "Segoe UI", Arial, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(tip.title, cardX + 190, ty + 20);

            const descLines = wrapLines(tip.desc, cardW - 104, '500 19px "Segoe UI", Arial, sans-serif');
            ctx.fillStyle = '#CBD5E1';
            ctx.font = '500 19px "Segoe UI", Arial, sans-serif';
            descLines.forEach((ln, li) => ctx.fillText(ln, cardX + 48, ty + 66 + li * 26));
            ty += 166;
          }
        }
        return;
      }

      const frameX = isPortrait ? 44 : 76;
      const frameW = isPortrait ? width - 88 : width - 440;
      const frameY = contentY + (isPortrait ? 48 : 42);
      const frameH = isPortrait ? 860 : 636;
      const chromeH = 44;

      fillRoundRect(frameX, frameY, frameW, frameH, 22, '#0F172A', 'rgba(56, 189, 248, 0.45)', 2.5);
      fillRoundRect(frameX, frameY, frameW, chromeH, 22, '#1E293B', null);
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath(); ctx.arc(frameX + 26, frameY + 22, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath(); ctx.arc(frameX + 50, frameY + 22, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#22C55E';
      ctx.beginPath(); ctx.arc(frameX + 74, frameY + 22, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 18px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('studio.youtube.com • Privacy-Masked Live Walkthrough', frameX + 102, frameY + 22);

      const viewX = frameX + 8;
      const viewY = frameY + chromeH + 4;
      const viewW = frameW - 16;
      const viewH = frameH - chromeH - 12;
      drawImageWithContainOrCover(shot, viewX, viewY, viewW, viewH, step, tStep, durStep, timeSec, !isPortrait);
    }

    function drawCtaScene(tScene) {
      const totalSteps = Math.max(1, (job.uiSteps || []).length);
      const contentY = drawTopHeader('WORKFLOW COMPLETE • SAVE TIME DAILY', job.ctaHeadline, totalSteps, totalSteps);
      const cardX = isPortrait ? 64 : 130;
      const cardW = isPortrait ? width - 128 : width - 480;
      const cardY = contentY + 28;
      const cardH = isPortrait ? 570 : 452;
      const p = easeOutCubic(tScene / 0.7);

      ctx.save();
      ctx.globalAlpha = p;
      fillRoundRect(cardX, cardY, cardW, cardH, 28, 'rgba(15, 23, 42, 0.92)', '#22C55E', 2.5);

      const checks = [
        '1. Open Studio Settings → Upload Defaults',
        '2. Set Description, Tags & Safe Unlisted Default',
        '3. Hit Save ("All changes saved") Once Forever',
        '4. Mobile: Chrome Desktop Site OR Gboard Pin!'
      ];
      let cy = cardY + 46;
      for (let i = 0; i < checks.length; i++) {
        const cp = easeOutCubic((tScene - i * 0.25) / 0.6);
        if (cp > 0.02) {
          ctx.globalAlpha = p * cp;
          fillRoundRect(cardX + 36, cy, cardW - 72, isPortrait ? 86 : 64, 18, 'rgba(34, 197, 94, 0.14)', 'rgba(34, 197, 94, 0.45)', 1.5);
          ctx.fillStyle = '#86EFAC';
          ctx.font = `700 ${isPortrait ? 25 : 22}px "Segoe UI", Arial, sans-serif`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(`✓  ${checks[i]}`, cardX + 60, cy + (isPortrait ? 43 : 32));
        }
        cy += isPortrait ? 104 : 78;
      }

      const ctaText = job.ctaSubline || 'Follow @KeshavSinghWorld';
      const ctaFont = `800 ${isPortrait ? 23 : 20}px "Segoe UI", Arial, sans-serif`;
      ctx.font = ctaFont;
      const btnW = clamp(ctx.measureText(ctaText).width + 68, 420, cardW - 40);
      const btnX = cardX + (cardW - btnW) / 2;
      const btnY = cardY + cardH - (isPortrait ? 96 : 84);
      const ctaGrad = ctx.createLinearGradient(btnX, btnY, btnX + btnW, btnY);
      ctaGrad.addColorStop(0, '#0284C7');
      ctaGrad.addColorStop(1, '#F43F5E');
      fillRoundRect(btnX, btnY, btnW, 64, 32, ctaGrad, '#FFFFFF', 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = ctaFont;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ctaText, cardX + cardW / 2, btnY + 32);
      ctx.restore();
    }

    function drawPresenterPip(frameIndex, timeSec) {
      const amp = (job.speechEnvelope && job.speechEnvelope[frameIndex]) || 0;
      const prevAmp = frameIndex > 0 && job.speechEnvelope ? job.speechEnvelope[frameIndex - 1] : 0;
      const smoothAmp = amp * 0.72 + prevAmp * 0.28;
      // Hold mouth open cleanly on real speech syllables, shut tightly during silent pauses
      const mouthOpen = smoothAmp >= 0.14;
      const img = (mouthOpen ? presenterOpenImg : presenterClosedImg) || presenterClosedImg;
      if (!img) return;

      const radius = isPortrait ? 112 : 122;
      const cx = width - radius - (isPortrait ? 52 : 68);
      const cy = isPortrait ? height - 475 : height - 195;
      const scale = 1 + Math.min(0.035, smoothAmp * 0.045);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);

      // Audio-reactive glowing ring
      const glowRadius = radius + 12 + smoothAmp * 14;
      const ringGrad = ctx.createRadialGradient(0, 0, radius - 4, 0, 0, glowRadius);
      ringGrad.addColorStop(0, mouthOpen ? 'rgba(56, 189, 248, 0.75)' : 'rgba(148, 163, 184, 0.35)');
      ringGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = ringGrad;
      ctx.beginPath();
      ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      // Portrait inside circle anchored upward so head + face fill frame clearly
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-radius, -radius, radius * 2, radius * 2);

      const fit = Math.max((radius * 2) / img.width, (radius * 2) / img.height) * 1.18;
      const dw = img.width * fit;
      const dh = img.height * fit;
      ctx.drawImage(img, -dw / 2, -radius + 8, dw, dh);
      ctx.restore();

      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.strokeStyle = mouthOpen ? '#38BDF8' : '#E2E8F0';
      ctx.lineWidth = mouthOpen ? 6 : 4;
      ctx.stroke();

      // Presenter nameplate badge
      fillRoundRect(-118, radius - 14, 236, 36, 18, '#0F172A', mouthOpen ? '#38BDF8' : '#475569', 2);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '700 18px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(job.presenterBadge || '@KeshavSinghWorld', 0, radius + 4);
      ctx.restore();
    }

    function drawCaptionBar(timeSec) {
      const seg = (job.captions || []).find((c) => timeSec >= c.startSeconds && timeSec <= c.endSeconds);
      if (!seg || !seg.text) return;

      const boxX = isPortrait ? 44 : 70;
      const boxW = isPortrait ? width - 340 : width - 390;
      const font = `800 ${isPortrait ? 34 : 30}px "Segoe UI", Arial, sans-serif`;
      const lines = wrapLines(seg.text, boxW - 44, font);
      const lineH = isPortrait ? 44 : 38;
      const boxH = lines.length * lineH + 34;
      // Keep above YouTube Shorts bottom title/description overlay (~22% bottom margin on 9:16)
      const boxY = (isPortrait ? height - 430 : height - 110) - boxH / 2;

      fillRoundRect(boxX, boxY, boxW, boxH, 20, 'rgba(9, 13, 28, 0.88)', 'rgba(56, 189, 248, 0.55)', 2);
      ctx.font = font;
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      lines.forEach((line, i) => ctx.fillText(line, boxX + boxW / 2, boxY + 17 + i * lineH));
    }

    function renderFrame(frameIndex) {
      const t = frameIndex / fps;
      drawBackground(t);

      const scenes = job.scenes || [];
      const active = scenes.find((s) => t >= s.startSeconds && t < s.endSeconds) || scenes[scenes.length - 1];
      const amp = (job.speechEnvelope && job.speechEnvelope[frameIndex]) || 0;

      if (active) {
        const localT = Math.max(0, t - active.startSeconds);
        const dur = Math.max(0.5, active.endSeconds - active.startSeconds);
        if (active.kind === 'hook') {
          drawHookScene(localT, dur, amp, t);
        } else if (active.kind === 'stats') {
          drawStatsScene(localT);
        } else if (active.kind === 'ui') {
          const step = (job.uiSteps || [])[active.stepIndex] || (job.uiSteps || [])[0];
          if (step) {
            drawUiStepScene(step, active.stepIndex, (job.uiSteps || []).length, localT, dur, t);
          }
        } else {
          drawCtaScene(localT);
        }
      }

      drawCaptionBar(t);
      drawPresenterPip(frameIndex, t);
    }

    for (let f = 0; f < totalFrames; f++) {
      renderFrame(f);
      const imageData = ctx.getImageData(0, 0, width, height);
      const res = await fetch(`/frame/${f}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: imageData.data,
      });
      if (!res.ok) throw new Error(`Frame upload failed at frame ${f}: HTTP ${res.status}`);
    }

    await fetch('/done', { method: 'POST' });
  } catch (err) {
    await reportError(err);
    throw err;
  }
})();
