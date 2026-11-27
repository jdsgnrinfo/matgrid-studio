/**
 * MatGrid Studio — Exact 1:1 Physical-Scale Cutting Mat Renderer
 */

(function (global) {
  const CM_PER_INCH = 2.54;

  function hexToRgb(hex) {
    const clean = (hex || '#ffffff').replace('#', '').trim();
    const full = clean.length === 3
      ? clean.split('').map(c => c + c).join('')
      : clean.padEnd(6, '0').slice(0, 6);
    const num = parseInt(full, 16);
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255,
    };
  }

  function rgba(hex, alpha) {
    const { r, g, b } = hexToRgb(hex);
    const a = Math.max(0, Math.min(1, alpha));
    return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
  }

  function snap(val, lineWidth) {
    const rounded = Math.round(val);
    return (Math.round(lineWidth) % 2 === 1) ? rounded + 0.5 : rounded;
  }

  function computeMetrics(cfg) {
    const resW = Math.max(320, Math.round(Number(cfg.resW) || 2560));
    const resH = Math.max(240, Math.round(Number(cfg.resH) || 1440));
    const diagPx = Math.hypot(resW, resH);

    let ppi = 108.79;
    if (cfg.scaleMode === 'diagonal') {
      const diagIn = Math.max(3, Number(cfg.diagInches) || 27);
      ppi = diagPx / diagIn;
    } else if (cfg.scaleMode === 'dimensions') {
      const physW = Math.max(5, Number(cfg.physWidthCm) || 59.7);
      ppi = (resW / physW) * CM_PER_INCH;
    } else {
      ppi = Math.max(30, Number(cfg.directPpi) || 108.8);
    }

    const pxPerCm = ppi / CM_PER_INCH;
    const unit = cfg.unit === 'in' ? 'in' : 'cm';
    const pxPerUnit = unit === 'in' ? ppi : pxPerCm;

    const physWidthCm = resW / pxPerCm;
    const physHeightCm = resH / pxPerCm;
    const diagInches = diagPx / ppi;

    const marginCm = Math.max(0.2, Number(cfg.marginCm) || 1.2);
    const marginPx = marginCm * pxPerCm;

    const taskbarPx = cfg.taskbarOffset ? Math.max(0, Math.round(Number(cfg.taskbarHeightPx) || 48)) : 0;
    const usableH = Math.max(120, resH - taskbarPx);

    const cols = Math.max(4, Math.floor((resW - 2 * marginPx) / pxPerUnit));
    const rows = Math.max(3, Math.floor((usableH - 2 * marginPx) / pxPerUnit));

    const gridW = cols * pxPerUnit;
    const gridH = rows * pxPerUnit;
    const offsetX = (resW - gridW) / 2;
    const offsetY = (usableH - gridH) / 2;

    return {
      resW,
      resH,
      usableH,
      taskbarPx,
      ppi,
      pxPerCm,
      pxPerUnit,
      unit,
      physWidthCm,
      physHeightCm,
      diagInches,
      cols,
      rows,
      gridW,
      gridH,
      offsetX,
      offsetY,
    };
  }

  let cachedNoisePatternCanvas = null;
  function getNoiseCanvas() {
    if (cachedNoisePatternCanvas) return cachedNoisePatternCanvas;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    const img = g.createImageData(128, 128);
    const data = img.data;
    // Deterministic subtle noise
    let seed = 1337;
    for (let i = 0; i < data.length; i += 4) {
      seed = (seed * 16807) % 2147483647;
      const v = (seed & 255);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 10; // ~4% opacity
    }
    g.putImageData(img, 0, 0);
    cachedNoisePatternCanvas = c;
    return c;
  }

  let shadowImage = null;
  let shadowImageLoaded = false;
  let shadowProgressiveCanvas = null;
  let shadowLightMaskCanvas = null;
  let shadowLoadListeners = [];

  function buildProgressiveShadowCanvas(img) {
    // Optical penumbra: clean & defined near the top-left source corner,
    // progressively softer and more defocused as distance increases.
    // Pre-filtering at 960px removes all JPEG compression grain & blotches.
    const mw = 960;
    const mh = Math.max(480, Math.round((img.naturalHeight / img.naturalWidth) * mw));

    const makeTier = (filterStr) => {
      const c = document.createElement('canvas');
      c.width = mw;
      c.height = mh;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      g.filter = filterStr;
      // Draw padded so blur edges never vignette inward
      const pad = 44;
      g.drawImage(img, -pad, -pad, mw + pad * 2, mh + pad * 2);
      g.filter = 'none';
      return g.getImageData(0, 0, mw, mh).data;
    };

    // 3.5px pre-filter eliminates JPEG blockiness/grain while keeping near-corner edges crisp
    const tSharp = makeTier('blur(3.5px)');
    const tMed = makeTier('blur(15px)');
    const tSoft = makeTier('blur(36px)');

    const out = document.createElement('canvas');
    out.width = mw;
    out.height = mh;
    const og = out.getContext('2d');
    const outImg = og.createImageData(mw, mh);
    const d = outImg.data;

    const smoothstep = (e0, e1, x) => {
      let t = (x - e0) / (e1 - e0);
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
      return t * t * (3 - 2 * t);
    };

    for (let y = 0; y < mh; y++) {
      // Normalized distance from top-left corner (0, 0)
      const dy = y / (mh - 1);
      for (let x = 0; x < mw; x++) {
        const dx = x / (mw - 1);
        const dist = Math.hypot(dx * 0.92, dy * 0.68); // 0 at top-left -> ~1.15 at bottom-right

        const wMed = smoothstep(0.18, 0.58, dist);
        const wSoft = smoothstep(0.46, 0.98, dist);

        const idx = (y * mw + x) * 4;
        // Use pure grayscale luminance so zero chroma/JPEG color noise survives
        const v0 = 0.299 * tSharp[idx] + 0.587 * tSharp[idx + 1] + 0.114 * tSharp[idx + 2];
        const v1 = 0.299 * tMed[idx] + 0.587 * tMed[idx + 1] + 0.114 * tMed[idx + 2];
        const v2 = 0.299 * tSoft[idx] + 0.587 * tSoft[idx + 1] + 0.114 * tSoft[idx + 2];
        const m01 = v0 + (v1 - v0) * wMed;
        const val = Math.round(m01 + (v2 - m01) * wSoft);

        d[idx] = val;
        d[idx + 1] = val;
        d[idx + 2] = val;
        d[idx + 3] = 255;
      }
    }

    og.putImageData(outImg, 0, 0);
    return out;
  }

  function buildDirectionalLightMask(sourceCanvasOrImg) {
    // Build a smooth offscreen sunlight glow mask that strictly follows
    // the lit openings of the progressive shadow map, brightest on the left
    // and tapering naturally toward the right.
    const srcW = sourceCanvasOrImg.naturalWidth || sourceCanvasOrImg.width;
    const srcH = sourceCanvasOrImg.naturalHeight || sourceCanvasOrImg.height;
    const mw = 512;
    const mh = Math.max(256, Math.round((srcH / srcW) * mw));
    const c = document.createElement('canvas');
    c.width = mw;
    c.height = mh;
    const g = c.getContext('2d');
    g.drawImage(sourceCanvasOrImg, 0, 0, mw, mh);

    const imgData = g.getImageData(0, 0, mw, mh);
    const d = imgData.data;

    for (let y = 0; y < mh; y++) {
      const ny = y / (mh - 1);
      const vFalloff = 1 - ny * 0.18;
      for (let x = 0; x < mw; x++) {
        const idx = (y * mw + x) * 4;
        const lum = (0.299 * d[idx] + 0.587 * d[idx + 1] + 0.114 * d[idx + 2]) / 255;

        // Smoothstep isolate lit window panes (0 on shadow bars, 1 on bright panes)
        let lit = (lum - 0.54) / (0.88 - 0.54);
        if (lit < 0) lit = 0;
        else if (lit > 1) lit = 1;
        lit = lit * lit * (3 - 2 * lit);

        // Directional sunlight falloff from left to right
        const nx = x / (mw - 1);
        const hFalloff = Math.pow(Math.max(0, 1 - nx * 0.88), 1.45);
        const glow = lit * hFalloff * vFalloff;

        d[idx] = 255;
        d[idx + 1] = 255;
        d[idx + 2] = 255;
        d[idx + 3] = Math.round(glow * 255);
      }
    }

    g.putImageData(imgData, 0, 0);
    return c;
  }

  function ensureShadowImage(onReady) {
    if (shadowImageLoaded && shadowProgressiveCanvas) return shadowProgressiveCanvas;
    if (onReady) shadowLoadListeners.push(onReady);
    if (!shadowImage && global.MATGRID_WINDOW_SHADOW_URI) {
      shadowImage = new Image();
      shadowImage.onload = () => {
        shadowImageLoaded = true;
        shadowProgressiveCanvas = buildProgressiveShadowCanvas(shadowImage);
        shadowLightMaskCanvas = buildDirectionalLightMask(shadowProgressiveCanvas);
        const cbs = shadowLoadListeners.slice();
        shadowLoadListeners = [];
        cbs.forEach(fn => fn());
      };
      shadowImage.src = global.MATGRID_WINDOW_SHADOW_URI;
    }
    return shadowImageLoaded ? shadowProgressiveCanvas : null;
  }

  function drawWindowLightingOverlay(ctx, img, w, h, opts) {
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    const imgRatio = srcW / srcH;
    const canvasRatio = w / h;
    let drawW = w;
    let drawH = h;
    let dx = 0;
    let dy = 0;

    // Cover-fit so shadow & light proportions stay natural on any aspect ratio
    if (canvasRatio > imgRatio) {
      drawW = w;
      drawH = w / imgRatio;
      dy = (h - drawH) / 2;
    } else {
      drawH = h;
      drawW = h * imgRatio;
      dx = (w - drawW) / 2;
    }

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (opts.flipX) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }

    // Shadows layer (independent)
    if (opts.showShadows) {
      const ks = Math.max(0, Math.min(1, opts.shadowIntensity));

      // Pass 1: Multiply for deep window-frame shadows
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = ks * 0.92;
      ctx.drawImage(img, dx, dy, drawW, drawH);

      // Pass 2: Subtle directional room shadow falloff (darker toward the right)
      const ambGrad = ctx.createLinearGradient(0, 0, w, 0);
      ambGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
      ambGrad.addColorStop(0.38, 'rgba(225, 225, 225, 1)');
      ambGrad.addColorStop(1, 'rgba(135, 135, 135, 1)');
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = ks * 0.55;
      ctx.fillStyle = ambGrad;
      ctx.fillRect(0, 0, w, h);
    }

    // Light glow layer (independent, follows the exact window openings from the left)
    if (opts.showLightGlow && shadowLightMaskCanvas) {
      const kl = Math.max(0, Math.min(1.2, opts.lightGlowIntensity));

      // Overlay boosts luminosity while keeping pigment saturation rich
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = Math.min(1, kl * 0.68);
      ctx.drawImage(shadowLightMaskCanvas, dx, dy, drawW, drawH);

      // Color-dodge adds crisp sunlit radiance on the left window opening
      ctx.globalCompositeOperation = 'color-dodge';
      ctx.globalAlpha = Math.min(1, kl * 0.28);
      ctx.drawImage(shadowLightMaskCanvas, dx, dy, drawW, drawH);
    }

    ctx.restore();
  }

  function wrapText(ctx, text, maxWidth) {
    const paragraphs = String(text || '').split('\n');
    const lines = [];
    for (const para of paragraphs) {
      const words = para.split(/\s+/).filter(Boolean);
      if (words.length === 0) {
        lines.push('');
        continue;
      }
      let current = words[0];
      for (let i = 1; i < words.length; i++) {
        const test = current + ' ' + words[i];
        if (ctx.measureText(test).width <= maxWidth) {
          current = test;
        } else {
          lines.push(current);
          current = words[i];
        }
      }
      lines.push(current);
    }
    return lines;
  }

  function renderWallpaper(canvas, cfg) {
    const m = computeMetrics(cfg);
    if (canvas.width !== m.resW || canvas.height !== m.resH) {
      canvas.width = m.resW;
      canvas.height = m.resH;
    }

    const ctx = canvas.getContext('2d');
    const strokeScale = Math.max(1, Math.round(m.ppi / 115));
    const opacityMul = Number(cfg.gridOpacity) || 1;
    const majorEvery = Math.max(1, Math.round(Number(cfg.majorEvery) || 5));
    const isBottomOrigin = cfg.originCorner !== 'top-left';

    // 1. Background fill
    ctx.fillStyle = cfg.bgColor;
    ctx.fillRect(0, 0, m.resW, m.resH);

    // Optional subtle matte texture
    if (cfg.matteTexture) {
      const pat = ctx.createPattern(getNoiseCanvas(), 'repeat');
      if (pat) {
        ctx.save();
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, m.resW, m.resH);
        ctx.restore();
      }
    }

    const xOfCol = (c) => m.offsetX + c * m.pxPerUnit;
    const yOfRowFromTop = (r) => m.offsetY + r * m.pxPerUnit;
    const yOfOriginRow = (r) => isBottomOrigin
      ? (m.offsetY + m.gridH - r * m.pxPerUnit)
      : (m.offsetY + r * m.pxPerUnit);

    const labelFontSize = Math.max(
      8,
      Math.min(
        Math.round(m.pxPerUnit * 0.25),
        Math.round(Math.min(m.offsetX, m.offsetY) * 0.46),
        22
      )
    );

    const gridStyle = global.getMatGridStyle ? global.getMatGridStyle(cfg.gridStyle) : null;
    const helpers = {
      rgba,
      snap,
      xOfCol,
      yOfRowFromTop,
      yOfOriginRow,
      strokeScale,
      opacityMul,
      majorEvery,
      isBottomOrigin,
      labelFontSize,
    };

    // 2–5. Render active grid style (lines, sub-grid, arcs, angles)
    if (gridStyle && typeof gridStyle.drawGrid === 'function') {
      gridStyle.drawGrid(ctx, m, cfg, helpers);
    }

    // Helper to mask a grid-snapped rectangle cleanly
    function drawMaskBox(x, y, w, h) {
      ctx.save();
      ctx.fillStyle = cfg.bgColor;
      ctx.fillRect(x, y, w, h);
      if (cfg.matteTexture) {
        const pat = ctx.createPattern(getNoiseCanvas(), 'repeat');
        if (pat) {
          ctx.fillStyle = pat;
          ctx.fillRect(x, y, w, h);
        }
      }
      ctx.restore();
    }

    // 6. Center Title Box (grid-snapped)
    if (cfg.showCenterBox) {
      const bwUnits = Math.min(m.cols - 2, Math.max(2, Math.round(Number(cfg.centerBoxW) || 15)));
      const bhUnits = Math.min(m.rows - 2, Math.max(2, Math.round(Number(cfg.centerBoxH) || 5)));

      const startCol = Math.floor((m.cols - bwUnits) / 2);
      const startRowFromTop = Math.floor((m.rows - bhUnits) / 2);

      const bx = xOfCol(startCol) + strokeScale * 0.5;
      const by = yOfRowFromTop(startRowFromTop) + strokeScale * 0.5;
      const bw = bwUnits * m.pxPerUnit - strokeScale;
      const bh = bhUnits * m.pxPerUnit - strokeScale;

      drawMaskBox(bx, by, bw, bh);

      // Subtle border on box edges
      ctx.save();
      ctx.strokeStyle = rgba(cfg.lineColor, 0.16 * opacityMul);
      ctx.lineWidth = strokeScale;
      ctx.strokeRect(
        snap(xOfCol(startCol), strokeScale),
        snap(yOfRowFromTop(startRowFromTop), strokeScale),
        Math.round(bwUnits * m.pxPerUnit),
        Math.round(bhUnits * m.pxPerUnit)
      );
      ctx.restore();

      // Title text
      const title = (cfg.centerTitle || '').trim();
      if (title) {
        const fontScale = Number(cfg.centerFontScale) || 1.0;
        let fontSize = Math.round(bh * 0.34 * fontScale);
        ctx.save();
        ctx.fillStyle = cfg.textColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const maxTextW = bw * 0.86;
        ctx.font = `600 ${fontSize}px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
        const measured = ctx.measureText(title).width;
        if (measured > maxTextW && measured > 0) {
          fontSize = Math.max(12, Math.floor(fontSize * (maxTextW / measured)));
          ctx.font = `600 ${fontSize}px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
        }
        ctx.fillText(title, bx + bw / 2, by + bh / 2 + fontSize * 0.03);
        ctx.restore();
      }

      // Red corner triangle accent
      if (cfg.showCornerAccent) {
        const triSize = Math.min(bh * 0.25, m.pxPerUnit * 0.95);
        const rx = xOfCol(startCol + bwUnits);
        const ry = yOfRowFromTop(startRowFromTop + bhUnits);
        ctx.save();
        ctx.fillStyle = cfg.accentColor;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - triSize, ry);
        ctx.lineTo(rx, ry - triSize);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // 7. Secondary Note Box (grid-snapped)
    if (cfg.showNoteBox) {
      const nwUnits = Math.min(m.cols - 2, Math.max(3, Math.round(Number(cfg.noteBoxW) || 10)));
      const nhUnits = Math.min(m.rows - 2, Math.max(2, Math.round(Number(cfg.noteBoxH) || 5)));

      let startCol = m.cols - nwUnits;
      let startRowFromTop = m.rows - nhUnits - 2;
      if (startRowFromTop < 1) startRowFromTop = m.rows - nhUnits;

      if (cfg.notePosition === 'bottom-left') {
        startCol = 1;
      } else if (cfg.notePosition === 'top-right') {
        startCol = m.cols - nwUnits;
        startRowFromTop = 1;
      }

      const bx = xOfCol(startCol) + strokeScale * 0.5;
      const by = yOfRowFromTop(startRowFromTop) + strokeScale * 0.5;
      const bw = nwUnits * m.pxPerUnit - strokeScale;
      const bh = nhUnits * m.pxPerUnit - strokeScale;

      drawMaskBox(bx, by, bw, bh);

      const note = (cfg.noteText || '').trim();
      if (note) {
        const padX = Math.max(12, bw * 0.10);
        const padY = Math.max(10, bh * 0.14);
        const fontSize = Math.max(10, Math.round(m.pxPerUnit * 0.30));
        const lineHeight = Math.round(fontSize * 1.48);

        ctx.save();
        ctx.fillStyle = rgba(cfg.textColor, 0.88);
        ctx.font = `400 ${fontSize}px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';

        const lines = wrapText(ctx, note, bw - padX * 2);
        const totalH = lines.length * lineHeight;
        let startY = by + Math.max(padY, (bh - totalH) / 2);

        for (const line of lines) {
          if (startY + lineHeight > by + bh - padY * 0.4) break;
          ctx.fillText(line, bx + padX, startY);
          startY += lineHeight;
        }
        ctx.restore();
      }
    }

    // 8. Ruler Numbers & External Ticks (delegated to active grid style)
    if (gridStyle && typeof gridStyle.drawRulers === 'function') {
      gridStyle.drawRulers(ctx, m, cfg, helpers);
    }

    // 9. Optional technical spec badge in bottom margin
    if (cfg.showSpecBadge) {
      const specSize = Math.max(9, Math.round(labelFontSize * 0.95));
      const unitLabel = m.unit === 'in' ? 'in' : 'cm';
      const specText = `SCALE 1:1 (${unitLabel.toUpperCase()})  ·  ${m.resW}×${m.resH} PX  ·  ${m.diagInches.toFixed(1)}"  ·  ${m.ppi.toFixed(1)} PPI  ·  ${m.pxPerUnit.toFixed(2)} PX/${unitLabel.toUpperCase()}`;
      ctx.save();
      ctx.fillStyle = rgba(cfg.lineColor, 0.50);
      ctx.font = `500 ${specSize}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      const sy = m.offsetY + m.gridH + (m.usableH - (m.offsetY + m.gridH)) * 0.55;
      ctx.fillText(specText, m.offsetX + m.gridW, sy);
      ctx.restore();
    }

    // 10. Optional Window Shadows & Directional Light Glow (independent)
    if (cfg.showShadows || cfg.showLightGlow) {
      const img = ensureShadowImage(() => {
        renderWallpaper(canvas, cfg);
      });
      if (img) {
        const sInt = Number(cfg.shadowIntensity);
        const lInt = Number(cfg.lightGlowIntensity);
        drawWindowLightingOverlay(ctx, img, m.resW, m.resH, {
          showShadows: !!cfg.showShadows,
          showLightGlow: !!cfg.showLightGlow,
          shadowIntensity: Number.isFinite(sInt) ? sInt : 0.8,
          lightGlowIntensity: Number.isFinite(lInt) ? lInt : 0.8,
          flipX: !!cfg.shadowFlip,
        });
      }
    }

    return m;
  }

  // Preload shadow texture immediately
  ensureShadowImage();

  global.MatGridRenderer = {
    computeMetrics,
    renderWallpaper,
  };
})(window);
