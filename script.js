/* ============================================================================
   0. Futuristic Light-Mode VLSI Background Automation + EDA Probe Cursor
   ============================================================================ */
(function initVlsiAutomation() {
  const canvas = document.getElementById('vlsi-canvas');
  const cursorEl = document.getElementById('eda-cursor');
  const coordsEl = document.getElementById('eda-coords');
  const toggleBtn = document.getElementById('fx-toggle');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let fxEnabled = !prefersReduced;
  if (!fxEnabled) {
    document.body.classList.add('fx-off');
    if (toggleBtn) {
      toggleBtn.textContent = 'VLSI FX: OFF';
      toggleBtn.classList.add('off');
    }
  }

  let W = 0, H = 0, dpr = 1;
  const GRID = 48;

  // Light-mode EDA silicon palette (Cobalt M1, Copper M2, Emerald Diffusion, Violet Poly)
  const LAYERS = [
    { stroke: 'rgba(37, 99, 235, 0.24)', pulse: '#2563eb' },
    { stroke: 'rgba(180, 83, 9, 0.22)',  pulse: '#d97706' },
    { stroke: 'rgba(5, 150, 105, 0.22)', pulse: '#059669' },
    { stroke: 'rgba(124, 58, 237, 0.18)', pulse: '#7c3aed' }
  ];

  let traces = [];
  let pulses = [];
  let macros = [];
  let ripples = [];
  let mouse = { x: -9999, y: -9999, active: false };
  let cur = { x: -9999, y: -9999 };
  let clockPhase = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildSiliconScene();
  }

  function buildSiliconScene() {
    traces = [];
    pulses = [];
    macros = [];

    // 1. Orthogonal Manhattan Metal Routing Nets (PD Layer)
    const numTraces = Math.min(26, Math.max(12, Math.floor(W / 62)));
    for (let i = 0; i < numTraces; i++) {
      let x = Math.floor(Math.random() * (W / GRID)) * GRID;
      let y = Math.floor(Math.random() * (H / GRID)) * GRID;
      const pts = [{ x, y }];
      const segs = 4 + Math.floor(Math.random() * 5);
      let horiz = Math.random() > 0.5;
      for (let s = 0; s < segs; s++) {
        const len = (2 + Math.floor(Math.random() * 4)) * GRID * (Math.random() > 0.5 ? 1 : -1);
        if (horiz) x = Math.max(GRID, Math.min(W - GRID, x + len));
        else y = Math.max(GRID, Math.min(H - GRID, y + len));
        pts.push({ x, y });
        horiz = !horiz;
      }
      const layer = LAYERS[i % LAYERS.length];
      traces.push({ pts, layer });
      pulses.push({
        traceIdx: i,
        seg: 0,
        t: Math.random(),
        speed: 0.0045 + Math.random() * 0.0055
      });
    }

    // 2. Subtle Floorplan Macro / Analog Sub-Block Regions (PD + Analog Layout)
    const macroLabels = ['PLL_CORE', 'LNA_180nm', 'SRAM_64K', 'DFF_SYNC', 'TG_MUX', 'RF_DAC'];
    const numMacros = Math.min(macroLabels.length, W < 768 ? 3 : 6);
    for (let i = 0; i < numMacros; i++) {
      const mw = (2 + (i % 2)) * GRID;
      const mh = 2 * GRID;
      const colBand = i % 2 === 0 ? Math.floor(Math.random() * 2) + 1 : Math.max(2, Math.floor(W / GRID) - 4);
      const mx = Math.min(W - mw - 16, colBand * GRID);
      const my = ((i + 1) * Math.floor(H / (numMacros + 1))) - (mh / 2);
      macros.push({
        x: Math.round(mx / GRID) * GRID,
        y: Math.round(my / GRID) * GRID,
        w: mw,
        h: mh,
        label: macroLabels[i],
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  function drawDigitalWaveform(yBase, label, freq, phaseShift, color) {
    const stepW = 28;
    const amp = 10;
    const offset = (clockPhase * freq + phaseShift) % (stepW * 2);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    let high = false;
    for (let x = -stepW * 2; x < W + stepW * 2; x += stepW) {
      const px = x - offset;
      const y = high ? yBase - amp : yBase + amp;
      const yNext = !high ? yBase - amp : yBase + amp;
      if (x === -stepW * 2) ctx.moveTo(px, y);
      else ctx.lineTo(px, y);
      ctx.lineTo(px, yNext);
      high = !high;
    }
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = '600 9px "JetBrains Mono", monospace';
    ctx.fillText(label, 14, yBase - amp - 4);
    ctx.restore();
  }

  function render() {
    if (fxEnabled) {
      ctx.clearRect(0, 0, W, H);
      clockPhase += 0.45;

      // A. Subtle RTL Timing Waveform Strip near bottom edge
      drawDigitalWaveform(H - 26, 'CLK_400MHz', 0.9, 0, 'rgba(37, 99, 235, 0.26)');
      drawDigitalWaveform(H - 52, 'TX_DATA_BUS', 0.55, 18, 'rgba(180, 83, 9, 0.22)');

      // B. Floorplan Macro & Analog Layout Blocks
      for (const m of macros) {
        const dist = Math.hypot(mouse.x - (m.x + m.w / 2), mouse.y - (m.y + m.h / 2));
        const near = dist < 170;
        const pulseAlpha = near ? 0.24 : 0.08 + 0.03 * Math.sin(clockPhase * 0.04 + m.phase);

        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = near ? 'rgba(29, 78, 216, 0.32)' : `rgba(15, 23, 42, ${pulseAlpha})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(m.x, m.y, m.w, m.h);
        ctx.setLineDash([]);

        // Pin stubs on left & right of macro
        ctx.strokeStyle = near ? 'rgba(180, 83, 9, 0.4)' : 'rgba(15, 23, 42, 0.10)';
        for (let py = m.y + 16; py < m.y + m.h - 10; py += 20) {
          ctx.beginPath();
          ctx.moveTo(m.x - 6, py); ctx.lineTo(m.x, py);
          ctx.moveTo(m.x + m.w, py); ctx.lineTo(m.x + m.w + 6, py);
          ctx.stroke();
        }

        ctx.fillStyle = near ? 'rgba(29, 78, 216, 0.48)' : 'rgba(15, 23, 42, 0.16)';
        ctx.font = '600 9px "JetBrains Mono", monospace';
        ctx.fillText(m.label, m.x + 8, m.y + 15);
        ctx.restore();
      }

      // C. Orthogonal Metal Routing Tracks & Vias
      for (const tr of traces) {
        ctx.strokeStyle = tr.layer.stroke;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        tr.pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.stroke();

        // Square Vias + Proximity Cursor Probe Highlight
        for (const p of tr.pts) {
          const d = Math.hypot(mouse.x - p.x, mouse.y - p.y);
          if (d < 135) {
            const strength = 1 - d / 135;
            ctx.strokeStyle = `rgba(29, 78, 216, ${(strength * 0.28).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(mouse.x, mouse.y);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();

            ctx.fillStyle = `rgba(29, 78, 216, ${(0.25 + strength * 0.55).toFixed(3)})`;
            ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
          } else {
            ctx.fillStyle = tr.layer.stroke;
            ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
          }
        }
      }

      // D. Traveling Signal / Clock Packets along Routing Nets
      for (const p of pulses) {
        const tr = traces[p.traceIdx];
        if (!tr || tr.pts.length < 2) continue;
        const a = tr.pts[p.seg];
        const b = tr.pts[p.seg + 1];
        const px = a.x + (b.x - a.x) * p.t;
        const py = a.y + (b.y - a.y) * p.t;

        ctx.beginPath();
        ctx.fillStyle = tr.layer.pulse;
        ctx.arc(px, py, 2.3, 0, Math.PI * 2);
        ctx.fill();

        // Crisp trailing signal ring
        ctx.beginPath();
        ctx.strokeStyle = tr.layer.stroke;
        ctx.lineWidth = 1;
        ctx.arc(px, py, 5.5, 0, Math.PI * 2);
        ctx.stroke();

        p.t += p.speed;
        if (p.t >= 1) {
          p.t = 0;
          p.seg = (p.seg + 1) % (tr.pts.length - 1);
        }
      }

      // E. Click Via-Contact / Clock-Edge Ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += 2.6;
        r.alpha -= 0.022;
        if (r.alpha <= 0) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.strokeStyle = `rgba(29, 78, 216, ${r.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();

        // Orthogonal via cross inside ripple
        ctx.strokeStyle = `rgba(180, 83, 9, ${(r.alpha * 0.7).toFixed(3)})`;
        ctx.strokeRect(r.x - 4, r.y - 4, 8, 8);
        ctx.restore();
      }

      // F. Smooth EDA Reticle Cursor Tracking
      if (cursorEl && mouse.active) {
        cur.x += (mouse.x - cur.x) * 0.28;
        cur.y += (mouse.y - cur.y) * 0.28;
        cursorEl.style.transform = `translate3d(${cur.x}px, ${cur.y}px, 0)`;
      }
    }
    requestAnimationFrame(render);
  }

  // Pointer & Interactive Listeners
  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    if (!mouse.active) {
      cur.x = e.clientX;
      cur.y = e.clientY;
      mouse.active = true;
      if (cursorEl) cursorEl.classList.add('visible');
    }
    if (coordsEl) {
      const sx = String(Math.round(e.clientX * 0.65)).padStart(3, '0');
      const sy = String(Math.round((e.clientY + window.scrollY) * 0.65)).padStart(3, '0');
      coordsEl.textContent = `X: ${sx}µm  Y: ${sy}µm`;
    }
  }, { passive: true });

  document.addEventListener('mouseleave', () => {
    mouse.active = false;
    if (cursorEl) cursorEl.classList.remove('visible');
  });

  window.addEventListener('mousedown', (e) => {
    if (!fxEnabled) return;
    ripples.push({ x: e.clientX, y: e.clientY, radius: 6, alpha: 0.65 });
    if (cursorEl) cursorEl.classList.add('clicking');
  });
  window.addEventListener('mouseup', () => {
    if (cursorEl) cursorEl.classList.remove('clicking');
  });

  // Hover snap reticle on interactive UI elements
  const hoverTargets = 'a, button, .proj-card, .step-btn, img.zoomable';
  document.addEventListener('mouseover', (e) => {
    if (cursorEl && e.target.closest(hoverTargets)) cursorEl.classList.add('hovering');
  });
  document.addEventListener('mouseout', (e) => {
    if (cursorEl && e.target.closest(hoverTargets)) cursorEl.classList.remove('hovering');
  });

  // FX Toggle button
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      fxEnabled = !fxEnabled;
      document.body.classList.toggle('fx-off', !fxEnabled);
      toggleBtn.textContent = fxEnabled ? 'VLSI FX: ON' : 'VLSI FX: OFF';
      toggleBtn.classList.toggle('off', !fxEnabled);
      if (!fxEnabled) ctx.clearRect(0, 0, W, H);
    });
  }

  window.addEventListener('resize', resize);
  resize();
  render();
})();

/* ============================================================================
   1. Interactive RTL-to-GDSII Flow Explorer
   ============================================================================ */
const FLOW_STAGES = {
  rtl: {
    title: '01. RTL Design & Assertion-Based Verification',
    desc: 'Cycle-accurate hardware modeling in Pure VHDL & SystemVerilog alongside assertion-based functional verification (SVA) and RFSoC hardware validation.',
    tools: ['VHDL', 'SystemVerilog (SVA)', 'Verilog', 'Vitis HLS', 'Xilinx Vivado', 'Cadence Xcelium', 'Synopsys VCS'],
    highlights: [
      'ISRO–ISTRAC RFSoC ZU49DR pure VHDL Telemetry Simulator (15/15 RIGOL DSA832E tests)',
      'Vending Machine 5-state Moore FSM verified with 7 SVA properties (21/21 PASS, 90% coverage)',
      'Icarus Verilog SA0/SA1 fault injection across 11 GaN HEMT MMIC nets (2,208-sample dataset)'
    ]
  },
  synth: {
    title: '02. Logic Synthesis & Gate-Level Netlist',
    desc: 'Translating RTL into timing- and area-optimized gate-level netlists constrained by SDC timing specifications, clock definitions, and design rules.',
    tools: ['Cadence Genus', 'OpenROAD (Yosys)', 'SDC Constraints', 'Tcl Scripting'],
    highlights: [
      'Constraint-driven synthesis for multi-clock high-frequency designs (~400 MHz targets)',
      'Pre-layout timing, area, and gate-count optimization before PnR handoff',
      'Clean netlist and SDC handoff into Synopsys IC Compiler & OpenROAD'
    ]
  },
  floorplan: {
    title: '03. Floorplanning, Macro & Power Grid Planning',
    desc: 'Defining die/core utilization, pin/I/O placement, macro placement with keepout halos, and robust VDD/VSS power rings and stripes to minimize IR drop.',
    tools: ['Synopsys IC Compiler (ICC)', 'OpenROAD', 'Tcl', '28nm / 32nm Nodes'],
    highlights: [
      'Iterative floorplanning and macro placement for ORCA TOP (50K+ standard cells, multiple macros)',
      'I/O pad/pin placement and power distribution network (PDN) planning',
      'Congestion-aware channel allocation and placement blockage setup'
    ]
  },
  pnr: {
    title: '04. Placement, Clock Tree Synthesis (CTS) & Routing',
    desc: 'Timing-driven standard cell placement, low-skew Clock Tree Synthesis (CTS), and global/detail metal routing while meeting congestion and SI targets.',
    tools: ['Synopsys IC Compiler (ICC)', 'OpenROAD', 'CTS Skew Balancing', 'Detail Routing'],
    highlights: [
      'End-to-end PnR execution on ORCA TOP (28nm/32nm, ~400 MHz) and AES-128 Core (OpenROAD)',
      'Clock tree balancing for minimal insertion delay and skew across multi-clock domains',
      'Congestion mitigation, via optimization, and clean DRC-aware routing'
    ]
  },
  sta: {
    title: '05. Static Timing Analysis (STA) & ECO Timing Closure',
    desc: 'Analyzing setup/hold slack across multi-corner multi-mode (MCMM) scenarios and closing timing violations through targeted Engineering Change Orders (ECOs).',
    tools: ['Cadence Tempus', 'Synopsys ICC', 'Setup / Hold Analysis', 'Timing ECOs'],
    highlights: [
      'Setup and hold violation root-cause analysis and buffer/VT-swap ECO fixes',
      'Achieved timing closure on multi-clock ~400 MHz ORCA TOP block implementation',
      'Vivado timing closure for high-speed RFSoC ZU49DR RF-DAC datapaths'
    ]
  },
  signoff: {
    title: '06. Physical Verification (DRC/LVS) & Analog Custom Layout',
    desc: 'Signoff verification (DRC, LVS, Antenna, Density, DFM) alongside transistor-level schematic capture, transient power analysis, and full-custom CMOS layout in Cadence Virtuoso.',
    tools: ['Cadence Virtuoso', 'DRC / LVS / Antenna / Density', '180nm CMOS', 'ADE / ViVA', 'LTspice'],
    highlights: [
      '180nm CMOS ECRL Adiabatic 2:1 TG-MUX achieving 75% power reduction (20 µW → 5 µW)',
      'Memory block element transistor-level schematic simulation and DRC/LVS-clean custom layout',
      '5-Day DSCE & NxtGate Semiconductors C2S EDA Tool – CADENCE hands-on training'
    ]
  }
};

(function initFlowExplorer() {
  const detail = document.getElementById('flow-detail');
  const buttons = document.querySelectorAll('.step-btn');
  if (!detail || !buttons.length) return;

  function render(key) {
    const s = FLOW_STAGES[key];
    if (!s) return;
    detail.innerHTML = `
      <div>
        <h3>${s.title}</h3>
        <p>${s.desc}</p>
        <div class="flow-tools">${s.tools.map(t => `<span>${t}</span>`).join('')}</div>
      </div>
      <div class="flow-highlights">
        <h4>Hands-On Highlights</h4>
        <ul>${s.highlights.map(h => `<li>${h}</li>`).join('')}</ul>
      </div>
    `;
  }

  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      buttons.forEach(b => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      render(btn.dataset.stage);
    });
  });

  render('rtl');
})();

/* ============================================================================
   2. Project Category Filter
   ============================================================================ */
(function initProjectFilter() {
  const btns = document.querySelectorAll('.filter-btn');
  const cards = document.querySelectorAll('.proj-card');
  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      btns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.dataset.filter;
      cards.forEach(card => {
        const cats = (card.dataset.category || '').split(' ');
        card.classList.toggle('hidden', filter !== 'all' && !cats.includes(filter));
      });
    });
  });
})();

/* ============================================================================
   3. Schematic & Plot Lightbox Viewer
   ============================================================================ */
(function initLightbox() {
  const lb = document.getElementById('lightbox');
  const lbImg = document.getElementById('lightbox-img');
  const lbCap = document.getElementById('lightbox-caption');
  const lbClose = document.getElementById('lightbox-close');
  if (!lb) return;

  document.querySelectorAll('.zoomable').forEach(img => {
    img.addEventListener('click', () => {
      lbImg.src = img.src;
      lbImg.alt = img.alt;
      lbCap.textContent = img.alt;
      lb.classList.add('open');
      lb.setAttribute('aria-hidden', 'false');
    });
  });

  function close() {
    lb.classList.remove('open');
    lb.setAttribute('aria-hidden', 'true');
  }
  lbClose.addEventListener('click', close);
  lb.addEventListener('click', e => { if (e.target === lb) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
})();
