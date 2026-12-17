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
