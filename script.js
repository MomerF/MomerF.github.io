/* ============================================================================
   1. Animated VLSI Silicon Metal-Routing & Clock-Pulse Canvas Background
   ============================================================================ */
(function initVlsiCanvas() {
  const canvas = document.getElementById('vlsi-bg');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let width, height, traces = [], pulses = [];
  const GRID = 44;
  const COLORS = [
    'rgba(56, 189, 248, 0.20)',  // Metal 1 / Poly Cyan
    'rgba(245, 158, 11, 0.16)',  // Metal 2 / Copper Amber
    'rgba(16, 185, 129, 0.16)',  // Diffusion Emerald
  ];
  const PULSE_COLORS = ['#38bdf8', '#f59e0b', '#10b981'];

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    buildTraces();
  }

  function buildTraces() {
    traces = [];
    pulses = [];
    const count = Math.min(28, Math.max(14, Math.floor(width / 55)));
    for (let i = 0; i < count; i++) {
      let x = Math.floor(Math.random() * (width / GRID)) * GRID;
      let y = Math.floor(Math.random() * (height / GRID)) * GRID;
      const pts = [{ x, y }];
      const segs = 4 + Math.floor(Math.random() * 5);
      let horiz = Math.random() > 0.5;
      for (let s = 0; s < segs; s++) {
        const len = (2 + Math.floor(Math.random() * 5)) * GRID * (Math.random() > 0.5 ? 1 : -1);
        if (horiz) x = Math.max(0, Math.min(width, x + len));
        else y = Math.max(0, Math.min(height, y + len));
        pts.push({ x, y });
        horiz = !horiz;
      }
      const colorIdx = i % COLORS.length;
      traces.push({ pts, color: COLORS[colorIdx], pulseColor: PULSE_COLORS[colorIdx] });
      pulses.push({
        traceIdx: i,
        seg: 0,
        t: Math.random(),
        speed: 0.004 + Math.random() * 0.006,
      });
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);

    // Subtle wafer grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.045)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x < width; x += GRID) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = 0; y < height; y += GRID) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    // Manhattan metal routing traces + vias
    for (const tr of traces) {
      ctx.strokeStyle = tr.color;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      tr.pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();

      // Vias at start/end
      const p0 = tr.pts[0];
      const pN = tr.pts[tr.pts.length - 1];
      ctx.fillStyle = tr.color;
      ctx.fillRect(p0.x - 2.5, p0.y - 2.5, 5, 5);
      ctx.beginPath();
      ctx.arc(pN.x, pN.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Moving signal/clock pulses along routing tracks
    for (const pulse of pulses) {
      const tr = traces[pulse.traceIdx];
      if (!tr || tr.pts.length < 2) continue;
      const a = tr.pts[pulse.seg];
      const b = tr.pts[pulse.seg + 1];
      const px = a.x + (b.x - a.x) * pulse.t;
      const py = a.y + (b.y - a.y) * pulse.t;

      ctx.beginPath();
      ctx.fillStyle = tr.pulseColor;
      ctx.shadowColor = tr.pulseColor;
      ctx.shadowBlur = 10;
      ctx.arc(px, py, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      pulse.t += pulse.speed;
      if (pulse.t >= 1) {
        pulse.t = 0;
        pulse.seg = (pulse.seg + 1) % (tr.pts.length - 1);
      }
    }

    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', resize);
  resize();
  draw();
})();

/* ============================================================================
   2. Interactive RTL-to-GDSII Flow Explorer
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
    desc: 'Signoff verification (DRC, LVS, ERC, DFM) alongside transistor-level schematic capture, transient power analysis, and full-custom CMOS layout in Cadence Virtuoso.',
    tools: ['Cadence Virtuoso', 'DRC / LVS / DFM', '180nm CMOS', 'ADE / ViVA'],
    highlights: [
      '180nm CMOS ECRL Adiabatic 2:1 TG-MUX achieving 75% power reduction (20 µW → 5 µW)',
      'Memory block element transistor-level schematic simulation and DRC/LVS-clean custom layout',
      'Physical verification signoff (DRC/LVS/DFM) across block-level ASIC PD flows'
    ]
  }
};

(function initFlowExplorer() {
  const detail = document.getElementById('flow-detail');
  const buttons = document.querySelectorAll('.flow-node');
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
   3. Project Category Filter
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
   4. Schematic & Plot Lightbox Viewer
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
