import { DRAXIS_REGISTRY } from '../draxis/draxisRegistry';
import type { StarSystemStore } from './starSystemStore';
import { STAR_SYSTEM_TEMPLATES, type StarSystemTemplateId } from './starSystemTemplates';
import { UndoRedoStack } from './commandStack';
import type { WorldbuilderScene } from './worldbuilderScene';
import type {
  CelestialBodyConfig,
  PlanetTemplateType,
  SceneEntityConfig,
  StarSpectralClass,
  StarSystemDefinition,
  WorldbuilderCoordFrame,
} from './types';
import type { ExplorationCameraMode } from './cameraDirector';

export interface EditorCallbacks {
  onSelectSystem: (systemId: string) => void;
  onSystemMutated: (sys: StarSystemDefinition) => void;
  onReloadCurrentSystem: () => void;
  onToggleFallenstarHud: () => void;
  onCloseAllUi: () => void;
}

/**
 * Hidden-by-default Worldbuilder Edit Mode & Command Palette.
 * Completely absent (display:none, pointer-events:none) during normal exploration.
 */
export class WorldbuilderEditorOverlay {
  private container: HTMLElement;
  private paletteEl: HTMLElement;
  private editPanelEl: HTMLElement;
  private isEditOpen = false;
  private isPaletteOpen = false;
  private selectedId: string | null = null;
  private activeSystem: StarSystemDefinition;
  public readonly undoStack = new UndoRedoStack();

  constructor(
    hostEl: HTMLElement,
    private readonly store: StarSystemStore,
    private readonly getWbScene: () => WorldbuilderScene | null,
    initialSystem: StarSystemDefinition,
    private readonly callbacks: EditorCallbacks,
  ) {
    this.activeSystem = initialSystem;

    this.container = document.createElement('div');
    this.container.id = 'wb-overlay-root';
    this.container.style.cssText =
      'position:fixed;inset:0;pointer-events:none;z-index:40;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#e2e8f0;';

    this.paletteEl = document.createElement('div');
    this.paletteEl.style.cssText =
      'display:none;position:fixed;top:14%;left:50%;transform:translateX(-50%);width:min(520px,92vw);background:rgba(10,14,22,0.96);border:1px solid #38bdf8;border-radius:8px;padding:12px;pointer-events:auto;box-shadow:0 20px 50px rgba(0,0,0,0.7);';

    this.editPanelEl = document.createElement('div');
    this.editPanelEl.style.cssText =
      'display:none;position:fixed;top:12px;right:12px;bottom:12px;width:350px;background:rgba(10,14,22,0.94);border:1px solid #1e293b;border-radius:8px;padding:12px;pointer-events:auto;overflow-y:auto;flex-direction:column;gap:10px;font-size:12px;';

    this.container.append(this.paletteEl, this.editPanelEl);
    hostEl.appendChild(this.container);
    this.bindGlobalKeys();
  }

