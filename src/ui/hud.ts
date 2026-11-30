import { OrbitalConstructionEngine } from '../sim/engine';
import { ScenarioId, SEGMENT_COUNT } from '../sim/types';
import { CameraMode } from '../scene/cameraState';

export interface HudCallbacks {
  onTogglePlay: () => void;
  onStepOnce: () => void;
  onReset: () => void;
  onChangeSpeed: (speed: number) => void;
  onChangeScenario: (scenario: ScenarioId) => void;
  onChangeCameraMode: (mode: CameraMode) => void;
  onSelectSegment: (index: number) => void;
  onSelectPacket: (packetId: number | null) => void;
  onToggleFeedstockCut: () => void;
  onScrubKeyframe: (index: number) => void;
  onReplayFinalSeam: () => void;
}

interface PipelineRowRefs {
  bar: HTMLElement;
  val: HTMLElement;
}

interface GateRowRefs {
  val: HTMLElement;
}

const PIPELINE_LABELS = [
  'Prepared Feedstock',
  'Queued Material',
  'Atmospheric Transit',
  'Loose Orbital',
  'Shaped Arc',
  'Connected Band',
  'Stabilized Ring',
];

const GATE_LABELS = [
  'Material Inv (>=85%)',
  'Coverage (>=95%)',
  'Seams Welded (72/72)',
  'Integrity (>=85%)',
  'Cooling (>=80%)',
];

export class HudController {
  private readonly root: HTMLElement;
  private readonly callbacks: HudCallbacks;

  private hudLayer!: HTMLElement;
  private statusPill!: HTMLElement;
  private scenarioSelect!: HTMLSelectElement;
  private playBtn!: HTMLButtonElement;
  private cutBtn!: HTMLButtonElement;
  private nextPacketBtn!: HTMLButtonElement;
  private collapseBtn!: HTMLButtonElement;
  private canonBtn!: HTMLButtonElement;
  private closeCanonBtn!: HTMLButtonElement;
  private scrubber!: HTMLInputElement;
  private timeLabel!: HTMLElement;
  private telemetryPanel!: HTMLElement;
  private accountingLabel!: HTMLElement;
  private canonModal!: HTMLElement;

  private pipelineRefs: PipelineRowRefs[] = [];
  private gateRefs: GateRowRefs[] = [];
  private inspectorSegLabel!: HTMLElement;
  private inspectorRibVal!: HTMLElement;
  private inspectorInvVal!: HTMLElement;
  private inspectorSeamsVal!: HTMLElement;
  private inspectorCoolVal!: HTMLElement;
  private inspectorArcsVal!: HTMLElement;
  private inspectorTransitVal!: HTMLElement;

  private speedButtons: Map<number, HTMLButtonElement> = new Map();
  private cameraButtons: Map<CameraMode, HTMLButtonElement> = new Map();

  private isHudHidden = false;
  private isPanelCollapsed = typeof window !== 'undefined' && window.innerWidth < 1100;
  private scrubbedKeyframe: number | null = null;

  constructor(container: HTMLElement, callbacks: HudCallbacks) {
    this.root = container;
    this.callbacks = callbacks;
    this.renderShell();
  }

