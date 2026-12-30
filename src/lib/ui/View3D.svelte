<script lang="ts">
  import { onMount } from 'svelte';
  import type { Pt, Ref } from '../model/types';
  import { app } from '../state/app.svelte';
  import { editor, type ViewAdapter } from '../state/editor.svelte';
  import { t } from '../state/i18n.svelte';
  import { HouseScene, type SceneOptions } from '../three/scene';
  import Curtain from './Curtain.svelte';
  import Pins from './Pins.svelte';
  import SelectionBar from './SelectionBar.svelte';

  let host: HTMLDivElement;
  let scene: HouseScene | null = $state(null);
  let failed = $state(false);
  const mode = $derived(app.mode3d);
  const cut = $derived(app.wallCut);
  let tags = $state<{ id: string; text: string; x: number; y: number }[]>([]);
  let frame = 0;
  let latest: (() => void) | null = null;
  const fullHeight = $derived(mode === 'exterior' || mode === 'walk');

  function levelOf(r: Ref): string | undefined {
    const p = app.project;
    if (r.kind === 'plot' || r.kind === 'zone') return p.levels[0]?.id;
    if (r.kind === 'wall') return p.walls.find((e) => e.id === r.id)?.level;
    if (r.kind === 'room') return p.rooms.find((e) => e.id === r.id)?.level;
    if (r.kind === 'item') return p.items.find((e) => e.id === r.id)?.level;
    if (r.kind === 'stair') return p.stairs.find((e) => e.id === r.id)?.level;
    if (r.kind === 'opening') {
      const o = p.openings.find((e) => e.id === r.id);
      return p.walls.find((e) => e.id === o?.wall)?.level;
    }
    return undefined;
  }

  const adapter: ViewAdapter = {
    get host() {
      return host;
    },
    toWorld: (x, y) => scene?.groundAt(x, y, app.project) ?? null,
    toScreen(p: Pt, height = 0) {
      if (!scene) return null;
      const q = scene.project(scene.worldPoint(app.project, p, height));
      return q.visible ? q : null;
    },
    pxPerMeter(at) {
      if (!scene) return 40;
      const a = scene.project(scene.worldPoint(app.project, at));
      const b = scene.project(scene.worldPoint(app.project, { x: at.x + 1, y: at.y }));
      return Math.max(4, Math.hypot(a.x - b.x, a.y - b.y));
    },
    face: (x, y) => scene?.facePoint(x, y) ?? null,
    pick(x, y) {
      const r = scene?.pickAt(x, y) ?? null;
      return r && levelOf(r) === app.level ? r : null;
    },
  };

  function refreshTags() {
    editor.redraw();
    if (!scene) return;
    const out: typeof tags = [];
    if (mode === 'model' || mode === 'exploded') {
      for (const l of scene.labels) {
        if (l.kind !== 'room') continue;
        const q = scene.project(l.pos);
        if (q.visible) out.push({ id: l.id, text: l.text, x: q.x, y: q.y });
      }
    }
    tags = out;
  }

  onMount(() => {
    try {
      scene = new HouseScene(host);
      scene.setInsets(app.insets('3d'));
      scene.onFrame = refreshTags;
      app.shot = () => scene?.screenshot() ?? null;
      const s = scene;
      app.camera = {
        pose: () => s.pose(),
        offset: () => s.offset,
        picture(width, phase, height) {
          if (!phase || phase === app.phase) return s.picture(width, height);
          const pose = s.pose();
          s.update(app.project, { ...options, phase });
          s.place(pose);
          const out = s.picture(width, height);
          s.update(app.project, options);
          s.place(pose);
          return out;
        },
      };
    } catch {
      failed = true;
    }
    const off = editor.register(adapter);
    return () => {
      cancelAnimationFrame(frame);
      off();
      app.shot = null;
      app.camera = null;
      app.compare = false;
      scene?.dispose();
    };
  });

  const options = $derived<SceneOptions>({ phase: app.phase, level: app.level, mode, cut: fullHeight ? 1 : cut, hour: app.hour, season: app.season, furniture: app.showFurniture, electrical: app.showElectrical, tint: false, night: app.night });
  $effect(() => {
    const p = app.project;
    const o = options;
    void app.poseTick;
    if (!scene) return;
    const s = scene;
    // Une reconstruction par image au plus, toujours avec le dernier état.
    latest = () => {
      s.update(p, o);
      if (app.nextPose) s.place(app.nextPose);
      app.nextPose = null;
    };
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      latest?.();
    });
  });

  $effect(() => scene?.setInsets(app.insets('3d')));
  let lastFit = app.fitTick;
  $effect(() => {
    if (app.fitTick === lastFit) return;
    lastFit = app.fitTick;
    // Après la reconstruction prévue à la prochaine image, pour cadrer la maquette à jour.
    requestAnimationFrame(() => requestAnimationFrame(() => scene?.fit(app.project)));
  });

  $effect(() => {
    const p = app.project;
    const shapes = mode === 'walk' ? [] : editor.overlay();
    const m = editor.measure;
    const all = m ? [...shapes, { pts: [m.a, m.b], closed: false, tone: 'selected' as const, height: 0 }] : shapes;
    const handles = mode === 'walk' ? [] : editor.handles(55).map((h) => h.p);
    if (editor.dot) handles.push(editor.dot.point);
    void app.level;
    void cut;
    scene?.setOverlay(p, all, handles);
  });

  function onDown(e: PointerEvent) {
    if (mode === 'walk' || (e.target as HTMLElement).closest('[data-ui]')) return;
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (editor.down(adapter, e)) {
      e.stopPropagation();
      e.preventDefault();
    }
  }
  const tip = $derived.by(() => {
    void editor.tick;
    return editor.tip ? adapter.toScreen(editor.tip.at) : null;
  });
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="v3" class:drawing={app.tool !== 'select' || editor.placing} class:grab={!!editor.hover} class:night={app.night} bind:this={host} onpointerdowncapture={onDown} oncontextmenu={(e) => e.preventDefault()}>
  {#if failed}
    <p class="fail">{t('La 3D ne peut pas démarrer : WebGL est indisponible sur cet appareil.')}</p>
  {:else}
    {#if app.compare && scene}<Curtain main={scene} {options} />{/if}
    <div class="tags" aria-hidden="true">{#each tags as l (l.id)}<span style={`left:${l.x}px;top:${l.y}px`}>{t(l.text)}</span>{/each}</div>
    {#if tip && editor.tip}<output class="tip" style={`left:${tip.x + 14}px;top:${tip.y + 14}px`}>{editor.tip.text}</output>{/if}
    {#if !fullHeight}<Pins view={adapter} />{/if}
    <SelectionBar view={adapter} />
  {/if}
</div>

<style>
  .v3 { position: absolute; inset: 0; overflow: hidden; background: var(--view3d); cursor: grab; touch-action: none; }
  .v3.night { background: var(--view3d-night); }
  .v3.grab { cursor: pointer; }
  .v3.drawing { cursor: crosshair; }
  .v3 :global(canvas) { position: absolute; inset: 0; display: block; outline: none; cursor: inherit; }
  .tags { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
  .tags span { position: absolute; transform: translate(-50%, -50%); padding: 2px 7px; white-space: nowrap; font-size: 13px; font-weight: 650; background: color-mix(in srgb, var(--panel) 90%, transparent); border-radius: 3px; }
  .tip { position: absolute; padding: 4px 9px; font-size: 14px; font-weight: 650; background: var(--ink); color: var(--panel); pointer-events: none; white-space: nowrap; border-radius: 3px; }
  .fail { padding: 24px; max-width: 42ch; }
</style>