  private bindGlobalKeys(): void {
    window.addEventListener('keydown', (e) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        if (e.key === 'Escape') this.dismissAll();
        return;
      }
      if (e.key.toLowerCase() === 'e' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        this.setEditOpen(!this.isEditOpen);
      } else if ((e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey || !e.shiftKey))) {
        e.preventDefault();
        this.setPaletteOpen(!this.isPaletteOpen);
      } else if (e.key === 'Escape') {
        this.dismissAll();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && this.isEditOpen) {
        e.preventDefault();
        if (e.shiftKey) this.undoStack.redo();
        else this.undoStack.undo();
        this.renderEditPanel();
      }
    });
  }

  public setActiveSystem(sys: StarSystemDefinition): void {
    this.activeSystem = sys;
    this.selectedId = sys.bodies[0]?.id || sys.entities[0]?.id || sys.stars[0]?.id || null;
    if (this.isEditOpen) this.renderEditPanel();
    if (this.isPaletteOpen) this.renderPalette();
  }

  public setEditOpen(open: boolean): void {
    this.isEditOpen = open;
    this.editPanelEl.style.display = open ? 'flex' : 'none';
    const wb = this.getWbScene();
    wb?.setEditMode(open);
    if (open) {
      this.isPaletteOpen = false;
      this.paletteEl.style.display = 'none';
      this.renderEditPanel();
      if (this.selectedId) wb?.selectObject(this.selectedId);
    }
  }

  public setPaletteOpen(open: boolean): void {
    this.isPaletteOpen = open;
    this.paletteEl.style.display = open ? 'block' : 'none';
    if (open) this.renderPalette();
  }

  public dismissAll(): void {
    this.setEditOpen(false);
    this.setPaletteOpen(false);
    this.callbacks.onCloseAllUi();
  }

  public getIsEditOpen(): boolean {
    return this.isEditOpen;
  }

  private renderPalette(): void {
    const systems = this.store.list();
    this.paletteEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <strong style="letter-spacing:0.08em;color:#7dd3fc;">STARSILK COMMAND PALETTE</strong>
        <button id="wb-pal-close" type="button" style="background:#111827;color:#cbd5e1;border:1px solid #334155;border-radius:4px;padding:2px 8px;cursor:pointer;">Esc</button>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
        <button id="wb-cmd-edit" type="button" class="wb-btn">Toggle Edit Mode (E)</button>
        <button id="wb-cmd-hud" type="button" class="wb-btn">Toggle Fallenstar HUD (H)</button>
        <a href="./draxis.html" class="wb-btn" style="text-decoration:none;">Open DRAXIS Archive (65)</a>
        <button id="wb-cmd-png" type="button" class="wb-btn">Capture Clean PNG</button>
      </div>
      <div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">Switch Star System:</div>
      <div style="display:flex;flex-direction:column;gap:4px;max-height:180px;overflow-y:auto;">
        ${systems.map((s) => `
          <button class="wb-sys-jump" data-id="${s.id}" type="button" style="text-align:left;background:${s.id === this.activeSystem.id ? '#0c2740' : '#0f172a'};color:#e2e8f0;border:1px solid #1e293b;border-radius:4px;padding:6px 8px;cursor:pointer;">
            ${s.name} <span style="float:right;font-size:10px;color:${s.isCanon ? '#34d399' : '#fbbf24'}">${s.isCanon ? 'CANON' : 'EXP'}</span>
          </button>
        `).join('')}
      </div>
    `;
    this.paletteEl.querySelectorAll('.wb-btn').forEach((b) => {
      (b as HTMLElement).style.cssText += 'background:#111827;color:#e2e8f0;border:1px solid #263244;border-radius:4px;padding:5px 9px;font-size:12px;cursor:pointer;';
    });
    this.paletteEl.querySelector('#wb-pal-close')?.addEventListener('click', () => this.setPaletteOpen(false));
    this.paletteEl.querySelector('#wb-cmd-edit')?.addEventListener('click', () => this.setEditOpen(true));
    this.paletteEl.querySelector('#wb-cmd-hud')?.addEventListener('click', () => {
      this.setPaletteOpen(false);
      this.callbacks.onToggleFallenstarHud();
    });
    this.paletteEl.querySelector('#wb-cmd-png')?.addEventListener('click', () => {
      this.setPaletteOpen(false);
      this.getWbScene()?.capturePng();
    });
    this.paletteEl.querySelectorAll('.wb-sys-jump').forEach((b) => {
      b.addEventListener('click', () => {
        this.setPaletteOpen(false);
        this.callbacks.onSelectSystem((b as HTMLElement).dataset.id!);
      });
    });
  }

  private renderEditPanel(): void {
    const sys = this.activeSystem;
    const isCanon = sys.isCanon;
    const systems = this.store.list();
    const selBody = sys.bodies.find((b) => b.id === this.selectedId);
    const selEnt = sys.entities.find((e) => e.id === this.selectedId);
    const selStar = sys.stars.find((s) => s.id === this.selectedId);

    this.editPanelEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <strong style="color:#7dd3fc;letter-spacing:0.06em;">WORLDBUILDER EDITOR</strong>
        <div style="display:flex;gap:4px;">
          <button id="wb-undo" class="wb-b" ${this.undoStack.canUndo() ? '' : 'disabled'}>Undo</button>
          <button id="wb-redo" class="wb-b" ${this.undoStack.canRedo() ? '' : 'disabled'}>Redo</button>
          <button id="wb-close-edit" class="wb-b">Close (Esc)</button>
        </div>
      </div>

      <div class="wb-sec">
        <div class="wb-h">Star System</div>
        <select id="wb-sys-select" class="wb-in">
          ${systems.map((s) => `<option value="${s.id}" ${s.id === sys.id ? 'selected' : ''}>${s.name} ${s.isCanon ? '[CANON]' : '[EXP]'}</option>`).join('')}
        </select>
        <div style="display:flex;gap:4px;flex-wrap:wrap;">
          <select id="wb-tpl-select" class="wb-in" style="flex:1;">
            ${STAR_SYSTEM_TEMPLATES.filter((t) => !t.isCanon).map((t) => `<option value="${t.id}">${t.label}</option>`).join('')}
          </select>
          <button id="wb-new-sys" class="wb-b">+ New</button>
        </div>
        <div style="display:flex;gap:4px;flex-wrap:wrap;">
          <button id="wb-dup-sys" class="wb-b">Duplicate</button>
          <button id="wb-save-sys" class="wb-b" ${isCanon ? 'disabled' : ''}>Save</button>
          <button id="wb-exp-sys" class="wb-b">Export JSON</button>
          <label class="wb-b" style="cursor:pointer;">Import<input id="wb-imp-sys" type="file" accept=".json" style="display:none;"/></label>
        </div>
        ${isCanon ? `<div style="color:#fbbf24;font-size:11px;">Canon Fallenstar Prime is protected. Click <strong>New</strong> or <strong>Duplicate</strong> to author freely.</div>` : ''}
      </div>

      ${!isCanon ? `
      <div class="wb-sec">
        <div class="wb-h">Add Astronomical / Starsilk Objects</div>
        <div style="display:flex;gap:4px;flex-wrap:wrap;">
          <button id="wb-add-planet" class="wb-b">+ Planet</button>
          <button id="wb-add-moon" class="wb-b">+ Moon</button>
          <button id="wb-add-drk" class="wb-b">+ Drakken</button>
          <button id="wb-add-ship" class="wb-b">+ Ship</button>
          <button id="wb-add-plat" class="wb-b">+ Platform</button>
          <label class="wb-b" style="cursor:pointer;">+ Ext GLB<input id="wb-imp-glb" type="file" accept=".glb" style="display:none;"/></label>
        </div>
        <select id="wb-drk-pick" class="wb-in">
          ${DRAXIS_REGISTRY.map((d) => `<option value="${d.id}">${d.code} ${d.name} (${d.family})</option>`).join('')}
        </select>
      </div>

      <div class="wb-sec">
        <div class="wb-h">Scene Hierarchy (${sys.stars.length}S / ${sys.bodies.length}B / ${sys.entities.length}E)</div>
        <div style="max-height:130px;overflow-y:auto;display:flex;flex-direction:column;gap:3px;">
          ${[
            ...sys.stars.map((s) => ({ id: s.id, label: `★ ${s.name}` })),
            ...sys.bodies.map((b) => ({ id: b.id, label: `${b.kind === 'moon' ? '☾' : '●'} ${b.name} (${b.planetType})` })),
            ...sys.entities.map((e) => ({ id: e.id, label: `◆ ${e.name} [${e.coordFrame}]` })),
          ].map((o) => `
            <button class="wb-sel-btn" data-id="${o.id}" type="button" style="text-align:left;background:${o.id === this.selectedId ? '#0c2740' : '#0b1120'};color:#e2e8f0;border:1px solid #1e293b;border-radius:4px;padding:4px 7px;cursor:pointer;font-size:11px;">
              ${o.label}
            </button>
          `).join('')}
        </div>
      </div>

      ${selStar ? `
      <div class="wb-sec">
        <div class="wb-h">Star Inspector: ${selStar.name}</div>
        <label>Spectral Class <select id="wb-star-cls" class="wb-in">
          ${(['Unfallen', 'O', 'B', 'A', 'F', 'G', 'K', 'M'] as StarSpectralClass[]).map((c) => `<option value="${c}" ${c === selStar.spectralClass ? 'selected' : ''}>${c}</option>`).join('')}
        </select></label>
        <label>Radius <input id="wb-star-rad" class="wb-in" type="number" step="0.5" value="${selStar.radius}" /></label>
      </div>` : ''}

      ${selBody ? `
      <div class="wb-sec">
        <div class="wb-h">Body Inspector: ${selBody.name}</div>
        <label>Type <select id="wb-body-type" class="wb-in">
          ${(['terrestrial', 'gas_giant', 'rocky', 'cryo_ice', 'volcanic', 'oceanic', 'inhabited'] as PlanetTemplateType[]).map((t) => `<option value="${t}" ${t === selBody.planetType ? 'selected' : ''}>${t}</option>`).join('')}
        </select></label>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;">
          <label>Radius <input id="wb-body-rad" class="wb-in" type="number" step="0.5" value="${selBody.radius}" /></label>
          <label>Scar (0-1) <input id="wb-body-scar" class="wb-in" type="number" step="0.1" min="0" max="1" value="${selBody.scarLevel}" /></label>
        </div>
        <button id="wb-del-obj" class="wb-b" style="border-color:#7f1d1d;color:#fecdd3;">Delete Body</button>
      </div>` : ''}

      ${selEnt ? `
      <div class="wb-sec">
        <div class="wb-h">Entity Inspector: ${selEnt.name}</div>
        <div style="display:flex;gap:4px;">
          <button class="wb-gizmo wb-b" data-g="translate">Move</button>
          <button class="wb-gizmo wb-b" data-g="rotate">Rotate</button>
          <button class="wb-gizmo wb-b" data-g="scale">Scale</button>
        </div>
        <label>Coord Frame <select id="wb-ent-frame" class="wb-in">
          ${(['world', 'parent-local', 'orbital', 'surface-latlon'] as WorldbuilderCoordFrame[]).map((f) => `<option value="${f}" ${f === selEnt.coordFrame ? 'selected' : ''}>${f}</option>`).join('')}
        </select></label>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;">
          <label>${selEnt.coordFrame === 'surface-latlon' ? 'Lat' : 'X'} <input id="wb-px" class="wb-in" type="number" step="0.5" value="${selEnt.position[0]}" /></label>
          <label>${selEnt.coordFrame === 'surface-latlon' ? 'Lon' : 'Y'} <input id="wb-py" class="wb-in" type="number" step="0.5" value="${selEnt.position[1]}" /></label>
          <label>${selEnt.coordFrame === 'surface-latlon' ? 'Alt' : 'Z'} <input id="wb-pz" class="wb-in" type="number" step="0.5" value="${selEnt.position[2]}" /></label>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;">
          <label>Scale <input id="wb-escale" class="wb-in" type="number" step="0.1" min="0.05" value="${selEnt.scale}" /></label>
          <label>Effect Int. <input id="wb-efx" class="wb-in" type="number" step="0.1" min="0" max="3" value="${selEnt.effectIntensity}" /></label>
        </div>
        <div style="display:flex;gap:4px;">
          <button id="wb-dup-obj" class="wb-b">Duplicate</button>
          <button id="wb-del-obj" class="wb-b" style="border-color:#7f1d1d;color:#fecdd3;">Delete</button>
        </div>
      </div>` : ''}

      <div class="wb-sec">
        <div class="wb-h">Camera Director &amp; Sequences</div>
        <select id="wb-cam-mode" class="wb-in">
          ${(['free_flight', 'system_overview', 'orbit_body', 'follow_target', 'chase', 'surface_view', 'cinematic_path'] as ExplorationCameraMode[]).map((m) => `<option value="${m}">${m}</option>`).join('')}
        </select>
        <div style="display:flex;gap:4px;flex-wrap:wrap;">
          <button id="wb-bm-save" class="wb-b">+ Bookmark</button>
          <button id="wb-seq-addkf" class="wb-b">+ Keyframe</button>
          <button id="wb-seq-play" class="wb-b">Play Sequence</button>
          <button id="wb-seq-stop" class="wb-b">Abort</button>
        </div>
      </div>
      ` : ''}
    `;

    this.editPanelEl.querySelectorAll('.wb-sec').forEach((s) => {
      (s as HTMLElement).style.cssText = 'border:1px solid #1e293b;border-radius:6px;padding:8px;background:#070b12;display:flex;flex-direction:column;gap:6px;';
    });
    this.editPanelEl.querySelectorAll('.wb-h').forEach((h) => {
      (h as HTMLElement).style.cssText = 'font-size:11px;font-weight:700;text-transform:uppercase;color:#7dd3fc;letter-spacing:0.06em;';
    });
    this.editPanelEl.querySelectorAll('.wb-in').forEach((i) => {
      (i as HTMLElement).style.cssText += 'width:100%;background:#0b101b;color:#e2e8f0;border:1px solid #263244;border-radius:4px;padding:4px 6px;font-size:11px;';
    });
    this.editPanelEl.querySelectorAll('.wb-b').forEach((b) => {
      (b as HTMLElement).style.cssText += 'background:#111827;color:#e2e8f0;border:1px solid #263244;border-radius:4px;padding:4px 8px;font-size:11px;cursor:pointer;';
    });

    this.bindEditEvents();
  }

  private bindEditEvents(): void {
    const el = this.editPanelEl;
    const wb = this.getWbScene();

    el.querySelector('#wb-close-edit')?.addEventListener('click', () => this.setEditOpen(false));
    el.querySelector('#wb-undo')?.addEventListener('click', () => { this.undoStack.undo(); this.renderEditPanel(); });
    el.querySelector('#wb-redo')?.addEventListener('click', () => { this.undoStack.redo(); this.renderEditPanel(); });

    el.querySelector('#wb-sys-select')?.addEventListener('change', (e) => {
      this.callbacks.onSelectSystem((e.target as HTMLSelectElement).value);
    });
    el.querySelector('#wb-new-sys')?.addEventListener('click', () => {
      const tpl = (el.querySelector('#wb-tpl-select') as HTMLSelectElement).value as StarSystemTemplateId;
      const created = this.store.createFromTemplate(tpl);
      this.callbacks.onSelectSystem(created.id);
    });
    el.querySelector('#wb-dup-sys')?.addEventListener('click', () => {
      const copy = this.store.duplicate(this.activeSystem.id);
      if (copy) this.callbacks.onSelectSystem(copy.id);
    });
    el.querySelector('#wb-save-sys')?.addEventListener('click', () => {
      this.store.save(this.activeSystem);
    });
    el.querySelector('#wb-exp-sys')?.addEventListener('click', () => {
      const pkg = this.store.exportPackage(this.activeSystem.id);
      if (!pkg) return;
      const blob = new Blob([JSON.stringify(pkg, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${this.activeSystem.id}.starsilk.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
    el.querySelector('#wb-imp-sys')?.addEventListener('change', async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      try {
        const res = this.store.importPackage(JSON.parse(await file.text()));
        if (res.ok && res.system) this.callbacks.onSelectSystem(res.system.id);
      } catch (err) {
        console.error('Import failed', err);
      }
    });

    if (this.activeSystem.isCanon) return;

    el.querySelectorAll('.wb-sel-btn').forEach((b) => {
      b.addEventListener('click', () => {
        this.selectedId = (b as HTMLElement).dataset.id!;
        wb?.selectObject(this.selectedId);
        this.renderEditPanel();
      });
    });

    el.querySelector('#wb-add-planet')?.addEventListener('click', () => {
      const idx = this.activeSystem.bodies.length + 1;
      const body: CelestialBodyConfig = {
        id: `planet_${Date.now()}`,
        name: `World-${idx}`,
        kind: 'planet',
        planetType: 'terrestrial',
        seed: 1000 + idx * 77,
        radius: 5.5,
        axialTiltDeg: 10,
        rotationSpeed: 0.14,
        atmosphereDensity: 0.8,
        atmosphereColor: '#38bdf8',
        cloudCoverage: 0.45,
        oceanCoverage: 0.5,
        iceCoverage: 0.15,
        primaryColor: '#3b6e52',
        secondaryColor: '#7c6548',
        inhabitedLights: false,
        scarLevel: 0,
        orbit: { parentId: this.activeSystem.stars[0]?.id || 'star_primary', semiMajorAxis: 34 + idx * 22, eccentricity: 0.02, inclinationDeg: 2, orbitalSpeed: 0.04, phaseRad: idx * 0.9 },
      };
      this.undoStack.pushAndExecute({
        label: `Add ${body.name}`,
        execute: () => { this.activeSystem.bodies.push(body); this.callbacks.onReloadCurrentSystem(); },
        undo: () => { this.activeSystem.bodies = this.activeSystem.bodies.filter((b) => b.id !== body.id); this.callbacks.onReloadCurrentSystem(); },
      });
      this.selectedId = body.id;
      this.renderEditPanel();
    });

    el.querySelector('#wb-add-moon')?.addEventListener('click', () => {
      const host = this.activeSystem.bodies.find((b) => b.kind === 'planet');
      if (!host) return;
      const moon: CelestialBodyConfig = {
        id: `moon_${Date.now()}`,
        name: `Moon-${this.activeSystem.bodies.length + 1}`,
        kind: 'moon',
        planetType: 'cryo_ice',
        seed: 3030,
        radius: 1.5,
        axialTiltDeg: 4,
        rotationSpeed: 0.2,
        atmosphereDensity: 0.1,
        atmosphereColor: '#7dd3fc',
        cloudCoverage: 0,
        oceanCoverage: 0,
        iceCoverage: 0.85,
        primaryColor: '#7ca3ba',
        secondaryColor: '#e2e8f0',
        inhabitedLights: false,
        scarLevel: 0,
        orbit: { parentId: host.id, semiMajorAxis: host.radius + 7, eccentricity: 0.01, inclinationDeg: 5, orbitalSpeed: 0.25, phaseRad: 0.4 },
      };
      this.undoStack.pushAndExecute({
        label: `Add ${moon.name}`,
        execute: () => { this.activeSystem.bodies.push(moon); this.callbacks.onReloadCurrentSystem(); },
        undo: () => { this.activeSystem.bodies = this.activeSystem.bodies.filter((b) => b.id !== moon.id); this.callbacks.onReloadCurrentSystem(); },
      });
      this.selectedId = moon.id;
      this.renderEditPanel();
    });

    const addEntity = (kind: SceneEntityConfig['kind'], assetId: string, name: string) => {
      const host = this.activeSystem.bodies[0];
      const ent: SceneEntityConfig = {
        id: `${kind}_${Date.now()}`,
        name,
        kind,
        assetId,
        coordFrame: host ? 'orbital' : 'world',
        parentId: host?.id,
        position: host ? [host.radius + 4, 1, 0] : [20, 0, 0],
        rotationDeg: [0, 0, 0],
        scale: 1.0,
        orbitalRadius: host ? host.radius + 4 : undefined,
        orbitalSpeed: 0.22,
        orbitalPhase: Math.random() * Math.PI * 2,
        animationState: 'action',
        effectEnabled: true,
        effectIntensity: 1.0,
        effectReach: 1.0,
        visible: true,
        locked: false,
      };
      this.undoStack.pushAndExecute({
        label: `Add ${name}`,
        execute: () => { this.activeSystem.entities.push(ent); this.callbacks.onReloadCurrentSystem(); },
        undo: () => { this.activeSystem.entities = this.activeSystem.entities.filter((x) => x.id !== ent.id); this.callbacks.onReloadCurrentSystem(); },
      });
      this.selectedId = ent.id;
      this.renderEditPanel();
    };

    el.querySelector('#wb-add-drk')?.addEventListener('click', () => {
      const id = (el.querySelector('#wb-drk-pick') as HTMLSelectElement).value;
      const d = DRAXIS_REGISTRY.find((x) => x.id === id);
      addEntity('drakken', id, d ? `${d.code} ${d.name}` : id);
    });
    el.querySelector('#wb-add-ship')?.addEventListener('click', () => addEntity('spacecraft', 'adm_bastion_cruiser', 'Admin Bastion Cruiser'));
    el.querySelector('#wb-add-plat')?.addEventListener('click', () => addEntity('platform', 'orb_defense_bastion', 'Orbital Defense Bastion'));

    el.querySelector('#wb-imp-glb')?.addEventListener('change', (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file || !wb) return;
      const key = `ext_${Date.now()}_${file.name}`;
      wb.registerExternalGlb(key, URL.createObjectURL(file));
      const host = this.activeSystem.bodies[0];
      const ent: SceneEntityConfig = {
        id: `ext_${Date.now()}`,
        name: file.name,
        kind: 'drakken',
        assetId: 'external_glb',
        externalGlbName: key,
        coordFrame: 'world',
        position: host ? [24, 0, 0] : [0, 0, 0],
        rotationDeg: [0, 0, 0],
        scale: 1.0,
        effectEnabled: false,
        effectIntensity: 1,
        effectReach: 1,
        visible: true,
        locked: false,
      };
      this.activeSystem.entities.push(ent);
      this.callbacks.onReloadCurrentSystem();
      this.selectedId = ent.id;
      this.renderEditPanel();
    });

    el.querySelector('#wb-star-cls')?.addEventListener('change', (e) => {
      const star = this.activeSystem.stars.find((s) => s.id === this.selectedId);
      if (!star) return;
      star.spectralClass = (e.target as HTMLSelectElement).value as StarSpectralClass;
      const colors: Record<StarSpectralClass, string> = {
        Unfallen: '#ffd28e', O: '#9bbcff', B: '#b5ceff', A: '#e4eeff', F: '#fff8e8', G: '#ffe4a8', K: '#ffb067', M: '#ff6f47',
      };
      star.colorHex = colors[star.spectralClass];
      this.callbacks.onReloadCurrentSystem();
    });
    el.querySelector('#wb-star-rad')?.addEventListener('change', (e) => {
      const star = this.activeSystem.stars.find((s) => s.id === this.selectedId);
      if (!star) return;
      star.radius = Math.max(2, Number((e.target as HTMLInputElement).value) || 10);
      this.callbacks.onReloadCurrentSystem();
    });

    el.querySelector('#wb-body-type')?.addEventListener('change', (e) => {
      const body = this.activeSystem.bodies.find((b) => b.id === this.selectedId);
      if (!body) return;
      body.planetType = (e.target as HTMLSelectElement).value as PlanetTemplateType;
      this.callbacks.onSystemMutated(this.activeSystem);
    });
    el.querySelector('#wb-body-scar')?.addEventListener('change', (e) => {
      const body = this.activeSystem.bodies.find((b) => b.id === this.selectedId);
      if (!body) return;
      body.scarLevel = Math.max(0, Math.min(1, Number((e.target as HTMLInputElement).value) || 0));
      this.callbacks.onSystemMutated(this.activeSystem);
    });

    el.querySelectorAll('.wb-gizmo').forEach((b) => {
      b.addEventListener('click', () => wb?.setGizmoMode((b as HTMLElement).dataset.g as 'translate' | 'rotate' | 'scale'));
    });

    const updateEntityFromInputs = () => {
      const ent = this.activeSystem.entities.find((x) => x.id === this.selectedId);
      if (!ent) return;
      const prev = JSON.parse(JSON.stringify(ent)) as SceneEntityConfig;
      const frame = (el.querySelector('#wb-ent-frame') as HTMLSelectElement).value as WorldbuilderCoordFrame;
      const px = Number((el.querySelector('#wb-px') as HTMLInputElement).value) || 0;
      const py = Number((el.querySelector('#wb-py') as HTMLInputElement).value) || 0;
      const pz = Number((el.querySelector('#wb-pz') as HTMLInputElement).value) || 0;
      const sc = Math.max(0.05, Number((el.querySelector('#wb-escale') as HTMLInputElement).value) || 1);
      const fx = Math.max(0, Number((el.querySelector('#wb-efx') as HTMLInputElement).value) || 1);

      this.undoStack.pushAndExecute({
        label: `Edit ${ent.name}`,
        execute: () => {
          ent.coordFrame = frame;
          ent.position = [px, py, pz];
          ent.scale = sc;
          ent.effectIntensity = fx;
          this.callbacks.onSystemMutated(this.activeSystem);
        },
        undo: () => {
          Object.assign(ent, prev);
          this.callbacks.onSystemMutated(this.activeSystem);
        },
      });
    };

    ['#wb-ent-frame', '#wb-px', '#wb-py', '#wb-pz', '#wb-escale', '#wb-efx'].forEach((sel) => {
      el.querySelector(sel)?.addEventListener('change', updateEntityFromInputs);
    });

    el.querySelector('#wb-dup-obj')?.addEventListener('click', () => {
      const ent = this.activeSystem.entities.find((x) => x.id === this.selectedId);
      if (!ent) return;
      const copy: SceneEntityConfig = JSON.parse(JSON.stringify(ent));
      copy.id = `${ent.kind}_${Date.now()}`;
      copy.name = `${ent.name} Copy`;
      copy.position = [copy.position[0] + 3, copy.position[1], copy.position[2] + 3];
      this.activeSystem.entities.push(copy);
      this.callbacks.onReloadCurrentSystem();
      this.selectedId = copy.id;
      this.renderEditPanel();
    });

    el.querySelector('#wb-del-obj')?.addEventListener('click', () => {
      const id = this.selectedId;
      if (!id) return;
      this.activeSystem.bodies = this.activeSystem.bodies.filter((b) => b.id !== id);
      this.activeSystem.entities = this.activeSystem.entities.filter((e) => e.id !== id);
      this.selectedId = null;
      this.callbacks.onReloadCurrentSystem();
      this.renderEditPanel();
    });

    el.querySelector('#wb-cam-mode')?.addEventListener('change', (e) => {
      if (!wb) return;
      wb.cameraDirector.state.mode = (e.target as HTMLSelectElement).value as ExplorationCameraMode;
    });

    el.querySelector('#wb-bm-save')?.addEventListener('click', () => {
      if (!wb) return;
      this.activeSystem.bookmarks.push({
        id: `bm_${Date.now()}`,
        name: `Bookmark ${this.activeSystem.bookmarks.length + 1}`,
        position: [wb.camera.position.x, wb.camera.position.y, wb.camera.position.z],
        target: [wb.controls.target.x, wb.controls.target.y, wb.controls.target.z],
        fov: wb.camera.fov,
        simTime: 0,
      });
      this.store.save(this.activeSystem);
    });

    el.querySelector('#wb-seq-addkf')?.addEventListener('click', () => {
      if (!wb) return;
      if (!this.activeSystem.sequences[0]) {
        this.activeSystem.sequences.push({ id: 'seq_custom', name: 'Custom Sequence', loop: false, keyframes: [] });
      }
      this.activeSystem.sequences[0].keyframes.push({
        id: `kf_${Date.now()}`,
        durationSec: 3.0,
        holdSec: 0.5,
        position: [wb.camera.position.x, wb.camera.position.y, wb.camera.position.z],
        target: [wb.controls.target.x, wb.controls.target.y, wb.controls.target.z],
        fov: wb.camera.fov,
      });
      this.store.save(this.activeSystem);
    });

    el.querySelector('#wb-seq-play')?.addEventListener('click', () => {
      const seq = this.activeSystem.sequences[0];
      if (seq && wb) wb.cameraDirector.playSequence(seq);
    });

    el.querySelector('#wb-seq-stop')?.addEventListener('click', () => {
      wb?.cameraDirector.abortSequence();
    });
  }
}