  private renderShell(): void {
    this.root.innerHTML = `
      <div class="hud-layer" id="hud-layer">
        <button id="btn-show-hud" class="hud-restore-btn" aria-label="Show HUD">Show HUD (H)</button>

        <header class="hud-header hud-collapsible">
          <div class="title-block">
            <h1 class="title-main">THE CLOSING OF FALLENSTAR PRIME</h1>
            <div class="title-sub">Year 3 · Blood Eclipse War · Single Blood Ring</div>
          </div>
          <div class="header-controls">
            <span class="status-pill" id="status-pill" role="status" aria-live="polite">ACTIVE EXTRUSION</span>
            <select id="scenario-select" aria-label="Simulation Scenario">
              <option value="standard">Scenario: Standard Closure</option>
              <option value="interrupted">Scenario: Interrupted Feedstock</option>
            </select>
            <button id="btn-canon" type="button">Canon &amp; Assumptions</button>
            <button id="btn-hide-hud" type="button" title="Toggle HUD (H)">Hide HUD</button>
          </div>
        </header>

        <div class="hud-middle hud-collapsible">
          <aside class="telemetry-panel${this.isPanelCollapsed ? ' collapsed' : ''}" id="telemetry-panel" aria-label="Orbital Telemetry">
            <div class="panel-header">
              <span>Orbital Telemetry</span>
              <button id="btn-collapse-panel" type="button" aria-expanded="${!this.isPanelCollapsed}" aria-controls="telemetry-body">${this.isPanelCollapsed ? 'Expand' : 'Collapse'}</button>
            </div>
            <div class="panel-body" id="telemetry-body">
              <div>
                <div class="section-title">7-Stage Material Pipeline</div>
                <div id="pipeline-rows"></div>
                <div class="mono" id="accounting-label" style="margin-top:6px;"></div>
              </div>

              <div>
                <div class="section-title">Completion Gate (Strict)</div>
                <div id="gates-list"></div>
              </div>

              <div>
                <div class="section-title">Segment &amp; Arc Inspector</div>
                <div class="inspector-actions">
                  <button id="btn-prev-arc" type="button">&lt; Prev Arc</button>
                  <button id="btn-next-arc" type="button">Next Arc &gt;</button>
                  <button id="btn-next-packet" type="button">Next Packet</button>
                  <button id="btn-cut-feed" type="button" aria-pressed="false">Cut Feedstock</button>
                </div>
                <div id="inspector-details"></div>
              </div>
            </div>
          </aside>
        </div>

        <nav class="hud-dock hud-collapsible" aria-label="Simulation and Camera Controls">
          <div class="dock-row">
            <div class="btn-group">
              <button id="btn-play" class="btn-primary" type="button" aria-pressed="true">Pause</button>
              <button id="btn-step" class="btn-ghost" type="button">Step</button>
              <button id="btn-reset" class="btn-ghost" type="button">Reset</button>
              <div class="segmented-group" role="group" aria-label="Simulation Speed">
                <button class="speed-btn" type="button" data-speed="0.25" aria-pressed="false">0.25x</button>
                <button class="speed-btn active" type="button" data-speed="1" aria-pressed="true">1x</button>
                <button class="speed-btn" type="button" data-speed="3" aria-pressed="false">3x</button>
                <button class="speed-btn" type="button" data-speed="8" aria-pressed="false">8x</button>
              </div>
            </div>

            <div class="scrubber-wrap">
              <span class="mono" id="time-label">t = 0.0s</span>
              <input id="timeline-scrubber" type="range" min="0" max="0" value="0" aria-label="Timeline Scrubber" />
            </div>

            <button id="btn-replay-seam" class="btn-accent" type="button">Replay Final Seam</button>
          </div>

          <div class="dock-row">
            <div class="cam-tablist" id="camera-btn-group" role="tablist" aria-label="Camera Views">
              <button class="cam-btn active" type="button" role="tab" aria-selected="true" data-mode="overview">1 Overview</button>
              <button class="cam-btn" type="button" role="tab" aria-selected="false" data-mode="equatorial">2 Equatorial</button>
              <button class="cam-btn" type="button" role="tab" aria-selected="false" data-mode="follow_packet">3 Follow Packet</button>
              <button class="cam-btn" type="button" role="tab" aria-selected="false" data-mode="inspect_arc">4 Inspect Arc</button>
              <button class="cam-btn" type="button" role="tab" aria-selected="false" data-mode="sectional">5 Sectional View</button>
              <button class="cam-btn" type="button" role="tab" aria-selected="false" data-mode="final_seam">6 Final Seam</button>
            </div>
            <div class="dock-hint">Click segment or packet in 3D · Space: Play/Pause · H: Toggle HUD</div>
          </div>
        </nav>
      </div>

      <div class="canon-modal" id="canon-modal" role="dialog" aria-modal="true" aria-labelledby="canon-title" aria-hidden="true">
        <div class="canon-card">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
            <h2 id="canon-title">Canon &amp; Reconstruction Assumptions</h2>
            <button id="btn-close-canon" type="button">Close</button>
          </div>
          <h3>Verified Canonical Facts (Starsilk Compendium)</h3>
          <ul>
            <li><strong>Blood Rings:</strong> Drakken-made vitrified biospheric atrocity-structures from the Blood Eclipse War; Fallenstar Prime receives one Blood Ring.</li>
            <li><strong>Pipeline Roles:</strong> Gorevault gathers, renders, and stores usable feedstock; Ringthroat lifts vitrification slurry through the atmosphere in red-black streams, braids biomass into orbit, and applies compression and spin alignment.</li>
            <li><strong>Physical Material:</strong> Opaque crimson glass-state composite with dense dark core mass, suspended ash belts, clot-veins, fused fractures, and stabilization ribs—not an energy halo, asteroid belt, Saturn ring, or uniform torus. No portals or Drakken Starsilk are used.</li>
          </ul>
          <h3>Unverified Reconstruction &amp; Demonstration Assumptions</h3>
          <ul>
            <li><strong>72 Angular Segments (5° each):</strong> Abstract discretization chosen to model mass inventory, coverage, continuity, integrity, and cooling per orbital sector.</li>
            <li><strong>Surface-Anchored Ringthroat &amp; Rotational Drawing (Seam 0 ↔ 1):</strong> Ringthroat is anchored on Fallenstar Prime's surface over Gorevault and rotates with the planet, extending its distended neck into orbit and vomiting slurry behind it until the planet's faster rotation brings Ringthroat back around to rejoin segment 0.</li>
            <li><strong>Quantitative Thresholds &amp; Rates:</strong> Feed rates, packet masses (14–22 units), angular velocities, and completion thresholds (85% inventory, 95% coverage, 90% continuity, 85% integrity, 80% cooling, 72/72 seams) are demonstration parameters, not canonical scientific measurements.</li>
          </ul>
        </div>
      </div>
    `;

    this.hudLayer = this.root.querySelector('#hud-layer')!;
    this.statusPill = this.root.querySelector('#status-pill')!;
    this.scenarioSelect = this.root.querySelector('#scenario-select')!;
    this.playBtn = this.root.querySelector('#btn-play')!;
    this.cutBtn = this.root.querySelector('#btn-cut-feed')!;
    this.nextPacketBtn = this.root.querySelector('#btn-next-packet')!;
    this.collapseBtn = this.root.querySelector('#btn-collapse-panel')!;
    this.canonBtn = this.root.querySelector('#btn-canon')!;
    this.closeCanonBtn = this.root.querySelector('#btn-close-canon')!;
    this.scrubber = this.root.querySelector('#timeline-scrubber')!;
    this.timeLabel = this.root.querySelector('#time-label')!;
    this.telemetryPanel = this.root.querySelector('#telemetry-panel')!;
    this.accountingLabel = this.root.querySelector('#accounting-label')!;
    this.canonModal = this.root.querySelector('#canon-modal')!;

    // Build static DOM rows once and cache element references (zero 12Hz innerHTML thrash)
    const pipelineContainer = this.root.querySelector('#pipeline-rows')!;
    this.pipelineRefs = PIPELINE_LABELS.map((label) => {
      const row = document.createElement('div');
      row.className = 'pipeline-row';
      const lbl = document.createElement('span');
      lbl.textContent = label;
      const track = document.createElement('div');
      track.className = 'bar-track';
      const bar = document.createElement('div');
      bar.className = 'bar-fill';
      track.appendChild(bar);
      const val = document.createElement('span');
      val.className = 'mono';
      row.append(lbl, track, val);
      pipelineContainer.appendChild(row);
      return { bar, val };
    });

    const gatesContainer = this.root.querySelector('#gates-list')!;
    this.gateRefs = GATE_LABELS.map((label) => {
      const row = document.createElement('div');
      row.className = 'gate-row';
      const lbl = document.createElement('span');
      lbl.textContent = label;
      const val = document.createElement('span');
      val.className = 'gate-fail';
      row.append(lbl, val);
      gatesContainer.appendChild(row);
      return { val };
    });

    const inspectorContainer = this.root.querySelector('#inspector-details')!;
    const makeInspectorRow = (labelText: string): [HTMLElement, HTMLElement] => {
      const row = document.createElement('div');
      row.className = 'gate-row';
      const lbl = document.createElement('span');
      lbl.textContent = labelText;
      const val = document.createElement('span');
      val.className = 'mono';
      row.append(lbl, val);
      inspectorContainer.appendChild(row);
      return [lbl, val];
    };
    [this.inspectorSegLabel, this.inspectorRibVal] = makeInspectorRow('Segment #0');
    [, this.inspectorInvVal] = makeInspectorRow('Inventory / Cov');
    [, this.inspectorSeamsVal] = makeInspectorRow('Seams (L / R)');
    [, this.inspectorCoolVal] = makeInspectorRow('Surface / Core Cool');
    [, this.inspectorArcsVal] = makeInspectorRow('Incomplete Arcs');
    [, this.inspectorTransitVal] = makeInspectorRow('Transit');

    // Event listeners
    this.scenarioSelect.addEventListener('change', () => {
      this.scrubbedKeyframe = null;
      this.callbacks.onChangeScenario(this.scenarioSelect.value as ScenarioId);
    });

    this.playBtn.addEventListener('click', () => {
      this.scrubbedKeyframe = null;
      this.callbacks.onTogglePlay();
    });
    this.root.querySelector('#btn-step')!.addEventListener('click', () => {
      this.scrubbedKeyframe = null;
      this.callbacks.onStepOnce();
    });
    this.root.querySelector('#btn-reset')!.addEventListener('click', () => {
      this.scrubbedKeyframe = null;
      this.callbacks.onReset();
    });
    this.cutBtn.addEventListener('click', () => this.callbacks.onToggleFeedstockCut());
    this.root.querySelector('#btn-replay-seam')!.addEventListener('click', () => {
      this.scrubbedKeyframe = null;
      this.callbacks.onReplayFinalSeam();
    });

    this.scrubber.addEventListener('input', () => {
      const kf = Number(this.scrubber.value);
      this.scrubbedKeyframe = kf;
      this.callbacks.onScrubKeyframe(kf);
    });

    this.root.querySelectorAll<HTMLButtonElement>('.speed-btn').forEach((btn) => {
      const spd = Number(btn.dataset.speed);
      this.speedButtons.set(spd, btn);
      btn.addEventListener('click', () => this.callbacks.onChangeSpeed(spd));
    });

    this.root.querySelectorAll<HTMLButtonElement>('.cam-btn').forEach((btn) => {
      const mode = btn.dataset.mode as CameraMode;
      this.cameraButtons.set(mode, btn);
      btn.addEventListener('click', () => this.callbacks.onChangeCameraMode(mode));
    });

    this.collapseBtn.addEventListener('click', () => {
      this.isPanelCollapsed = !this.isPanelCollapsed;
      this.telemetryPanel.classList.toggle('collapsed', this.isPanelCollapsed);
      this.collapseBtn.textContent = this.isPanelCollapsed ? 'Expand' : 'Collapse';
      this.collapseBtn.setAttribute('aria-expanded', String(!this.isPanelCollapsed));
    });

    this.root.querySelector('#btn-hide-hud')!.addEventListener('click', () => this.toggleHud());
    this.root.querySelector('#btn-show-hud')!.addEventListener('click', () => this.toggleHud());

    this.canonBtn.addEventListener('click', () => this.openCanonModal());
    this.closeCanonBtn.addEventListener('click', () => this.closeCanonModal());
    this.canonModal.addEventListener('click', (e) => {
      if (e.target === this.canonModal) {
        this.closeCanonModal();
      }
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.canonModal.classList.contains('open')) {
        this.closeCanonModal();
      }
    });

