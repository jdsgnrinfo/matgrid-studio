/**
 * MatGrid Studio — Application Controller, Nexo Core Dropdowns,
 * Figma-Style Infinite Canvas (Wheel/Pinch Zoom + Pan) & 1:1 Calibrator
 */

(function () {
  const STORAGE_KEY_LAST = 'matgrid_last_state_v1';

  const SCREEN_PRESETS = [
    { id: 'custom', name: 'Personalizado...', resW: null, resH: null, diag: null },
    { id: '27-1440p', name: 'Monitor 27" QHD (2560×1440)', resW: 2560, resH: 1440, diag: 27.0 },
    { id: '27-4k', name: 'Monitor 27" 4K UHD (3840×2160)', resW: 3840, resH: 2160, diag: 27.0 },
    { id: '24-1080p', name: 'Monitor 24" Full HD (1920×1080)', resW: 1920, resH: 1080, diag: 23.8 },
    { id: '32-4k', name: 'Monitor 32" 4K UHD (3840×2160)', resW: 3840, resH: 2160, diag: 31.5 },
    { id: '34-uw', name: 'Ultrawide 34" WQHD (3440×1440)', resW: 3440, resH: 1440, diag: 34.0 },
    { id: '49-suw', name: 'Super Ultrawide 49" (5120×1440)', resW: 5120, resH: 1440, diag: 49.0 },
    { id: '15.6-1080p', name: 'Laptop 15.6" Full HD (1920×1080)', resW: 1920, resH: 1080, diag: 15.6 },
    { id: '14-1080p', name: 'Laptop 14" Full HD (1920×1080)', resW: 1920, resH: 1080, diag: 14.0 },
    { id: 'mbp-14', name: 'MacBook Pro 14" (3024×1964)', resW: 3024, resH: 1964, diag: 14.2 },
    { id: 'mbp-16', name: 'MacBook Pro 16" (3456×2234)', resW: 3456, resH: 2234, diag: 16.2 },
    { id: 'mba-13', name: 'MacBook Air 13.6" (2560×1664)', resW: 2560, resH: 1664, diag: 13.6 },
    { id: 'studio-27', name: 'Apple Studio Display 27" 5K (5120×2880)', resW: 5120, resH: 2880, diag: 27.0 },
  ];

  const ORIGIN_OPTIONS = [
    { value: 'bottom-left', label: 'Inferior izquierda (clásico)' },
    { value: 'top-left', label: 'Superior izquierda' },
  ];

  const NOTE_POSITION_OPTIONS = [
    { value: 'bottom-right', label: 'Inferior derecha' },
    { value: 'bottom-left', label: 'Inferior izquierda' },
    { value: 'top-right', label: 'Superior derecha' },
  ];

  const THEMES = [
    {
      id: 'olfa-green',
      name: 'Tapete Verde',
      bgColor: '#115543',
      lineColor: '#E8F5F0',
      textColor: '#FFFFFF',
      accentColor: '#FF1A1A',
    },
    {
      id: 'blueprint',
      name: 'Blueprint Azul',
      bgColor: '#103B66',
      lineColor: '#DCEEFF',
      textColor: '#FFFFFF',
      accentColor: '#FFB703',
    },
    {
      id: 'charcoal',
      name: 'Grafito Oscuro',
      bgColor: '#1B1E21',
      lineColor: '#D6DEE6',
      textColor: '#F8FAFC',
      accentColor: '#EF4444',
    },
    {
      id: 'olive-tech',
      name: 'Oliva Técnico',
      bgColor: '#2E3B2B',
      lineColor: '#E6EDD9',
      textColor: '#F5F7EE',
      accentColor: '#F97316',
    },
    {
      id: 'slate-cyan',
      name: 'Pizarra CAD',
      bgColor: '#0F2530',
      lineColor: '#9CE3F0',
      textColor: '#E9FBFF',
      accentColor: '#FF4D6D',
    },
    {
      id: 'warm-paper',
      name: 'Papel Milimetrado',
      bgColor: '#EFECE3',
      lineColor: '#2D4A43',
      textColor: '#1A2421',
      accentColor: '#D92626',
    },
  ];

  const DEFAULT_STATE = {
    presetId: '27-1440p',
    resW: 2560,
    resH: 1440,
    scaleMode: 'diagonal',
    diagInches: 27.0,
    physWidthCm: 59.7,
    directPpi: 108.8,

    unit: 'cm',
    gridStyle: 'cutting-mat',
    marginCm: 1.8,
    majorEvery: 5,
    taskbarOffset: false,
    taskbarHeightPx: 48,
    showSubgrid: false,
    showAngles: true,
    showNumbersTop: true,
    showNumbersSides: true,
    showNumbersBottom: false,
    rotateSideNumbers: true,
    showSpecBadge: false,
    originCorner: 'bottom-left',

    themeId: 'olfa-green',
    bgColor: '#115543',
    lineColor: '#E8F5F0',
    textColor: '#FFFFFF',
    accentColor: '#FF1A1A',
    gridOpacity: 1.0,
    matteTexture: false,
    showShadows: false,
    shadowIntensity: 0.8,
    showLightGlow: false,
    lightGlowIntensity: 0.8,
    shadowFlip: false,

    showCenterBox: true,
    centerTitle: 'Stay Focused.',
    centerBoxW: 15,
    centerBoxH: 5,
    centerFontScale: 1.0,
    showCornerAccent: true,

    showNoteBox: true,
    noteText: "Don't let distractions dilute your potential. Instead, direct your attention toward what truly matters, silence the noise around you, pursue your priorities with determination, and watch as clarity transforms into extraordinary results.",
    noteBoxW: 10,
    noteBoxH: 5,
    notePosition: 'bottom-right',
  };

  let state = loadLastState();
  let renderQueued = false;
  let lastRenderedW = 0;
  let lastRenderedH = 0;

  // Infinite canvas camera state
  const cam = {
    x: 0,
    y: 0,
    scale: 0.35,
    minScale: 0.08,
    maxScale: 4.0,
    initialized: false,
  };

  const dropdowns = {};
  const $ = (id) => document.getElementById(id);

  function loadLastState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_LAST);
      if (raw) return { ...DEFAULT_STATE, ...JSON.parse(raw) };
    } catch (_) {}
    return { ...DEFAULT_STATE };
  }

  function saveLastState() {
    try {
      localStorage.setItem(STORAGE_KEY_LAST, JSON.stringify(state));
    } catch (_) {}
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  /* ========================================================================
     Nexo Core Custom Dropdown Component (.ds-dropdown)
     ======================================================================== */
  function createDropdown(containerId, options, onChange) {
    const root = $(containerId);
    root.innerHTML = `
      <button type="button" class="ds-dropdown-trigger" aria-haspopup="listbox" aria-expanded="false">
        <span class="ds-dropdown-label"></span>
        <svg class="ds-dropdown-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
      </button>
      <div class="ds-dropdown-menu" role="listbox"></div>
    `;

    const trigger = root.querySelector('.ds-dropdown-trigger');
    const labelEl = root.querySelector('.ds-dropdown-label');
    const menu = root.querySelector('.ds-dropdown-menu');
    let currentVal = options[0] ? options[0].value : '';

    function closeAll(except) {
      document.querySelectorAll('.ds-dropdown.is-open').forEach(el => {
        if (el !== except) {
          el.classList.remove('is-open', 'open-up');
          const t = el.querySelector('.ds-dropdown-trigger');
          if (t) t.setAttribute('aria-expanded', 'false');
        }
      });
    }

    function renderMenu() {
      menu.innerHTML = '';
      for (const opt of options) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ds-dropdown-option' + (opt.value === currentVal ? ' is-selected' : '');
        btn.setAttribute('role', 'option');
        btn.setAttribute('aria-selected', String(opt.value === currentVal));
        btn.innerHTML = `
          <span>${opt.label}</span>
          <svg class="ds-dropdown-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
        `;
        btn.addEventListener('click', () => {
          setValue(opt.value);
          closeAll(null);
          if (onChange) onChange(opt.value);
        });
        menu.appendChild(btn);
      }
    }

    function setValue(val) {
      currentVal = val;
      const found = options.find(o => o.value === val) || options[0];
      labelEl.textContent = found ? found.label : '';
      renderMenu();
    }

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !root.classList.contains('is-open');
      closeAll(root);
      if (willOpen) {
        const rect = root.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        root.classList.toggle('open-up', spaceBelow < 240 && rect.top > 240);
        root.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
      } else {
        root.classList.remove('is-open', 'open-up');
        trigger.setAttribute('aria-expanded', 'false');
      }
    });

    setValue(currentVal);
    return { setValue };
  }

  document.addEventListener('click', () => {
    document.querySelectorAll('.ds-dropdown.is-open').forEach(el => {
      el.classList.remove('is-open', 'open-up');
      const t = el.querySelector('.ds-dropdown-trigger');
      if (t) t.setAttribute('aria-expanded', 'false');
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.ds-dropdown.is-open').forEach(el => {
        el.classList.remove('is-open', 'open-up');
      });
    }
  });

  /* ========================================================================
     Figma-Style Infinite Canvas (Wheel Zoom, Trackpad/Touch Pinch, Drag Pan)
     ======================================================================== */
  function applyCamera() {
    const world = $('canvasWorld');
    const stage = $('infiniteStage');
    const badge = $('zoomBadge');
    world.style.transform = `translate3d(${cam.x.toFixed(2)}px, ${cam.y.toFixed(2)}px, 0) scale(${cam.scale.toFixed(5)})`;

    // Sync subtle dot-grid pan with world movement
    const dotSize = Math.max(12, Math.min(48, 24 * Math.max(0.5, Math.min(2, cam.scale * 1.4))));
    stage.style.backgroundSize = `${dotSize.toFixed(1)}px ${dotSize.toFixed(1)}px`;
    stage.style.backgroundPosition = `${(cam.x % dotSize).toFixed(1)}px ${(cam.y % dotSize).toFixed(1)}px`;

    badge.textContent = `${Math.round(cam.scale * 100)}%`;
  }

  function fitCanvasToStage() {
    const stage = $('infiniteStage');
    const canvas = $('previewCanvas');
    const sw = stage.clientWidth;
    const sh = stage.clientHeight;
    const cw = canvas.width || state.resW || 2560;
    const ch = canvas.height || state.resH || 1440;
    if (sw <= 0 || sh <= 0) return;

    const pad = 48;
    const scale = Math.min((sw - pad * 2) / cw, (sh - pad * 2) / ch, 1);
    cam.scale = Math.max(cam.minScale, Math.min(cam.maxScale, scale));
    cam.x = (sw - cw * cam.scale) / 2;
    cam.y = (sh - ch * cam.scale) / 2;
    cam.initialized = true;
    applyCamera();
  }

  function zoomAtPoint(newScale, clientX, clientY) {
    const stage = $('infiniteStage');
    const rect = stage.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;

    const clamped = Math.max(cam.minScale, Math.min(cam.maxScale, newScale));
    const ratio = clamped / cam.scale;
    cam.x = px - (px - cam.x) * ratio;
    cam.y = py - (py - cam.y) * ratio;
    cam.scale = clamped;
    applyCamera();
  }

  function initInfiniteCanvas() {
    const stage = $('infiniteStage');

    // Wheel zoom (mouse wheel & trackpad pinch with ctrlKey)
    stage.addEventListener('wheel', (e) => {
      e.preventDefault();
      // Trackpad pinch sets ctrlKey=true with finer deltas; mouse wheel has larger deltas
      const sensitivity = e.ctrlKey ? 0.01 : 0.0018;
      const factor = Math.exp(-e.deltaY * sensitivity);
      zoomAtPoint(cam.scale * factor, e.clientX, e.clientY);
    }, { passive: false });

    // Pointer Events for 1-finger/mouse pan & 2-finger touch pinch-to-zoom
    const pointers = new Map();
    let isPanning = false;
    let panStartX = 0;
    let panStartY = 0;
    let camStartX = 0;
    let camStartY = 0;
    let pinchStartDist = 0;
    let pinchStartScale = 1;
    let pinchLastMid = null;

    stage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('#zoomBadge')) return;
      stage.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 1) {
        isPanning = true;
        panStartX = e.clientX;
        panStartY = e.clientY;
        camStartX = cam.x;
        camStartY = cam.y;
        stage.classList.add('is-panning');
      } else if (pointers.size === 2) {
        isPanning = false;
        const pts = Array.from(pointers.values());
        pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
        pinchStartScale = cam.scale;
        pinchLastMid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      }
    });

    stage.addEventListener('pointermove', (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 1 && isPanning) {
        cam.x = camStartX + (e.clientX - panStartX);
        cam.y = camStartY + (e.clientY - panStartY);
        applyCamera();
      } else if (pointers.size === 2) {
        const pts = Array.from(pointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
        const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };

        if (pinchLastMid) {
          cam.x += mid.x - pinchLastMid.x;
          cam.y += mid.y - pinchLastMid.y;
        }
        pinchLastMid = mid;

        const targetScale = pinchStartScale * (dist / pinchStartDist);
        zoomAtPoint(targetScale, mid.x, mid.y);
      }
    });

    function releasePointer(e) {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) {
        pinchLastMid = null;
      }
      if (pointers.size === 1) {
        const remaining = Array.from(pointers.values())[0];
        isPanning = true;
        panStartX = remaining.x;
        panStartY = remaining.y;
        camStartX = cam.x;
        camStartY = cam.y;
      } else if (pointers.size === 0) {
        isPanning = false;
        stage.classList.remove('is-panning');
      }
    }

    stage.addEventListener('pointerup', releasePointer);
    stage.addEventListener('pointercancel', releasePointer);

    // Double-click or click zoom badge to smoothly re-center & fit
    stage.addEventListener('dblclick', (e) => {
      if (e.target.closest('#zoomBadge')) return;
      fitCanvasToStage();
    });

    $('zoomBadge').addEventListener('click', () => {
      fitCanvasToStage();
    });

    // Keep centered nicely on window resize
    window.addEventListener('resize', () => {
      fitCanvasToStage();
    });
  }

  /* ========================================================================
     UI Setup & State Sync
     ======================================================================== */
  function initPresetsAndThemes() {
    dropdowns.preset = createDropdown(
      'presetDropdown',
      SCREEN_PRESETS.map(p => ({ value: p.id, label: p.name })),
      (val) => {
        const p = SCREEN_PRESETS.find(item => item.id === val);
        state.presetId = val;
        if (p && p.resW) {
          state.resW = p.resW;
          state.resH = p.resH;
          state.diagInches = p.diag;
          state.scaleMode = 'diagonal';
          const m = window.MatGridRenderer.computeMetrics(state);
          state.physWidthCm = Number(m.physWidthCm.toFixed(1));
          state.directPpi = Number(m.ppi.toFixed(1));
          syncUIFromState();
          scheduleRender();
        }
      }
    );

    dropdowns.origin = createDropdown('originDropdown', ORIGIN_OPTIONS, (val) => {
      state.originCorner = val;
      scheduleRender();
    });

    dropdowns.notePosition = createDropdown('notePositionDropdown', NOTE_POSITION_OPTIONS, (val) => {
      state.notePosition = val;
      scheduleRender();
    });

    // Dynamic Grid Style selector from window.MATGRID_GRID_STYLES registry
    const gridStyleGrid = $('gridStyleGrid');
    if (gridStyleGrid && Array.isArray(window.MATGRID_GRID_STYLES)) {
      gridStyleGrid.innerHTML = '';
      for (const gs of window.MATGRID_GRID_STYLES) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'grid-style-card';
        btn.dataset.gridStyleId = gs.id;
        btn.title = gs.description || gs.name;
        btn.innerHTML = `
          <span class="grid-style-thumb">${gs.previewSvg || ''}</span>
          <span>${gs.name}</span>
        `;
        btn.addEventListener('click', () => {
          state.gridStyle = gs.id;
          // Apply natural ruler edge defaults when switching between styles
          if (gs.id === 'blueprint-arcs') {
            state.showNumbersTop = false;
            state.showNumbersBottom = true;
            state.rotateSideNumbers = false;
          } else if (gs.id === 'cutting-mat') {
            state.showNumbersTop = true;
            state.showNumbersBottom = false;
            state.rotateSideNumbers = true;
          }
          syncUIFromState();
          scheduleRender();
        });
        gridStyleGrid.appendChild(btn);
      }
    }

    const themeGrid = $('themeGrid');
    themeGrid.innerHTML = '';
    for (const t of THEMES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theme-card';
      btn.dataset.themeId = t.id;
      btn.innerHTML = `
        <span class="theme-swatch" style="background:${t.bgColor};">
          <span class="theme-swatch-accent" style="border-color: transparent transparent ${t.accentColor} transparent;"></span>
        </span>
        <span>${t.name}</span>
      `;
      btn.addEventListener('click', () => {
        state.themeId = t.id;
        state.bgColor = t.bgColor;
        state.lineColor = t.lineColor;
        state.textColor = t.textColor;
        state.accentColor = t.accentColor;
        syncUIFromState();
        scheduleRender();
      });
      themeGrid.appendChild(btn);
    }
  }

  function updateSliderFill(el) {
    if (!el) return;
    const min = Number(el.min) || 0;
    const max = Number(el.max) || 100;
    const val = Number(el.value) || 0;
    const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
    el.style.setProperty('--slider-pct', `${pct.toFixed(1)}%`);
  }

  function syncAllSliders() {
    document.querySelectorAll('.ds-slider').forEach(updateSliderFill);
  }

  function applyAppTheme(theme) {
    const resolved = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', resolved);
    $('iconSun').classList.toggle('hidden', resolved !== 'dark');
    $('iconMoon').classList.toggle('hidden', resolved === 'dark');
    try { localStorage.setItem('matgrid_ui_theme', resolved); } catch (_) {}
  }

  function syncUIFromState() {
    dropdowns.preset.setValue(state.presetId || 'custom');
    dropdowns.origin.setValue(state.originCorner || 'bottom-left');
    dropdowns.notePosition.setValue(state.notePosition || 'bottom-right');

    $('resW').value = state.resW;
    $('resH').value = state.resH;
    $('diagInches').value = state.diagInches;
    $('physWidthCm').value = state.physWidthCm;
    $('directPpi').value = state.directPpi;

    document.querySelectorAll('#scaleModeGroup .ds-tab').forEach(b => {
      b.classList.toggle('active', b.dataset.mode === state.scaleMode);
    });
    $('modeDiagonalBox').classList.toggle('hidden', state.scaleMode !== 'diagonal');
    $('modeDimensionsBox').classList.toggle('hidden', state.scaleMode !== 'dimensions');
    $('modePpiBox').classList.toggle('hidden', state.scaleMode !== 'ppi');

    document.querySelectorAll('#unitGroup .ds-tab').forEach(b => {
      b.classList.toggle('active', b.dataset.unit === state.unit);
    });

    document.querySelectorAll('.grid-style-card').forEach(c => {
      c.classList.toggle('active', c.dataset.gridStyleId === (state.gridStyle || 'cutting-mat'));
    });

    $('marginCm').value = state.marginCm;
    $('marginVal').textContent = `${Number(state.marginCm).toFixed(1)} cm`;
    $('majorEvery').value = state.majorEvery;
    $('majorVal').textContent = `${state.majorEvery} ${state.unit}`;

    $('taskbarOffset').checked = !!state.taskbarOffset;
    $('taskbarHeightPx').value = state.taskbarHeightPx;
    $('taskbarHeightVal').textContent = `${Math.round(state.taskbarHeightPx)} px`;
    $('taskbarHeightBox').classList.toggle('hidden', !state.taskbarOffset);

    $('showSubgrid').checked = !!state.showSubgrid;
    $('showAngles').checked = !!state.showAngles;
    $('showNumbersTop').checked = !!state.showNumbersTop;
    $('showNumbersSides').checked = !!state.showNumbersSides;
    $('showNumbersBottom').checked = !!state.showNumbersBottom;
    $('rotateSideNumbers').checked = !!state.rotateSideNumbers;
    $('showSpecBadge').checked = !!state.showSpecBadge;

    document.querySelectorAll('.theme-card').forEach(c => {
      c.classList.toggle('active', c.dataset.themeId === state.themeId);
    });
    $('bgColor').value = state.bgColor;
    $('bgColorHex').textContent = state.bgColor;
    $('lineColor').value = state.lineColor;
    $('lineColorHex').textContent = state.lineColor;
    $('textColor').value = state.textColor;
    $('textColorHex').textContent = state.textColor;
    $('accentColor').value = state.accentColor;
    $('accentColorHex').textContent = state.accentColor;
    $('gridOpacity').value = state.gridOpacity;
    $('gridOpacityVal').textContent = `${Math.round(state.gridOpacity * 100)}%`;
    $('matteTexture').checked = !!state.matteTexture;
    $('showShadows').checked = !!state.showShadows;
    $('shadowIntensity').value = state.shadowIntensity;
    $('shadowIntensityVal').textContent = `${Math.round(state.shadowIntensity * 100)}%`;
    $('showLightGlow').checked = !!state.showLightGlow;
    $('lightGlowIntensity').value = state.lightGlowIntensity;
    $('lightGlowIntensityVal').textContent = `${Math.round(state.lightGlowIntensity * 100)}%`;
    $('shadowFlip').checked = !!state.shadowFlip;
    $('shadowControlsBox').classList.toggle('hidden', !state.showShadows);
    $('lightGlowControlsBox').classList.toggle('hidden', !state.showLightGlow);
    $('lightDirectionBox').classList.toggle('hidden', !state.showShadows && !state.showLightGlow);

    $('showCenterBox').checked = !!state.showCenterBox;
    $('centerTitle').value = state.centerTitle;
    $('centerBoxW').value = state.centerBoxW;
    $('centerBoxH').value = state.centerBoxH;
    $('centerFontScale').value = state.centerFontScale;
    $('centerFontScaleVal').textContent = `${Number(state.centerFontScale).toFixed(2)}x`;
    $('showCornerAccent').checked = !!state.showCornerAccent;

    $('showNoteBox').checked = !!state.showNoteBox;
    $('noteText').value = state.noteText;
    $('noteBoxW').value = state.noteBoxW;
    $('noteBoxH').value = state.noteBoxH;

    syncAllSliders();
  }

  function updateMetricsDisplay(m) {
    const u = m.unit;
    $('diagCmReadout').textContent = `${(m.diagInches * 2.54).toFixed(1)} cm`;
    $('metricPpi').textContent = `${m.ppi.toFixed(1)} PPI`;
    $('metricPxCm').textContent = `${m.pxPerUnit.toFixed(2)} px/${u}`;
    $('metricPhys').textContent = `${m.physWidthCm.toFixed(1)} × ${m.physHeightCm.toFixed(1)} cm`;
    $('metricGrid').textContent = `${m.cols} × ${m.rows} ${u}`;
  }

  function renderNow() {
    renderQueued = false;
    const canvas = $('previewCanvas');
    const metrics = window.MatGridRenderer.renderWallpaper(canvas, state);
    updateMetricsDisplay(metrics);
    saveLastState();

    // Auto-fit on first render or whenever resolution dimensions change
    if (!cam.initialized || lastRenderedW !== metrics.resW || lastRenderedH !== metrics.resH) {
      lastRenderedW = metrics.resW;
      lastRenderedH = metrics.resH;
      fitCanvasToStage();
    }
  }

  function scheduleRender() {
    if (renderQueued) return;
    renderQueued = true;
    requestAnimationFrame(renderNow);
  }

  function bindEvents() {
    // Sidebar tabs
    document.querySelectorAll('.arc-sidebar .sidebar-top .ds-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.tab;
        document.querySelectorAll('.arc-sidebar .sidebar-top .ds-tab').forEach(t => {
          const active = t === tab;
          t.classList.toggle('active', active);
          t.setAttribute('aria-selected', String(active));
        });
        document.querySelectorAll('.tab-panel').forEach(p => {
          p.classList.toggle('active', p.id === `tab-${target}`);
        });
      });
    });

    // Detect current screen resolution
    $('btnDetectScreen').addEventListener('click', () => {
      const dpr = window.devicePixelRatio || 1;
      const nativeW = Math.round(window.screen.width * dpr);
      const nativeH = Math.round(window.screen.height * dpr);
      state.presetId = 'custom';
      state.resW = nativeW;
      state.resH = nativeH;
      syncUIFromState();
      scheduleRender();
      showToast(`Detectado: ${nativeW}×${nativeH} px (escala ${Math.round(dpr * 100)}%). Ajusta las pulgadas o usa "Calibrar 1:1".`);
    });

    // Numeric resolution & physical inputs
    const bindNum = (id, key, markCustom = false) => {
      $(id).addEventListener('input', (e) => {
        const v = Number(e.target.value);
        if (!Number.isFinite(v) || v <= 0) return;
        state[key] = v;
        if (markCustom) {
          state.presetId = 'custom';
          dropdowns.preset.setValue('custom');
        }
        const m = window.MatGridRenderer.computeMetrics(state);
        if (key !== 'physWidthCm') state.physWidthCm = Number(m.physWidthCm.toFixed(1));
        if (key !== 'directPpi') state.directPpi = Number(m.ppi.toFixed(1));
        if (key !== 'diagInches') state.diagInches = Number(m.diagInches.toFixed(1));
        scheduleRender();
      });
    };

    bindNum('resW', 'resW', true);
    bindNum('resH', 'resH', true);
    bindNum('diagInches', 'diagInches', true);
    bindNum('physWidthCm', 'physWidthCm', true);
    bindNum('directPpi', 'directPpi', true);

    // Scale mode segmented
    document.querySelectorAll('#scaleModeGroup .ds-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        const m = window.MatGridRenderer.computeMetrics(state);
        state.diagInches = Number(m.diagInches.toFixed(1));
        state.physWidthCm = Number(m.physWidthCm.toFixed(1));
        state.directPpi = Number(m.ppi.toFixed(1));
        state.scaleMode = btn.dataset.mode;
        syncUIFromState();
        scheduleRender();
      });
    });

    // Unit segmented
    document.querySelectorAll('#unitGroup .ds-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        state.unit = btn.dataset.unit;
        if (state.unit === 'in' && state.majorEvery === 5) state.majorEvery = 4;
        if (state.unit === 'cm' && state.majorEvery === 4) state.majorEvery = 5;
        syncUIFromState();
        scheduleRender();
      });
    });

    // Sliders
    $('marginCm').addEventListener('input', (e) => {
      state.marginCm = Number(e.target.value);
      $('marginVal').textContent = `${state.marginCm.toFixed(1)} cm`;
      updateSliderFill(e.target);
      scheduleRender();
    });
    $('majorEvery').addEventListener('input', (e) => {
      state.majorEvery = Number(e.target.value);
      $('majorVal').textContent = `${state.majorEvery} ${state.unit}`;
      updateSliderFill(e.target);
      scheduleRender();
    });
    $('taskbarHeightPx').addEventListener('input', (e) => {
      state.taskbarHeightPx = Number(e.target.value);
      $('taskbarHeightVal').textContent = `${Math.round(state.taskbarHeightPx)} px`;
      updateSliderFill(e.target);
      scheduleRender();
    });
    $('gridOpacity').addEventListener('input', (e) => {
      state.gridOpacity = Number(e.target.value);
      $('gridOpacityVal').textContent = `${Math.round(state.gridOpacity * 100)}%`;
      updateSliderFill(e.target);
      scheduleRender();
    });
    $('centerFontScale').addEventListener('input', (e) => {
      state.centerFontScale = Number(e.target.value);
      $('centerFontScaleVal').textContent = `${state.centerFontScale.toFixed(2)}x`;
      updateSliderFill(e.target);
      scheduleRender();
    });
    $('shadowIntensity').addEventListener('input', (e) => {
      state.shadowIntensity = Number(e.target.value);
      $('shadowIntensityVal').textContent = `${Math.round(state.shadowIntensity * 100)}%`;
      updateSliderFill(e.target);
      scheduleRender();
    });
    $('lightGlowIntensity').addEventListener('input', (e) => {
      state.lightGlowIntensity = Number(e.target.value);
      $('lightGlowIntensityVal').textContent = `${Math.round(state.lightGlowIntensity * 100)}%`;
      updateSliderFill(e.target);
      scheduleRender();
    });

    // Theme toggle
    $('btnThemeToggle').addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      applyAppTheme(current === 'dark' ? 'light' : 'dark');
    });

    // Checkboxes
    const checkboxKeys = [
      'taskbarOffset', 'showSubgrid', 'showAngles', 'showNumbersTop', 'showNumbersSides',
      'showNumbersBottom', 'rotateSideNumbers', 'showSpecBadge', 'matteTexture',
      'showShadows', 'showLightGlow', 'shadowFlip', 'showCenterBox', 'showCornerAccent', 'showNoteBox'
    ];
    for (const key of checkboxKeys) {
      $(key).addEventListener('change', (e) => {
        state[key] = e.target.checked;
        if (key === 'taskbarOffset') {
          $('taskbarHeightBox').classList.toggle('hidden', !state.taskbarOffset);
          syncAllSliders();
        }
        if (key === 'showShadows' || key === 'showLightGlow') {
          $('shadowControlsBox').classList.toggle('hidden', !state.showShadows);
          $('lightGlowControlsBox').classList.toggle('hidden', !state.showLightGlow);
          $('lightDirectionBox').classList.toggle('hidden', !state.showShadows && !state.showLightGlow);
          syncAllSliders();
        }
        scheduleRender();
      });
    }

    // Colors
    const bindColor = (id, key, hexId) => {
      $(id).addEventListener('input', (e) => {
        state[key] = e.target.value;
        state.themeId = 'custom';
        $(hexId).textContent = e.target.value.toUpperCase();
        document.querySelectorAll('.theme-card').forEach(c => c.classList.remove('active'));
        scheduleRender();
      });
    };
    bindColor('bgColor', 'bgColor', 'bgColorHex');
    bindColor('lineColor', 'lineColor', 'lineColorHex');
    bindColor('textColor', 'textColor', 'textColorHex');
    bindColor('accentColor', 'accentColor', 'accentColorHex');

    // Text & block sizing
    $('centerTitle').addEventListener('input', (e) => {
      state.centerTitle = e.target.value;
      scheduleRender();
    });
    $('noteText').addEventListener('input', (e) => {
      state.noteText = e.target.value;
      scheduleRender();
    });
    for (const key of ['centerBoxW', 'centerBoxH', 'noteBoxW', 'noteBoxH']) {
      $(key).addEventListener('input', (e) => {
        const v = Number(e.target.value);
        if (v > 0) {
          state[key] = v;
          scheduleRender();
        }
      });
    }

    // Export PNG at exact native resolution
    $('btnExport').addEventListener('click', () => {
      const canvas = $('previewCanvas');
      const m = window.MatGridRenderer.renderWallpaper(canvas, state);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `matgrid-${m.resW}x${m.resH}-${Math.round(m.ppi)}ppi-${m.cols}x${m.rows}${m.unit}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast(`PNG exportado (${m.resW}×${m.resH} px · ${m.ppi.toFixed(1)} PPI)`);
      }, 'image/png');
    });

    // 1:1 Physical Calibrator Modal
    const CARD_WIDTH_INCHES = 85.60 / 25.4;
    const CARD_HEIGHT_INCHES = 53.98 / 25.4;

    function updateCalCard(cssPpi) {
      const dpr = window.devicePixelRatio || 1;
      const card = $('calCard');
      card.style.width = `${(CARD_WIDTH_INCHES * cssPpi).toFixed(1)}px`;
      card.style.height = `${(CARD_HEIGHT_INCHES * cssPpi).toFixed(1)}px`;
      const nativePpi = cssPpi * dpr;
      $('calReadout').textContent = `${nativePpi.toFixed(1)} PPI nativo (${(nativePpi / 2.54).toFixed(1)} px/cm)`;
    }

    $('btnCalibrate').addEventListener('click', () => {
      const dpr = window.devicePixelRatio || 1;
      const m = window.MatGridRenderer.computeMetrics(state);
      const initialCssPpi = Math.max(50, Math.min(320, m.ppi / dpr));
      $('calDpr').textContent = dpr.toFixed(2);
      $('calSlider').value = initialCssPpi.toFixed(1);
      updateSliderFill($('calSlider'));
      updateCalCard(initialCssPpi);
      $('calibrateModal').classList.remove('hidden');
    });

    $('calSlider').addEventListener('input', (e) => {
      updateSliderFill(e.target);
      updateCalCard(Number(e.target.value));
    });

    const closeCal = () => $('calibrateModal').classList.add('hidden');
    $('btnCloseCalibrate').addEventListener('click', closeCal);
    $('btnCancelCalibrate').addEventListener('click', closeCal);

    $('btnApplyCalibrate').addEventListener('click', () => {
      const dpr = window.devicePixelRatio || 1;
      const cssPpi = Number($('calSlider').value);
      const nativePpi = Number((cssPpi * dpr).toFixed(1));
      state.scaleMode = 'ppi';
      state.directPpi = nativePpi;
      state.presetId = 'custom';
      const m = window.MatGridRenderer.computeMetrics(state);
      state.diagInches = Number(m.diagInches.toFixed(1));
      state.physWidthCm = Number(m.physWidthCm.toFixed(1));
      syncUIFromState();
      scheduleRender();
      closeCal();
      showToast(`Calibración aplicada: ${nativePpi} PPI nativo`);
    });
  }

  // Boot
  try {
    applyAppTheme(localStorage.getItem('matgrid_ui_theme') || 'dark');
  } catch (_) {
    applyAppTheme('dark');
  }
  initPresetsAndThemes();
  syncUIFromState();
  bindEvents();
  initInfiniteCanvas();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => renderNow());
  } else {
    renderNow();
  }
})();
