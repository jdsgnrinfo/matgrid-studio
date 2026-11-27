/**
 * MatGrid Studio — Application Controller, Presets, Profiles & 1:1 Calibrator
 */

(function () {
  const STORAGE_KEY_PROFILES = 'matgrid_profiles_v1';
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
    scaleMode: 'diagonal', // 'diagonal' | 'dimensions' | 'ppi'
    diagInches: 27.0,
    physWidthCm: 59.7,
    directPpi: 108.8,

    unit: 'cm',
    marginCm: 1.8,
    majorEvery: 5,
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
  let profiles = loadProfiles();
  let renderQueued = false;

  // DOM helpers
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

  function loadProfiles() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PROFILES);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return [];
  }

  function saveProfiles() {
    try {
      localStorage.setItem(STORAGE_KEY_PROFILES, JSON.stringify(profiles));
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

  // Populate static selects & theme swatches
  function initPresetsAndThemes() {
    const presetSel = $('presetSelect');
    presetSel.innerHTML = '';
    for (const p of SCREEN_PRESETS) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      presetSel.appendChild(opt);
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

  function refreshProfileSelect(selectedName) {
    const sel = $('profileSelect');
    sel.innerHTML = '';
    const def = document.createElement('option');
    def.value = '';
    def.textContent = profiles.length ? 'Mis equipos guardados...' : 'Sin perfiles guardados';
    sel.appendChild(def);

    for (const prof of profiles) {
      const opt = document.createElement('option');
      opt.value = prof.name;
      opt.textContent = `${prof.name} (${prof.config.resW}×${prof.config.resH})`;
      if (selectedName && prof.name === selectedName) opt.selected = true;
      sel.appendChild(opt);
    }
  }

  function syncUIFromState() {
    $('presetSelect').value = state.presetId || 'custom';
    $('resW').value = state.resW;
    $('resH').value = state.resH;
    $('diagInches').value = state.diagInches;
    $('physWidthCm').value = state.physWidthCm;
    $('directPpi').value = state.directPpi;

    // Scale mode buttons
    document.querySelectorAll('#scaleModeGroup .ds-tab').forEach(b => {
      b.classList.toggle('active', b.dataset.mode === state.scaleMode);
    });
    $('modeDiagonalBox').classList.toggle('hidden', state.scaleMode !== 'diagonal');
    $('modeDimensionsBox').classList.toggle('hidden', state.scaleMode !== 'dimensions');
    $('modePpiBox').classList.toggle('hidden', state.scaleMode !== 'ppi');

    // Unit
    document.querySelectorAll('#unitGroup .ds-tab').forEach(b => {
      b.classList.toggle('active', b.dataset.unit === state.unit);
    });

    $('marginCm').value = state.marginCm;
    $('marginVal').textContent = `${Number(state.marginCm).toFixed(1)} cm`;
    $('majorEvery').value = state.majorEvery;
    $('majorVal').textContent = `${state.majorEvery} ${state.unit}`;

    $('showSubgrid').checked = !!state.showSubgrid;
    $('showAngles').checked = !!state.showAngles;
    $('showNumbersTop').checked = !!state.showNumbersTop;
    $('showNumbersSides').checked = !!state.showNumbersSides;
    $('showNumbersBottom').checked = !!state.showNumbersBottom;
    $('rotateSideNumbers').checked = !!state.rotateSideNumbers;
    $('showSpecBadge').checked = !!state.showSpecBadge;
    $('originCorner').value = state.originCorner;

    // Style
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

    // Blocks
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
    $('notePosition').value = state.notePosition;

    syncAllSliders();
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

  function updateMetricsDisplay(m) {
    const u = m.unit;
    $('diagCmReadout').textContent = `${(m.diagInches * 2.54).toFixed(1)} cm`;
    $('metricPpi').textContent = `${m.ppi.toFixed(1)} PPI`;
    $('metricPxCm').textContent = `${m.pxPerUnit.toFixed(2)} px/${u}`;
    $('metricPhys').textContent = `${m.physWidthCm.toFixed(1)} × ${m.physHeightCm.toFixed(1)} cm`;
    $('metricGrid').textContent = `${m.cols} × ${m.rows} ${u}`;
    $('stageSummary').textContent = `${m.resW} × ${m.resH} px  ·  ${m.diagInches.toFixed(1)}"  ·  ${m.ppi.toFixed(1)} PPI  ·  ${m.cols} × ${m.rows} ${u}`;
  }

  function renderNow() {
    renderQueued = false;
    const canvas = $('previewCanvas');
    const metrics = window.MatGridRenderer.renderWallpaper(canvas, state);
    updateMetricsDisplay(metrics);
    saveLastState();
  }

  function scheduleRender() {
    if (renderQueued) return;
    renderQueued = true;
    requestAnimationFrame(renderNow);
  }

  function bindEvents() {
    // Tabs (sidebar navigation)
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

    // Presets
    $('presetSelect').addEventListener('change', (e) => {
      const p = SCREEN_PRESETS.find(item => item.id === e.target.value);
      state.presetId = e.target.value;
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
          $('presetSelect').value = 'custom';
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

    // Ranges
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

    // Nexo Core UI Theme Toggle (Dark / Light)
    $('btnThemeToggle').addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      applyAppTheme(current === 'dark' ? 'light' : 'dark');
    });

    // Checkboxes
    const checkboxKeys = [
      'showSubgrid', 'showAngles', 'showNumbersTop', 'showNumbersSides',
      'showNumbersBottom', 'rotateSideNumbers', 'showSpecBadge', 'matteTexture',
      'showShadows', 'showLightGlow', 'shadowFlip', 'showCenterBox', 'showCornerAccent', 'showNoteBox'
    ];
    for (const key of checkboxKeys) {
      $(key).addEventListener('change', (e) => {
        state[key] = e.target.checked;
        if (key === 'showShadows' || key === 'showLightGlow') {
          $('shadowControlsBox').classList.toggle('hidden', !state.showShadows);
          $('lightGlowControlsBox').classList.toggle('hidden', !state.showLightGlow);
          $('lightDirectionBox').classList.toggle('hidden', !state.showShadows && !state.showLightGlow);
          syncAllSliders();
        }
        scheduleRender();
      });
    }

    // Selects
    $('originCorner').addEventListener('change', (e) => {
      state.originCorner = e.target.value;
      scheduleRender();
    });
    $('notePosition').addEventListener('change', (e) => {
      state.notePosition = e.target.value;
      scheduleRender();
    });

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

    // Zoom controls
    $('btnZoomFit').addEventListener('click', () => {
      $('canvasViewport').classList.remove('zoom-100');
      $('btnZoomFit').classList.add('active');
      $('btnZoom100').classList.remove('active');
    });
    $('btnZoom100').addEventListener('click', () => {
      $('canvasViewport').classList.add('zoom-100');
      $('btnZoom100').classList.add('active');
      $('btnZoomFit').classList.remove('active');
    });

    // Profiles
    $('profileSelect').addEventListener('change', (e) => {
      const name = e.target.value;
      if (!name) return;
      const found = profiles.find(p => p.name === name);
      if (found) {
        state = { ...DEFAULT_STATE, ...found.config };
        syncUIFromState();
        scheduleRender();
        showToast(`Perfil cargado: ${name}`);
      }
    });

    $('btnSaveProfile').addEventListener('click', () => {
      const suggested = `Equipo ${state.resW}×${state.resH}`;
      const name = window.prompt('Nombre para este equipo / perfil:', suggested);
      if (!name || !name.trim()) return;
      const clean = name.trim();
      const idx = profiles.findIndex(p => p.name.toLowerCase() === clean.toLowerCase());
      const entry = { name: clean, config: { ...state } };
      if (idx >= 0) profiles[idx] = entry;
      else profiles.push(entry);
      saveProfiles();
      refreshProfileSelect(clean);
      showToast(`Perfil guardado: ${clean}`);
    });

    $('btnDeleteProfile').addEventListener('click', () => {
      const name = $('profileSelect').value;
      if (!name) return;
      profiles = profiles.filter(p => p.name !== name);
      saveProfiles();
      refreshProfileSelect();
      showToast(`Perfil eliminado: ${name}`);
    });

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
    const CARD_WIDTH_INCHES = 85.60 / 25.4; // ISO/IEC 7810 ID-1 standard credit card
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
  refreshProfileSelect();
  syncUIFromState();
  bindEvents();

  // Wait for web fonts so canvas text renders with Inter / JetBrains Mono
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => renderNow());
  } else {
    renderNow();
  }
})();