    this.root.querySelector('#btn-prev-arc')!.addEventListener('click', () => this.cycleArc(-1));
    this.root.querySelector('#btn-next-arc')!.addEventListener('click', () => this.cycleArc(1));
    this.nextPacketBtn.addEventListener('click', () => this.cyclePacket());
  }

  private openCanonModal(): void {
    this.canonModal.classList.add('open');
    this.canonModal.setAttribute('aria-hidden', 'false');
    this.closeCanonBtn.focus();
  }

  private closeCanonModal(): void {
    this.canonModal.classList.remove('open');
    this.canonModal.setAttribute('aria-hidden', 'true');
    this.canonBtn.focus();
  }

  private lastEngineRef: OrbitalConstructionEngine | null = null;
  private lastSelectedSegment = 0;
  private lastSelectedPacketId: number | null = null;

  private cycleArc(dir: -1 | 1): void {
    if (!this.lastEngineRef) return;
    const arcs = this.lastEngineRef.getIncompleteArcs();
    if (arcs.length > 0) {
      const currIdx = arcs.findIndex((a) => a.segmentIndices.includes(this.lastSelectedSegment));
      const nextArc = arcs[(currIdx + dir + arcs.length) % arcs.length];
      const midSeg = nextArc.segmentIndices[Math.floor(nextArc.segmentIndices.length / 2)];
      this.callbacks.onSelectSegment(midSeg);
      this.callbacks.onChangeCameraMode('inspect_arc');
    } else {
      const next = (this.lastSelectedSegment + dir * 6 + SEGMENT_COUNT) % SEGMENT_COUNT;
      this.callbacks.onSelectSegment(next);
    }
  }

  private cyclePacket(): void {
    if (!this.lastEngineRef || this.lastEngineRef.packets.length === 0) return;
    const pkts = this.lastEngineRef.packets;
    const idx = pkts.findIndex((p) => p.id === this.lastSelectedPacketId);
    const next = pkts[(idx + 1) % pkts.length];
    this.callbacks.onSelectPacket(next.id);
    this.callbacks.onChangeCameraMode('follow_packet');
  }

  public clearScrubLock(): void {
    this.scrubbedKeyframe = null;
  }

  public toggleHud(): void {
    this.isHudHidden = !this.isHudHidden;
    this.hudLayer.classList.toggle('hud-hidden', this.isHudHidden);
  }

  public update(
    engine: OrbitalConstructionEngine,
    isPlaying: boolean,
    speed: number,
    cameraMode: CameraMode,
    selectedSegmentIndex: number,
    selectedPacketId: number | null,
  ): void {
    this.lastEngineRef = engine;
    this.lastSelectedSegment = selectedSegmentIndex;
    this.lastSelectedPacketId = selectedPacketId;

    if (isPlaying) {
      this.scrubbedKeyframe = null;
    }

    const status = engine.getCompletionStatus();
    const acc = engine.getMaterialAccounting();

    this.playBtn.textContent = isPlaying ? 'Pause' : 'Play';
    this.playBtn.setAttribute('aria-pressed', String(isPlaying));
    this.scenarioSelect.value = engine.scenario;

    this.cutBtn.textContent = engine.feedstockCut ? 'Resume Feedstock' : 'Cut Feedstock';
    this.cutBtn.classList.toggle('active', engine.feedstockCut);
    this.cutBtn.setAttribute('aria-pressed', String(engine.feedstockCut));

    this.nextPacketBtn.disabled = engine.packets.length === 0;
    this.nextPacketBtn.title =
      engine.packets.length === 0 ? 'No material packets currently in transit' : 'Follow next material packet';

    this.speedButtons.forEach((btn, spd) => {
      const active = spd === speed;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    this.cameraButtons.forEach((btn, m) => {
      const active = m === cameraMode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    const maxKf = Math.max(0, engine.getKeyframeCount() - 1);
    this.scrubber.max = String(maxKf);
    if (this.scrubbedKeyframe === null) {
      this.scrubber.value = String(maxKf);
    }
    this.timeLabel.textContent = `t = ${engine.timeElapsed.toFixed(1)}s`;

    // Status pill
    this.statusPill.classList.remove('complete', 'interrupted');
    if (status.isComplete) {
      this.statusPill.textContent = 'STABILIZED BLOOD RING';
      this.statusPill.classList.add('complete');
    } else if (
      engine.feedstockCut ||
      (engine.preparedFeedstock <= 0.1 && engine.queuedMaterial <= 0.1 && engine.packets.length === 0)
    ) {
      this.statusPill.textContent = 'INTERRUPTED — UNFINISHED';
      this.statusPill.classList.add('interrupted');
    } else {
      this.statusPill.textContent = 'ACTIVE EXTRUSION';
    }

    // 7-stage pipeline bars (cached DOM nodes)
    const total = Math.max(1, acc.initialTotalMass);
    const stageValues = [
      acc.preparedFeedstock,
      acc.queuedMaterial,
      acc.atmosphericTransit,
      acc.looseOrbitalMaterial,
      acc.shapedArcMaterial,
      acc.connectedBand,
      acc.stabilizedBloodRing,
    ];
    for (let i = 0; i < stageValues.length; i++) {
      const val = stageValues[i];
      const pct = Math.min(100, (val / total) * 100);
      this.pipelineRefs[i].bar.style.width = `${pct.toFixed(1)}%`;
      this.pipelineRefs[i].val.textContent = val.toFixed(0);
    }

    this.accountingLabel.textContent = `Σ ${acc.accountedTotalMass.toFixed(1)} / ${acc.initialTotalMass.toFixed(1)} (err ${acc.conservationError.toExponential(1)})`;

    // Completion gates (cached DOM nodes)
    const gateStates: [string, boolean][] = [
      [
        `${(status.meanMaterialInventory * 100).toFixed(0)}%`,
        engine.segments.every((s) => s.materialInventory >= 0.85),
      ],
      [`${(status.meanCoverage * 100).toFixed(0)}%`, engine.segments.every((s) => s.coverage >= 0.95)],
      [`${status.closedSeamsCount}/72`, status.closedSeamsCount === SEGMENT_COUNT],
      [`${(status.meanIntegrity * 100).toFixed(0)}%`, engine.segments.every((s) => s.integrity >= 0.85)],
      [`${(status.meanCooling * 100).toFixed(0)}%`, engine.segments.every((s) => s.coolingState >= 0.8)],
    ];
    for (let i = 0; i < gateStates.length; i++) {
      const [valStr, ok] = gateStates[i];
      const el = this.gateRefs[i].val;
      el.className = ok ? 'gate-ok' : 'gate-fail';
      el.textContent = `${valStr} ${ok ? 'PASS' : 'OPEN'}`;
    }

    // Segment & Arc inspector (cached DOM nodes)
    const seg = engine.segments[selectedSegmentIndex];
    const pkt = engine.packets.find((p) => p.id === selectedPacketId);
    const pktText = pkt
      ? `Packet #${pkt.id} (${pkt.stage}, ${(pkt.progress * 100).toFixed(0)}% -> Seg ${pkt.targetSegment})`
      : `${engine.packets.length} packets in flight`;

    this.inspectorSegLabel.textContent = `Segment #${seg.index} (${((seg.angleStart * 180) / Math.PI).toFixed(0)}°–${((seg.angleEnd * 180) / Math.PI).toFixed(0)}°)`;
    this.inspectorRibVal.textContent = seg.hasStabilizationRibs ? 'RIBBED' : 'UNRIBBED';
    this.inspectorInvVal.textContent = `${(seg.materialInventory * 100).toFixed(0)}% / ${(seg.coverage * 100).toFixed(0)}%`;
    this.inspectorSeamsVal.textContent = `${seg.seamLeftClosed ? 'WELDED' : 'OPEN'} / ${seg.seamRightClosed ? 'WELDED' : 'OPEN'}`;
    this.inspectorCoolVal.textContent = `${(seg.surfaceCooling * 100).toFixed(0)}% / ${(seg.coreCooling * 100).toFixed(0)}%`;
    this.inspectorArcsVal.textContent = String(status.incompleteArcCount);
    this.inspectorTransitVal.textContent = pktText;
  }
}
