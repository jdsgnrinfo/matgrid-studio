/**
 * MatGrid Studio — Extensible Grid Styles Registry
 * Add new grid styles here; the UI selector and Canvas renderer pick them up automatically.
 */

(function (global) {
  const GRID_STYLES = [
    {
      id: 'cutting-mat',
      name: 'Tapete de Corte',
      description: 'Cuadrícula clásica con guías angulares y numeración continua.',
      previewSvg: `
        <svg viewBox="0 0 40 28" fill="none" stroke="currentColor" stroke-width="1">
          <rect x="3" y="3" width="34" height="22" stroke-opacity="0.7"/>
          <path d="M14.3 3V25M25.6 3V25M3 14H37" stroke-opacity="0.55"/>
          <path d="M8.6 3V25M20 3V25M31.3 3V25M3 8.5H37M3 19.5H37" stroke-opacity="0.22"/>
          <path d="M3 25L25 3" stroke-opacity="0.75"/>
          <path d="M3 25L15 3M3 25L37 11" stroke-dasharray="2 2" stroke-opacity="0.45"/>
        </svg>
      `,
      drawGrid(ctx, m, cfg, h) {
        const { rgba, snap, xOfCol, yOfRowFromTop, yOfOriginRow, strokeScale, opacityMul, majorEvery, isBottomOrigin } = h;

        // 1. Sub-grid (0.5 unit)
        if (cfg.showSubgrid && m.pxPerUnit >= 18) {
          const lw = strokeScale;
          ctx.beginPath();
          ctx.strokeStyle = rgba(cfg.lineColor, 0.065 * opacityMul);
          ctx.lineWidth = lw;
          for (let c = 0; c < m.cols; c++) {
            const x = snap(xOfCol(c + 0.5), lw);
            ctx.moveTo(x, m.offsetY);
            ctx.lineTo(x, m.offsetY + m.gridH);
          }
          for (let r = 0; r < m.rows; r++) {
            const y = snap(yOfRowFromTop(r + 0.5), lw);
            ctx.moveTo(m.offsetX, y);
            ctx.lineTo(m.offsetX + m.gridW, y);
          }
          ctx.stroke();
        }

        // 2. Minor grid (every 1 unit, skipping majors)
        {
          const lw = strokeScale;
          ctx.beginPath();
          ctx.strokeStyle = rgba(cfg.lineColor, 0.16 * opacityMul);
          ctx.lineWidth = lw;
          for (let c = 1; c < m.cols; c++) {
            if (c % majorEvery === 0) continue;
            const x = snap(xOfCol(c), lw);
            ctx.moveTo(x, m.offsetY);
            ctx.lineTo(x, m.offsetY + m.gridH);
          }
          for (let r = 1; r < m.rows; r++) {
            if (r % majorEvery === 0) continue;
            const y = snap(yOfOriginRow(r), lw);
            ctx.moveTo(m.offsetX, y);
            ctx.lineTo(m.offsetX + m.gridW, y);
          }
          ctx.stroke();
        }

        // 3. Major grid (every majorEvery units + outer boundary)
        {
          const lw = strokeScale;
          ctx.beginPath();
          ctx.strokeStyle = rgba(cfg.lineColor, 0.40 * opacityMul);
          ctx.lineWidth = lw;
          for (let c = 0; c <= m.cols; c++) {
            if (c !== 0 && c !== m.cols && c % majorEvery !== 0) continue;
            const x = snap(xOfCol(c), lw);
            ctx.moveTo(x, m.offsetY);
            ctx.lineTo(x, m.offsetY + m.gridH);
          }
          for (let r = 0; r <= m.rows; r++) {
            if (r !== 0 && r !== m.rows && r % majorEvery !== 0) continue;
            const y = snap(yOfOriginRow(r), lw);
            ctx.moveTo(m.offsetX, y);
            ctx.lineTo(m.offsetX + m.gridW, y);
          }
          ctx.stroke();
        }

        // 4. Angle guides from origin (15°, 30°, 45°, 60°, 75°)
        if (cfg.showAngles) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(m.offsetX, m.offsetY, m.gridW, m.gridH);
          ctx.clip();

          const ox = m.offsetX;
          const oy = isBottomOrigin ? (m.offsetY + m.gridH) : m.offsetY;
          const maxLen = Math.hypot(m.gridW, m.gridH) * 1.1;
          const angles = [15, 30, 45, 60, 75];

          for (const deg of angles) {
            const rad = (deg * Math.PI) / 180;
            const dx = Math.cos(rad) * maxLen;
            const dy = Math.sin(rad) * maxLen * (isBottomOrigin ? -1 : 1);

            ctx.beginPath();
            ctx.lineWidth = strokeScale;
            if (deg === 45) {
              ctx.setLineDash([]);
              ctx.strokeStyle = rgba(cfg.lineColor, 0.42 * opacityMul);
            } else {
              ctx.setLineDash([4 * strokeScale, 4 * strokeScale]);
              ctx.strokeStyle = rgba(cfg.lineColor, 0.24 * opacityMul);
            }
            ctx.moveTo(ox, oy);
            ctx.lineTo(ox + dx, oy + dy);
            ctx.stroke();
          }
          ctx.restore();
        }
      },

      drawRulers(ctx, m, cfg, h) {
        const { rgba, xOfCol, yOfOriginRow, opacityMul, labelFontSize } = h;
        const labelGap = Math.max(6, Math.round(labelFontSize * 0.78));

        ctx.save();
        ctx.fillStyle = rgba(cfg.lineColor, 0.72 * Math.min(1.2, opacityMul));
        ctx.font = `500 ${labelFontSize}px "JetBrains Mono", Inter, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        if (cfg.showNumbersTop) {
          const ty = m.offsetY - labelGap;
          for (let c = 0; c <= m.cols; c++) {
            ctx.fillText(String(c), xOfCol(c), ty);
          }
        }

        if (cfg.showNumbersBottom) {
          const by = m.offsetY + m.gridH + labelGap;
          for (let c = 0; c <= m.cols; c++) {
            ctx.fillText(String(c), xOfCol(c), by);
          }
        }

        if (cfg.showNumbersSides) {
          const lx = m.offsetX - labelGap;
          const rx = m.offsetX + m.gridW + labelGap;

          for (let r = 0; r <= m.rows; r++) {
            const y = yOfOriginRow(r);
            const txt = String(r);

            if (cfg.rotateSideNumbers) {
              ctx.save();
              ctx.translate(lx, y);
              ctx.rotate(-Math.PI / 2);
              ctx.fillText(txt, 0, 0);
              ctx.restore();

              ctx.save();
              ctx.translate(rx, y);
              ctx.rotate(Math.PI / 2);
              ctx.fillText(txt, 0, 0);
              ctx.restore();
            } else {
              ctx.fillText(txt, lx, y);
              ctx.fillText(txt, rx, y);
            }
          }
        }
        ctx.restore();
      },
    },

    {
      id: 'blueprint-arcs',
      name: 'Blueprint Arcos',
      description: 'Malla milimetrada, arcos concéntricos de transportador y ticks externos.',
      previewSvg: `
        <svg viewBox="0 0 40 28" fill="none" stroke="currentColor" stroke-width="1">
          <rect x="4" y="3" width="32" height="21" stroke-opacity="0.65"/>
          <path d="M14.6 3V24M25.3 3V24M4 13.5H36" stroke-opacity="0.45"/>
          <path d="M4 15A9 9 0 0 1 13 24" stroke-opacity="0.85"/>
          <path d="M4 6A18 18 0 0 1 22 24" stroke-opacity="0.65"/>
          <path d="M4 24L22 6" stroke-dasharray="2 2" stroke-opacity="0.55"/>
          <path d="M4 24L14 3M4 24L36 14" stroke-dasharray="2 2" stroke-opacity="0.4"/>
          <path d="M4 26V24M9.3 26V24M14.6 26V24M20 26V24M25.3 26V24M30.6 26V24M36 26V24" stroke-opacity="0.6"/>
        </svg>
      `,
      drawGrid(ctx, m, cfg, h) {
        const { rgba, snap, xOfCol, yOfRowFromTop, yOfOriginRow, strokeScale, opacityMul, majorEvery, isBottomOrigin } = h;
        const lw = strokeScale;

        // 1. Fine millimeter-style sub-grid (always subtle in blueprint, denser when showSubgrid is on)
        const subDivs = cfg.showSubgrid ? 4 : 2;
        if (m.pxPerUnit >= 14) {
          ctx.beginPath();
          ctx.strokeStyle = rgba(cfg.lineColor, (cfg.showSubgrid ? 0.085 : 0.07) * opacityMul);
          ctx.lineWidth = lw;
          for (let c = 0; c < m.cols; c++) {
            for (let s = 1; s < subDivs; s++) {
              const x = snap(xOfCol(c + s / subDivs), lw);
              ctx.moveTo(x, m.offsetY);
              ctx.lineTo(x, m.offsetY + m.gridH);
            }
          }
          for (let r = 0; r < m.rows; r++) {
            for (let s = 1; s < subDivs; s++) {
              const y = snap(yOfRowFromTop(r + s / subDivs), lw);
              ctx.moveTo(m.offsetX, y);
              ctx.lineTo(m.offsetX + m.gridW, y);
            }
          }
          ctx.stroke();
        }

        // 2. Minor grid (every 1 unit, skipping majors)
        ctx.beginPath();
        ctx.strokeStyle = rgba(cfg.lineColor, 0.16 * opacityMul);
        ctx.lineWidth = lw;
        for (let c = 1; c < m.cols; c++) {
          if (c % majorEvery === 0) continue;
          const x = snap(xOfCol(c), lw);
          ctx.moveTo(x, m.offsetY);
          ctx.lineTo(x, m.offsetY + m.gridH);
        }
        for (let r = 1; r < m.rows; r++) {
          if (r % majorEvery === 0) continue;
          const y = snap(yOfOriginRow(r), lw);
          ctx.moveTo(m.offsetX, y);
          ctx.lineTo(m.offsetX + m.gridW, y);
        }
        ctx.stroke();

        // 3. Major grid (every majorEvery units + crisp outer border)
        ctx.beginPath();
        ctx.strokeStyle = rgba(cfg.lineColor, 0.44 * opacityMul);
        ctx.lineWidth = lw;
        for (let c = 0; c <= m.cols; c++) {
          if (c !== 0 && c !== m.cols && c % majorEvery !== 0) continue;
          const x = snap(xOfCol(c), lw);
          ctx.moveTo(x, m.offsetY);
          ctx.lineTo(x, m.offsetY + m.gridH);
        }
        for (let r = 0; r <= m.rows; r++) {
          if (r !== 0 && r !== m.rows && r % majorEvery !== 0) continue;
          const y = snap(yOfOriginRow(r), lw);
          ctx.moveTo(m.offsetX, y);
          ctx.lineTo(m.offsetX + m.gridW, y);
        }
        ctx.stroke();

        // 4. Concentric Quarter-Circle Protractor Arcs & Dashed Angle Rays from Origin
        if (cfg.showAngles) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(m.offsetX, m.offsetY, m.gridW, m.gridH);
          ctx.clip();

          const ox = m.offsetX;
          const oy = isBottomOrigin ? (m.offsetY + m.gridH) : m.offsetY;
          const maxRadius = Math.hypot(m.gridW, m.gridH);
          const arcStepUnits = majorEvery * 2; // e.g. 10, 20, 30 cm

          // Concentric arcs
          ctx.strokeStyle = rgba(cfg.lineColor, 0.36 * opacityMul);
          ctx.lineWidth = lw;
          ctx.setLineDash([]);
          for (let rUnits = arcStepUnits; rUnits * m.pxPerUnit < maxRadius; rUnits += arcStepUnits) {
            const radius = rUnits * m.pxPerUnit;
            ctx.beginPath();
            if (isBottomOrigin) {
              ctx.arc(ox, oy, radius, -Math.PI / 2, 0, false);
            } else {
              ctx.arc(ox, oy, radius, 0, Math.PI / 2, false);
            }
            ctx.stroke();
          }

          // Dashed radial angle rays (15°, 30°, 45°, 60°)
          const angles = [15, 30, 45, 60];
          ctx.strokeStyle = rgba(cfg.lineColor, 0.30 * opacityMul);
          ctx.setLineDash([4 * strokeScale, 4 * strokeScale]);
          for (const deg of angles) {
            const rad = (deg * Math.PI) / 180;
            const dx = Math.cos(rad) * maxRadius * 1.1;
            const dy = Math.sin(rad) * maxRadius * 1.1 * (isBottomOrigin ? -1 : 1);
            ctx.beginPath();
            ctx.moveTo(ox, oy);
            ctx.lineTo(ox + dx, oy + dy);
            ctx.stroke();
          }

          // Degree labels along the first arc (10 units)
          const firstArcR = arcStepUnits * m.pxPerUnit;
          const degFontSize = Math.max(9, Math.min(18, Math.round(m.pxPerUnit * 0.28)));
          const degOffset = Math.max(10, degFontSize * 0.9);
          ctx.setLineDash([]);
          ctx.fillStyle = rgba(cfg.lineColor, 0.72 * Math.min(1.2, opacityMul));
          ctx.font = `500 ${degFontSize}px "JetBrains Mono", Inter, monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          for (const deg of angles) {
            const rad = (deg * Math.PI) / 180;
            const lx = ox + Math.cos(rad) * (firstArcR + degOffset);
            const ly = oy + Math.sin(rad) * (firstArcR + degOffset) * (isBottomOrigin ? -1 : 1);
            ctx.fillText(`${deg}°`, lx, ly);
          }

          ctx.restore();
        }
      },

      drawRulers(ctx, m, cfg, h) {
        const { rgba, snap, xOfCol, yOfOriginRow, strokeScale, opacityMul, majorEvery, labelFontSize } = h;
        const lw = strokeScale;
        const tickShort = Math.max(4, Math.round(m.pxPerUnit * 0.16));
        const tickMajor = Math.max(7, Math.round(m.pxPerUnit * 0.28));
        const tickGap = Math.max(3, Math.round(lw * 2));
        const numOffset = tickGap + tickMajor + Math.max(6, Math.round(labelFontSize * 0.75));

        ctx.save();
        ctx.lineWidth = lw;
        ctx.font = `500 ${labelFontSize}px "JetBrains Mono", Inter, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // External tick marks + major-interval numbers on bottom (and top if enabled)
        const drawHorizEdge = (isTop) => {
          const baseY = isTop ? m.offsetY : (m.offsetY + m.gridH);
          const dir = isTop ? -1 : 1;

          ctx.beginPath();
          ctx.strokeStyle = rgba(cfg.lineColor, 0.34 * opacityMul);
          for (let c = 0; c <= m.cols; c++) {
            const isMaj = (c % majorEvery === 0) || c === m.cols;
            const len = isMaj ? tickMajor : tickShort;
            const x = snap(xOfCol(c), lw);
            ctx.moveTo(x, baseY + dir * tickGap);
            ctx.lineTo(x, baseY + dir * (tickGap + len));
          }
          ctx.stroke();

          ctx.fillStyle = rgba(cfg.lineColor, 0.72 * Math.min(1.2, opacityMul));
          for (let c = 0; c <= m.cols; c++) {
            if (c % majorEvery !== 0 && c !== m.cols) continue;
            ctx.fillText(String(c), xOfCol(c), baseY + dir * numOffset);
          }
        };

        // Blueprint style always shines with bottom ticks/numbers; respect user toggles too
        if (cfg.showNumbersBottom || !cfg.showNumbersTop) {
          drawHorizEdge(false);
        }
        if (cfg.showNumbersTop) {
          drawHorizEdge(true);
        }

        // Left & Right external tick marks + major-interval upright numbers
        if (cfg.showNumbersSides) {
          const drawVertEdge = (isLeft) => {
            const baseX = isLeft ? m.offsetX : (m.offsetX + m.gridW);
            const dir = isLeft ? -1 : 1;

            ctx.beginPath();
            ctx.strokeStyle = rgba(cfg.lineColor, 0.34 * opacityMul);
            for (let r = 0; r <= m.rows; r++) {
              const isMaj = (r % majorEvery === 0) || r === m.rows;
              const len = isMaj ? tickMajor : tickShort;
              const y = snap(yOfOriginRow(r), lw);
              ctx.moveTo(baseX + dir * tickGap, y);
              ctx.lineTo(baseX + dir * (tickGap + len), y);
            }
            ctx.stroke();

            ctx.fillStyle = rgba(cfg.lineColor, 0.72 * Math.min(1.2, opacityMul));
            for (let r = 0; r <= m.rows; r++) {
              if (r % majorEvery !== 0 && r !== m.rows) continue;
              const y = yOfOriginRow(r);
              ctx.fillText(String(r), baseX + dir * numOffset, y);
            }
          };

          drawVertEdge(true);
          drawVertEdge(false);
        }

        ctx.restore();
      },
    },
  ];

  function getGridStyle(id) {
    return GRID_STYLES.find(s => s.id === id) || GRID_STYLES[0];
  }

  global.MATGRID_GRID_STYLES = GRID_STYLES;
  global.getMatGridStyle = getGridStyle;
})(window);
