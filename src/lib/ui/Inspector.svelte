<script lang="ts">
  import { ArrowDown, ArrowUp, BookmarkPlus, Check, Copy, Fence, ImagePlus, Plus, Scan, Trash2, X } from '@lucide/svelte';
  import { CATALOG, CATALOG_GROUPS, CATALOG_RETIRED, catalogEntry, catalogFinishes, chipFor, isOutdoorWall, itemElevation, MATERIALS, OPENING_DEFAULTS, OUTDOOR_SURFACES, ROOM_CHIPS, WALL_DEFAULTS } from '../model/catalog';
  import { isPaint, setCover, textureOf, WALL_COVERS, WALL_PAINTS, wallParts, type WallPart } from '../model/covers';
  import { isFixedLamp, isSwitch, itemRoom, switchLinks, toggleControl } from '../model/electric';
  import { canLight, lumensOf, MAX_LUMENS, toneOf, TONES } from '../model/lamps';
  import { fmtArea, fmtLen, roomWorks } from '../model/estimate';
  import { add, bounds, centroid, dist, mul, polygonArea, polygonPerimeter, round, wallDir, wallLength } from '../model/geometry';
  import { builtPoints, clampOffset, fencePlotPerimeter, insertPlotVertex, moveWallEnd, shiftLevel, wrapPlotAroundHouse } from '../model/ops';
  import { alignRoofWindows, comfortStair, riseFor, ROOF_KINDS, ROOF_WINDOW, roofArea, roofBase, roofPitch, stairSteps } from '../model/roof';
  import type { Dimension, Item, LampTone, Note, Opening, OpeningKind, OutdoorZone, Plot, Project, RoofKind, Room, Stair, Status, Texture, Wall, WallCover, WallKind } from '../model/types';
  import { uid, visibleIn } from '../model/types';
  import { app } from '../state/app.svelte';
  import { editor } from '../state/editor.svelte';
  import { t } from '../state/i18n.svelte';
  import Num from './Num.svelte';

  const STATES: { id: Status; label: string; icon: typeof Check }[] = [
    { id: 'existing', label: 'Existant', icon: Check },
    { id: 'demolish', label: 'À démolir', icon: X },
    { id: 'new', label: 'À créer', icon: Plus },
  ];
  const REDO = [{ id: 'floor', label: 'Sol' }, { id: 'walls', label: 'Murs' }, { id: 'ceiling', label: 'Plafond' }] as const;
  const ref = $derived(app.selection[0]);
  const one = $derived(app.selection.length === 1 ? ref : null);
  const wall = $derived(one?.kind === 'wall' ? app.project.walls.find((e) => e.id === one.id) : undefined);
  const opening = $derived(one?.kind === 'opening' ? app.project.openings.find((e) => e.id === one.id) : undefined);
  const room = $derived(one?.kind === 'room' ? app.project.rooms.find((e) => e.id === one.id) : undefined);
  const plot = $derived(one?.kind === 'plot' ? app.project.plot : undefined);
  const zone = $derived(one?.kind === 'zone' ? app.project.zones.find((e) => e.id === one.id) : undefined);
  const item = $derived(one?.kind === 'item' ? app.project.items.find((e) => e.id === one.id) : undefined);
  const stair = $derived(one?.kind === 'stair' ? app.project.stairs.find((e) => e.id === one.id) : undefined);
  const dim = $derived(one?.kind === 'dim' ? app.project.dims.find((e) => e.id === one.id) : undefined);
  const note = $derived(one?.kind === 'note' ? app.project.notes.find((e) => e.id === one.id) : undefined);
  const currentStatus = $derived((wall ?? opening ?? room ?? zone ?? item ?? stair)?.status);
  const underlay = $derived(app.project.underlays.find((u) => u.level === app.level));
  const level = $derived(app.levelInfo);

  type Lists = { w: Wall; o: Opening; r: Room; i: Item; s: Stair; d: Dimension; n: Note };
  const setW = (f: (e: Wall, p: Project) => void) => app.commit((p) => f(p.walls.find((e) => e.id === wall!.id)!, p));
  const setO = (f: (e: Opening, p: Project) => void) => app.commit((p) => f(p.openings.find((e) => e.id === opening!.id)!, p));
  const setR = (f: (e: Room) => void) => app.commit((p) => f(p.rooms.find((e) => e.id === room!.id)!));
  const setPlotProp = (f: (e: Plot) => void) => app.commit((p) => { if (p.plot) f(p.plot); });
  const setZ = (f: (e: OutdoorZone) => void) => app.commit((p) => f(p.zones.find((e) => e.id === zone!.id)!));
  const setI = (f: (e: Item) => void) => app.commit((p) => f(p.items.find((e) => e.id === item!.id)!));
  const setS = (f: (e: Stair) => void) => app.commit((p) => f(p.stairs.find((e) => e.id === stair!.id)!));
  const setD = (f: (e: Dimension) => void) => app.commit((p) => f(p.dims.find((e) => e.id === dim!.id)!));
  const setN = (f: (e: Note) => void) => app.commit((p) => f(p.notes.find((e) => e.id === note!.id)!));
  const setL = (f: (e: Lists extends never ? never : Project['levels'][number]) => void) => app.commit((p) => f(p.levels.find((e) => e.id === app.level)!));

  const groundBuiltArea = $derived(
    app.project.rooms
      .filter((r) => r.level === app.project.levels[0]?.id && r.status !== 'demolish')
      .reduce((s, r) => s + polygonArea(r.points), 0),
  );
  const plotBounds = $derived(plot && plot.points.length >= 3 ? bounds(plot.points) : null);

  function scalePlot(targetW: number, targetH: number) {
    if (!plotBounds || targetW < 2 || targetH < 2) return;
    const kx = targetW / Math.max(plotBounds.w, 0.1);
    const ky = targetH / Math.max(plotBounds.h, 0.1);
    setPlotProp((pl) => {
      const c = centroid(pl.points);
      pl.points = pl.points.map((pt) => ({ x: round(c.x + (pt.x - c.x) * kx), y: round(c.y + (pt.y - c.y) * ky) }));
    });
  }

  function setWallLength(v: number) {
    if (v < 0.05) return;
    setW((w, p) => moveWallEnd(p, w.id, 'b', add(w.a, mul(wallDir(w), v))));
  }

  function addRoof() {
    const pts = builtPoints(app.project, app.level);
    if (!pts.length) return app.notify(t('Dessinez d’abord des murs à ce niveau.'), 'err');
    const b = bounds(pts);
    app.commit((p) => void p.roofs.push({ id: uid('t'), level: app.level, x: b.minX, y: b.minY, w: b.w, d: b.h, kind: 'gable', ridge: b.w >= b.h ? 'x' : 'y', rise: 1.8, overhang: 0.3, color: '#a8583c' }));
  }
  function fitRoof(id: string) {
    app.commit((p) => {
      const roof = p.roofs.find((x) => x.id === id)!;
      const o = Math.max(roof.overhang, 0.5);
      // Les murs d'une annexe sous son propre toit ne comptent pas.
      const others = p.roofs.filter((x) => x.level === roof.level && x.id !== id);
      const pts = builtPoints(p, roof.level).filter((q) => !others.some((x) => q.x > x.x - o / 5 && q.x < x.x + x.w + o / 5 && q.y > x.y - o / 5 && q.y < x.y + x.d + o / 5));
      if (pts.length < 3) return;
      const b = bounds(pts);
      Object.assign(roof, { x: b.minX, y: b.minY, w: b.w, d: b.h });
    });
  }
  const levelAbove = $derived(app.project.levels[app.project.levels.findIndex((l) => l.id === stair?.level) + 1]);
  const steps = $derived(stair && stairSteps(level, stair));
  const cm = (v: number) => `${(v * 100).toFixed(1).replace('.', ',')} cm`;
  const roofs = $derived(app.project.roofs.filter((r) => r.level === app.level));
  /** Faces du mur choisi, une par pièce touchée. */
  const faces = $derived.by(() => {
    if (!wall || isOutdoorWall(wall.kind)) return [];
    const rooms = app.project.rooms.filter((r) => r.level === wall.level && visibleIn(r.status, app.phase));
    return ([1, -1] as const).flatMap((side) => wallParts(wall, side, rooms).map((part) => ({ side, part })));
  });
  function setFace(side: 1 | -1, part: WallPart, cover: WallCover | null) {
    app.commit((p) => setCover(p.walls.find((w) => w.id === wall!.id)!, side, part.room && p.rooms.find((r) => r.id === part.room!.id), cover));
  }
  const setT = (id: string, f: (x: Texture) => void) => app.commit((p) => f(p.textures!.find((x) => x.id === id)!));
  const areaGap = $derived(room?.referenceArea ? polygonArea(room.points) - room.referenceArea : 0);
</script>

{#snippet coverPick(label: string, key: string, onpick: (key: string) => void)}
  <div class="cover">
    <label class="field"><span>{label}</span>
      <select value={isPaint(key) && !WALL_PAINTS.some((c) => `paint:${c.color}` === key) ? 'custom' : key} onchange={(e) => { const v = e.currentTarget.value; onpick(v === 'custom' ? 'paint:#c8b7a0' : v); }}>
        <option value="">{t('Enduit blanc')}</option>
        <optgroup label={t('Peinture')}>
          {#each WALL_PAINTS as c}<option value={`paint:${c.color}`}>{t(c.label)}</option>{/each}
          <option value="custom">{t('Autre couleur…')}</option>
        </optgroup>
        <optgroup label={t('Revêtement')}>
          {#each WALL_COVERS as c}<option value={c.id}>{t(c.label)}</option>{/each}
          {#each app.project.textures ?? [] as x}<option value={`tex:${x.id}`}>{x.name}</option>{/each}
        </optgroup>
      </select>
    </label>
    {#if isPaint(key)}<input class="clr" type="color" aria-label={`${label} : ${t('Couleur')}`} value={key.slice(6)} onchange={(e) => onpick(`paint:${e.currentTarget.value}`)} />{/if}
  </div>
{/snippet}
{#snippet motif(x: Texture)}
  <label class="field"><span>{t('Nom du motif')}</span><input type="text" value={x.name} onchange={(e) => { const v = e.currentTarget.value.trim(); if (v) setT(x.id, (y) => (y.name = v)); }} /></label>
  <div class="grid2">
    <Num label={t('Largeur du motif')} min={0.02} value={x.width} onchange={(v) => setT(x.id, (y) => (y.width = v))} />
    <Num label={t('Prix au m²')} mode="raw" unit="€" value={x.price} onchange={(v) => setT(x.id, (y) => (y.price = v))} />
  </div>
{/snippet}

<div class="insp stack">
  {#if !app.selection.length}
    <section class="stack">
      <h2>{t('Projet')}</h2>
      <div class="grid2">
        <Num label={t('Nord')} mode="raw" unit="°" min={-360} value={app.project.north} onchange={(v) => app.commit((p) => (p.north = v))} />
        <label class="field"><span>{t('Cotes en')}</span>
          <select value={app.project.dimUnit} onchange={(e) => { const v = e.currentTarget.value as typeof app.project.dimUnit; app.commit((p) => (p.dimUnit = v)); }}><option value="m">{t('mètres')}</option><option value="cm">{t('centimètres')}</option><option value="ft">{t('pieds et pouces')}</option></select>
        </label>
      </div>
    </section>
    <section class="stack">
      <h2>{t('Niveau')} : {level.name}</h2>
      <label class="field"><span>{t('Nom')}</span><input type="text" value={level.name} onchange={(e) => { const v = e.currentTarget.value; setL((l) => (l.name = v)); }} /></label>
      <div class="grid3">
        <Num label={t('Hauteur')} value={level.height} onchange={(v) => setL((l) => (l.height = v))} />
        <Num label={t('Altitude')} value={level.elevation} min={-20} onchange={(v) => setL((l) => (l.elevation = v))} />
        <Num label={t('Dalle')} value={level.slab} onchange={(v) => setL((l) => (l.slab = v))} />
      </div>
      {#if app.project.levels.length > 1}
        <div class="grid3">
          <button class="btn" disabled={app.project.levels.at(-1)?.id === level.id} onclick={() => app.commit((p) => shiftLevel(p, level.id, 1))}><ArrowUp size={14} />{t('Monter')}</button>
          <button class="btn" disabled={app.project.levels[0].id === level.id} onclick={() => app.commit((p) => shiftLevel(p, level.id, -1))}><ArrowDown size={14} />{t('Descendre')}</button>
          <button class="btn danger" onclick={() => app.removeLevel()}><Trash2 size={14} />{t('Supprimer')}</button>
        </div>
      {/if}
    </section>
    <section class="stack">
      <div class="rowb"><h2>{t('Calque de fond')}</h2><button class="btn" onclick={() => app.importPlan()}><ImagePlus size={14} />{underlay ? t('Remplacer') : t('Importer')}</button></div>
      {#if underlay}
        {@const setU = (f: (u: Project['underlays'][number]) => void) => app.commit((p) => f(p.underlays.find((u) => u.level === app.level)!))}
        <label class="check"><input type="checkbox" checked={underlay.visible} onchange={(e) => { const v = e.currentTarget.checked; setU((u) => (u.visible = v)); }} />{t('Afficher le calque')}</label>
        <div class="grid3">
          <Num label={t('Décalage X')} min={-1000} value={underlay.x} onchange={(v) => setU((u) => (u.x = v))} />
          <Num label={t('Décalage Y')} min={-1000} value={underlay.y} onchange={(v) => setU((u) => (u.y = v))} />
          <Num label={t('Largeur')} min={0.1} value={underlay.width} onchange={(v) => setU((u) => (u.width = v))} />
        </div>
        <label class="field"><span>{t('Opacité')}</span><input type="range" min="0.1" max="1" step="0.05" value={underlay.opacity} onchange={(e) => { const v = +e.currentTarget.value; app.commit((p) => (p.underlays.find((u) => u.level === app.level)!.opacity = v)); }} /></label>
        <div class="grid2">
          <button class="btn" onclick={() => app.setTool('calibrate')}>{t('Régler l’échelle')}</button>
          <button class="btn danger" onclick={() => app.commit((p) => (p.underlays = p.underlays.filter((u) => u.level !== app.level)))}>{t('Retirer')}</button>
        </div>
      {:else}<p class="muted">{t('Importez une photo, un croquis ou un PDF, puis redessinez par-dessus.')}</p>{/if}
    </section>
    <section class="stack">
      <div class="rowb"><h2>{t('Parcelle')}</h2>{#if app.project.plot}<button class="btn" onclick={() => app.select([{ kind: 'plot', id: 'plot' }])}>{t('Sélectionner')}</button>{:else}<button class="btn" onclick={() => { app.commit((p) => void wrapPlotAroundHouse(p)); app.select([{ kind: 'plot', id: 'plot' }]); }}><Plus size={14} />{t('Créer')}</button>{/if}</div>
      {#if app.project.plot}
        <p class="muted">{fmtArea(polygonArea(app.project.plot.points))} · {t('Emprise')} : {groundBuiltArea.toFixed(0)} m² ({Math.round((groundBuiltArea / Math.max(polygonArea(app.project.plot.points), 1)) * 100)} %)</p>
      {:else}
        <p class="muted">{t('Délimitez votre terrain pour aménager jardin, clôtures, allées et piscine.')}</p>
      {/if}
    </section>
    <section class="stack" id="toiture">
      <div class="rowb"><h2>{t('Toiture')}</h2><button class="btn" onclick={addRoof}><Plus size={14} />{t('Ajouter')}</button></div>
      {#each roofs as r}
        {@const set = (f: (e: Project['roofs'][number]) => void) => app.commit((p) => { const e = p.roofs.find((x) => x.id === r.id)!; f(e); alignRoofWindows(p, e); })}
        <div class="stack face">
          <div class="grid2">
            <label class="field"><span>{t('Forme')}</span><select value={r.kind} onchange={(e) => { const v = e.currentTarget.value as RoofKind; set((x) => { if (v === 'flat') x.rise = 0.2; else if (x.kind === 'flat') x.rise = riseFor({ ...x, kind: v }, v === 'shed' ? 12 : 30); x.kind = v; }); }}>{#each ROOF_KINDS as k}<option value={k.id}>{t(k.label)}</option>{/each}</select></label>
            {#if r.kind === 'gable' || r.kind === 'shed'}
              <label class="field"><span>{t('Sens')}</span><select value={`${r.ridge}${r.kind === 'shed' && r.flip ? '-' : ''}`} onchange={(e) => { const v = e.currentTarget.value; set((x) => { x.ridge = v[0] as 'x' | 'y'; x.flip = v.endsWith('-') || undefined; }); }}>
                {#if r.kind === 'gable'}<option value="x">{t('Faîtage horizontal')}</option><option value="y">{t('Faîtage vertical')}</option>
                {:else}<option value="x">{t('Descend vers le bas')}</option><option value="x-">{t('Descend vers le haut')}</option><option value="y">{t('Descend vers la droite')}</option><option value="y-">{t('Descend vers la gauche')}</option>{/if}
              </select></label>
            {/if}
          </div>
          <div class="grid3">
            <Num label={r.kind === 'flat' ? t('Épaisseur') : t('Faîtage')} min={0.05} value={r.rise} onchange={(v) => set((x) => (x.rise = v))} />
            {#if r.kind !== 'flat'}<Num label={t('Pente')} mode="raw" unit="°" min={1} max={75} step={1} value={Math.round(roofPitch(r) * 10) / 10} onchange={(v) => set((x) => (x.rise = round(riseFor(x, v))))} />{/if}
            <Num label={t('Débord')} min={0} value={r.overhang} onchange={(v) => set((x) => (x.overhang = v))} />
          </div>
          <div class="grid3">
            <Num label={t('Pied du toit')} min={0} value={r.base ?? level.height} onchange={(v) => set((x) => (x.base = v >= level.height && v - level.height < 0.001 ? undefined : v))} />
            <Num label={t('Longueur')} min={0.5} value={r.w} onchange={(v) => set((x) => (x.w = v))} />
            <Num label={t('Profondeur')} min={0.5} value={r.d} onchange={(v) => set((x) => (x.d = v))} />
          </div>
          {#if r.kind !== 'flat' && roofBase(app.project, r) >= level.height}<p class="muted">{t('Baissez le pied du toit pour des combles sous rampants.')}</p>{/if}
          <div class="grid2">
            <label class="field"><span>{t('Couleur')}</span><input class="clr" type="color" value={r.color} onchange={(e) => { const v = e.currentTarget.value; set((x) => (x.color = v)); }} /></label>
            <dl class="facts"><div><dt>{t('Couverture')}</dt><dd>{fmtArea(roofArea(app.project, r))}</dd></div></dl>
          </div>
          <label class="check"><input type="checkbox" checked={!!r.redo} onchange={(e) => { const v = e.currentTarget.checked; set((x) => (x.redo = v || undefined)); }} />{t('Couverture à refaire')}</label>
          <div class="grid2">
            <button class="btn" onclick={() => fitRoof(r.id)}><Scan size={14} />{t('Recaler sur les murs')}</button>
            <button class="btn danger" onclick={() => app.commit((p) => (p.roofs = p.roofs.filter((x) => x.id !== r.id)))}><Trash2 size={14} />{t('Retirer')}</button>
          </div>
        </div>
      {/each}
    </section>
  {:else}
    <div class="rowb head">
      <h2>{#if wall}{t(WALL_DEFAULTS[wall.kind].label)}{:else if opening}{t(OPENING_DEFAULTS[opening.kind].label)}{:else if room}{room.name}{:else if plot}{t(plot.name ?? 'Parcelle')}{:else if zone}{t(zone.name)}{:else if item}{item.label || t(catalogEntry(item.kind).label)}{:else if stair}{t('Escalier')}{:else if dim}{t('Cote')}{:else if note}{t('Note')}{:else}{app.selection.length} {t('éléments')}{/if}</h2>
      <div>
        {#if !plot}<button class="icon" title={`${t('Dupliquer')} (Ctrl+D)`} aria-label={t('Dupliquer')} onclick={() => app.duplicateSelection()}><Copy size={15} /></button>{/if}
        <button class="icon" title={`${t('Supprimer')} (Suppr)`} aria-label={t('Supprimer')} onclick={() => editor.eraseSelection()}><Trash2 size={15} /></button>
      </div>
    </div>

    {#if !dim && !note && !plot}
      <div class="seg full" role="group" aria-label={t('État chantier')}>
        {#each STATES as s}
          {@const Icon = s.icon}
          <button class={s.id} aria-pressed={currentStatus === s.id} onclick={() => app.statusSelection(s.id)}><Icon size={13} />{t(s.label)}</button>
        {/each}
      </div>
    {/if}

    {#if wall}
      <label class="field"><span>{t('Type')}</span><select value={wall.kind} onchange={(e) => { const v = e.currentTarget.value as WallKind; setW((w) => { w.kind = v; w.thickness = WALL_DEFAULTS[v].thickness; w.height = WALL_DEFAULTS[v].height; }); }}>{#each Object.entries(WALL_DEFAULTS) as [id, d]}<option value={id}>{t(d.label)}</option>{/each}</select></label>
      <div class="grid3">
        <Num label={t('Longueur')} value={wallLength(wall)} onchange={setWallLength} />
        <Num label={t('Épaisseur')} value={wall.thickness} onchange={(v) => setW((w) => (w.thickness = v))} />
        <Num label={t('Hauteur')} value={wall.height ?? level.height} onchange={(v) => setW((w) => (w.height = v))} />
      </div>
      {#each faces as { side, part }}
        {@const cover = part.cover}
        {@const key = cover?.key ?? part.rest ?? ''}
        {@const top = part.room?.ceiling ?? wall.height ?? level.height}
        <div class="stack face">
          {@render coverPick(part.room ? part.room.name : t('Extérieur'), key === 'plaster' ? '' : key, (k) => setFace(side, part, k ? { ...cover, key: k } : null))}
          {#if cover && cover.key !== 'plaster'}
            <div class="grid2">
              <Num label={t('Depuis')} min={0} value={cover.bottom ?? 0} onchange={(v) => setFace(side, part, { ...cover, bottom: v || undefined })} />
              <Num label={t('Jusqu’à')} min={0} value={cover.top ?? top} onchange={(v) => setFace(side, part, { ...cover, top: v >= top ? undefined : v })} />
            </div>
          {/if}
          {#if textureOf(app.project, key)}{@render motif(textureOf(app.project, key)!)}{/if}
        </div>
      {/each}
    {:else if opening}
      <label class="field"><span>{t('Type')}</span><select value={opening.kind} onchange={(e) => { const v = e.currentTarget.value as OpeningKind; const d = OPENING_DEFAULTS[v]; setO((o) => { o.kind = v; o.width = d.width; o.height = d.height; o.sill = d.sill; }); }}>{#each Object.entries(OPENING_DEFAULTS) as [id, d]}<option value={id}>{t(d.label)}</option>{/each}</select></label>
      <div class="grid2">
        <Num label={t('Largeur')} value={opening.width} onchange={(v) => setO((o, p) => { o.width = v; o.offset = clampOffset(p.walls.find((w) => w.id === o.wall)!, o.offset, v); })} />
        <Num label={t('Hauteur')} value={opening.height} onchange={(v) => setO((o) => (o.height = v))} />
        <Num label={t('Allège')} value={opening.sill} onchange={(v) => setO((o) => (o.sill = v))} />
        <Num label={t('Position')} value={opening.offset} onchange={(v) => setO((o, p) => (o.offset = clampOffset(p.walls.find((w) => w.id === o.wall)!, v, o.width)))} />
      </div>
      <div class="grid2">
        <button class="btn" onclick={() => setO((o) => (o.flip = !o.flip))}>{t('Inverser le côté')}</button>
        <button class="btn" onclick={() => setO((o) => (o.hinge = !o.hinge))}>{t('Inverser les gonds')}</button>
      </div>
      <label class="field"><span>{t('Repère sur le plan')}</span><input type="text" maxlength="3" value={opening.tag ?? ''} onchange={(e) => { const v = e.currentTarget.value.trim(); setO((o) => (o.tag = v || undefined)); }} /></label>
      <label class="field"><span>{t('Note pour le devis')}</span><textarea value={opening.note ?? ''} onchange={(e) => { const v = e.currentTarget.value; setO((o) => (o.note = v || undefined)); }}></textarea></label>
    {:else if room}
      <label class="field"><span>{t('Nom')}</span><input type="text" value={room.name} onchange={(e) => { const v = e.currentTarget.value; setR((r) => (r.name = v)); }} /></label>
      <dl class="facts"><div><dt>{t('Surface')}</dt><dd>{fmtArea(polygonArea(room.points))}</dd></div><div><dt>{t('Périmètre')}</dt><dd>{fmtLen(polygonPerimeter(room.points))}</dd></div></dl>
      <div class="grid2">
        <Num label={t('Plafond')} value={room.ceiling ?? level.height} onchange={(v) => setR((r) => (r.ceiling = v))} />
        <Num label={t('Surface de référence')} mode="raw" unit="m²" step={0.01} value={room.referenceArea ?? 0} onchange={(v) => setR((r) => (r.referenceArea = v || undefined))} />
      </div>
      {#if room.referenceArea}<p class:warn={Math.abs(areaGap) > 0.5} class="muted">{t('Écart avec la référence')} : {areaGap >= 0 ? '+' : ''}{areaGap.toFixed(2).replace('.', ',')} m²</p>{/if}
      {#if room.status !== 'demolish'}
        {@const todo = roomWorks(room)}
        <div class="field"><span>{t('À refaire dans cette pièce')}</span>
          <div class="grid3">{#each REDO as k}<label class="check"><input type="checkbox" checked={todo[k.id]} onchange={(e) => { const v = e.currentTarget.checked; setR((r) => (r.redo = { ...r.redo, [k.id]: v })); }} />{t(k.label)}</label>{/each}</div>
        </div>
      {/if}
      <div class="field"><span>{t('Teinte')} <small>{chipFor(room.color)?.code ?? ''} {chipFor(room.color)?.name ?? ''}</small></span>
        <div class="chips">{#each ROOM_CHIPS as c}<button style={`background:${c.color}`} title={`${c.code} ${c.name}`} aria-label={c.name} aria-pressed={room.color === c.color} onclick={() => setR((r) => (r.color = c.color))}></button>{/each}</div>
      </div>
      <div class="field"><span>{t('Sol')}</span>
        <div class="deck">{#each MATERIALS as m}<button aria-pressed={!room.floorTexture && room.material === m.id} onclick={() => setR((r) => { r.material = m.id; r.floorTexture = undefined; })}><i style={`background:${m.color}`}></i><b>{t(m.label)}</b><small>{m.code}</small></button>{/each}
          {#each app.project.textures ?? [] as x}<button aria-pressed={room.floorTexture === x.id} onclick={() => setR((r) => (r.floorTexture = x.id))}><i style={`background:url(${x.src}) center/cover`}></i><b>{x.name}</b><small>{t('Motif')}</small></button>{/each}</div>
      </div>
      {#if room.floorTexture && textureOf(app.project, `tex:${room.floorTexture}`)}{@render motif(textureOf(app.project, `tex:${room.floorTexture}`)!)}{/if}
      <Num label={t('Sens de pose')} mode="raw" unit="°" min={-360} step={15} value={room.floorAngle ?? 0} onchange={(v) => setR((r) => (r.floorAngle = v % 180 || undefined))} />
      {@render coverPick(t('Tous les murs'), room.wall ?? '', (k) => setR((r) => { r.wall = k || undefined; r.covers = undefined; }))}
    {:else if plot}
      {@const area = polygonArea(plot.points)}
      <label class="field"><span>{t('Nom / référence')}</span><input type="text" placeholder={t('Parcelle')} value={plot.name ?? ''} onchange={(e) => { const v = e.currentTarget.value.trim(); setPlotProp((pl) => (pl.name = v || undefined)); }} /></label>
      <dl class="facts">
        <div><dt>{t('Surface')}</dt><dd>{fmtArea(area)}</dd></div>
        <div><dt>{t('Périmètre')}</dt><dd>{fmtLen(polygonPerimeter(plot.points))}</dd></div>
        <div><dt>{t('Emprise (CES)')}</dt><dd>{Math.round((groundBuiltArea / Math.max(area, 1)) * 100)} %</dd></div>
      </dl>
      {#if plotBounds}
        <div class="grid2">
          <Num label={t('Largeur')} min={2} value={plotBounds.w} onchange={(v) => scalePlot(v, plotBounds.h)} />
          <Num label={t('Profondeur')} min={2} value={plotBounds.h} onchange={(v) => scalePlot(plotBounds.w, v)} />
        </div>
      {/if}
      <div class="field"><span>{t('Revêtement du terrain')}</span>
        <div class="deck">{#each OUTDOOR_SURFACES.filter((s) => s.id !== 'water') as s}<button aria-pressed={plot.surface === s.id} onclick={() => setPlotProp((pl) => (pl.surface = s.id))}><i style={`background:${s.color}`}></i><b>{t(s.label)}</b><small>{s.code}</small></button>{/each}</div>
      </div>
      <div class="stack">
        <button class="btn" onclick={() => app.commit((p) => void wrapPlotAroundHouse(p))}>{t('Recadrer autour de la maison')}</button>
        <button class="btn" onclick={() => app.commit((p) => void fencePlotPerimeter(p, 'fence', app.drawStatus))}><Fence size={14} />{t('Clôturer le tour')}</button>
        <button class="btn" onclick={() => app.commit((p) => insertPlotVertex(p))}><Plus size={14} />{t('Ajouter un sommet')}</button>
      </div>
    {:else if zone}
      {@const zArea = polygonArea(zone.points)}
      <label class="field"><span>{t('Nom')}</span><input type="text" value={zone.name} onchange={(e) => { const v = e.currentTarget.value; setZ((z) => (z.name = v)); }} /></label>
      <dl class="facts">
        <div><dt>{t('Surface')}</dt><dd>{fmtArea(zArea)}</dd></div>
        <div><dt>{t('Périmètre')}</dt><dd>{fmtLen(polygonPerimeter(zone.points))}</dd></div>
        {#if zone.surface === 'water'}<div><dt>{t('Volume')}</dt><dd>{(zArea * (zone.depth ?? 1.5)).toFixed(0)} m³</dd></div>{/if}
      </dl>
      {#if zone.surface === 'water'}
        <Num label={t('Profondeur')} min={0.6} max={3.5} value={zone.depth ?? 1.5} onchange={(v) => setZ((z) => (z.depth = v))} />
      {:else}
        <Num label={t('Surélévation')} min={0} max={0.8} value={zone.elevation ?? 0.02} onchange={(v) => setZ((z) => (z.elevation = v))} />
      {/if}
      <div class="field"><span>{t('Revêtement')}</span>
        <div class="deck">{#each OUTDOOR_SURFACES as s}<button aria-pressed={zone.surface === s.id} onclick={() => setZ((z) => { z.surface = s.id; if (s.id === 'water' && !z.depth) z.depth = 1.5; })}><i style={`background:${s.color}`}></i><b>{t(s.label)}</b><small>{s.code}</small></button>{/each}</div>
      </div>
    {:else if item}
      {@const meta = catalogEntry(item.kind)}
      {@const finishes = catalogFinishes(item.kind)}
      {@const activeFinish = finishes.find((f) => f.color.toLowerCase() === (item.color ?? meta.color).toLowerCase())}
      <label class="field"><span>{t('Modèle')}{#if meta.brand} <small>· {meta.brand}</small>{/if}</span><select value={item.kind} onchange={(e) => { const c = catalogEntry(e.currentTarget.value); setI((i) => { i.kind = c.kind; i.w = c.w; i.d = c.d; i.h = c.h; i.elevation = c.elevation; i.color = c.color; i.cost = c.cost; i.light = undefined; }); }}>{#if CATALOG_RETIRED.includes(meta)}<option value={meta.kind}>{t(meta.label)}</option>{/if}{#each CATALOG_GROUPS as g}<optgroup label={t(g)}>{#each CATALOG.filter((c) => c.group === g) as c}<option value={c.kind}>{t(c.label)}{c.note ? ` · ${c.note}` : ''}</option>{/each}</optgroup>{/each}</select></label>
      <label class="field"><span>{t('Libellé')}</span><input type="text" value={item.label ?? ''} onchange={(e) => { const v = e.currentTarget.value; setI((i) => (i.label = v || undefined)); }} /></label>
      <div class="grid3">
        <Num label={t('Largeur')} min={0.01} value={item.w} onchange={(v) => setI((i) => (i.w = v))} />
        <Num label={t('Profondeur')} min={0.01} value={item.d} onchange={(v) => setI((i) => (i.d = v))} />
        <Num label={t('Hauteur')} min={0.01} value={item.h} onchange={(v) => setI((i) => (i.h = v))} />
      </div>
      <div class="grid2">
        <Num label={t('Hauteur de pose')} disabled={item.kind === ROOF_WINDOW} value={itemElevation(item)} min={0} onchange={(v) => setI((i) => (i.elevation = v))} />
        <Num label={t('Rotation')} mode="raw" unit="°" min={-360} step={15} value={item.rotation} onchange={(v) => setI((i) => (i.rotation = v))} />
      </div>
      <div class="grid2">
        <Num label={t('Prix')} mode="raw" unit="€" value={item.cost ?? 0} onchange={(v) => setI((i) => (i.cost = v))} />
        <label class="field"><span>{t('Couleur')}</span><input class="clr" type="color" value={item.color ?? '#bbbbbb'} onchange={(e) => { const v = e.currentTarget.value; setI((i) => (i.color = v)); }} /></label>
      </div>
      {#if finishes.length > 0}
        <div class="field">
          <span>{t('Finitions existantes')}{#if activeFinish} <small>· {activeFinish.name}</small>{/if}</span>
          <div class="chips">
            {#each finishes as f}
              <button style={`background:${f.color}`} title={f.name} aria-label={f.name} aria-pressed={(item.color ?? meta.color).toLowerCase() === f.color.toLowerCase()} onclick={() => setI((i) => (i.color = f.color))}></button>
            {/each}
          </div>
        </div>
      {/if}
      {#if item.model}<label class="check"><input type="checkbox" checked={!!item.light} onchange={(e) => { const v = e.currentTarget.checked; setI((i) => (i.light = v ? {} : undefined)); }} />{t('Fait de la lumière')}</label>{/if}
      {#if canLight(item)}
        <div class="grid2">
          <Num label={t('Puissance')} mode="raw" unit="lm" min={50} max={MAX_LUMENS} step={50} value={lumensOf(item)} onchange={(v) => setI((i) => (i.light = { ...i.light, lumens: v }))} />
          <label class="check"><input type="checkbox" checked={!item.light?.off} onchange={(e) => { const off = !e.currentTarget.checked || undefined; setI((i) => (i.light = { ...i.light, off })); }} />{t('Allumée le soir')}</label>
        </div>
        <div class="seg full" role="group" aria-label={t('Teinte de la lumière')}>
          {#each Object.entries(TONES) as [id, x]}<button aria-pressed={toneOf(item) === id} title={`${x.kelvin} K`} onclick={() => setI((i) => (i.light = { ...i.light, tone: id as LampTone }))}>{t(x.label)}</button>{/each}
        </div>
      {/if}
      {#if isSwitch(item.kind)}
        {@const lamps = app.project.items.filter((l) => l.level === item.level && visibleIn(l.status, app.phase) && isFixedLamp(l.kind))}
        {@const linked = new Set(switchLinks(app.project, app.phase).filter((lk) => lk.from.id === item.id).map((lk) => lk.to.id))}
        <div class="field">
          <span>{t('Lampes commandées')}</span>
          {#if lamps.length}
            {#each lamps as l (l.id)}
              {@const lr = itemRoom(app.project, l, app.phase)}
              <label class="check"><input type="checkbox" checked={linked.has(l.id)} onchange={() => app.commit((p) => toggleControl(p, item.id, l.id, app.phase))} />{l.label || t(catalogEntry(l.kind).label)}{#if lr} <small>· {t(lr.name)}</small>{/if}</label>
            {/each}
          {:else}
            <p class="muted">{t('Aucune lampe fixe à ce niveau.')}</p>
          {/if}
          {#if item.controls}<button class="btn" onclick={() => setI((i) => (i.controls = undefined))}>{t('Par défaut (toute la pièce)')}</button>{/if}
        </div>
      {/if}
      {#if !item.model}<button class="btn" onclick={() => app.keepArticle(item, item.label || t(meta.label))}><BookmarkPlus size={14} />{t('Garder dans Mes meubles')}</button>{/if}
    {:else if stair}
      <label class="field"><span>{t('Forme')}</span><select value={stair.shape} onchange={(e) => { const v = e.currentTarget.value as Stair['shape']; setS((s) => (s.shape = v)); }}><option value="straight">{t('Droit')}</option><option value="quarter">{t('Quart tournant')}</option><option value="half">{t('Demi-tournant')}</option></select></label>
      <div class="grid2">
        <Num label={t('Longueur')} value={stair.w} onchange={(v) => setS((s) => (s.w = v))} />
        <Num label={t('Largeur')} value={stair.d} onchange={(v) => setS((s) => (s.d = v))} />
        <Num label={t('Marches')} mode="raw" min={3} value={stair.steps} onchange={(v) => setS((s) => (s.steps = Math.round(v)))} />
        <Num label={t('Rotation')} mode="raw" unit="°" min={-360} step={15} value={stair.rotation} onchange={(v) => setS((s) => (s.rotation = v))} />
      </div>
      {#if steps}
        <dl class="facts">
          <div><dt>{t('Hauteur de marche')}</dt><dd>{cm(steps.rise)}</dd></div>
          <div><dt>{t('Giron')}</dt><dd>{cm(steps.going)}</dd></div>
          <div><dt title={t('2 hauteurs + 1 giron, entre 60 et 64 cm')}>Blondel</dt><dd class:warn={!steps.ok}>{cm(steps.blondel)}</dd></div>
        </dl>
        {#if !steps.ok}<p class="muted">{t('Escalier inconfortable : visez 2 hauteurs + 1 giron entre 60 et 64 cm.')}</p>{/if}
        <button class="btn" onclick={() => setS((s) => comfortStair(level, s))}>{t('Régler pour le confort')}</button>
      {/if}
      <button class="btn" onclick={() => setS((s) => (s.flip = !s.flip))}>{t('Inverser le sens')}</button>
      {#if levelAbove && stair.view !== '2d'}
        <label class="check"><input type="checkbox" checked={stair.well !== false} onchange={(e) => { const v = e.currentTarget.checked; setS((s) => (s.well = v ? undefined : false)); }} />{t('Percer le plancher du dessus')}</label>
        {#if stair.well !== false}<label class="check"><input type="checkbox" checked={stair.guard !== false} onchange={(e) => { const v = e.currentTarget.checked; setS((s) => (s.guard = v ? undefined : false)); }} />{t('Garde-corps autour de la trémie')}</label>{/if}
      {/if}
    {:else if dim}
      <dl class="facts"><div><dt>{t('Mesure réelle')}</dt><dd>{fmtLen(dist(dim.a, dim.b))}</dd></div></dl>
      <label class="field"><span>{t('Texte affiché')}</span><input type="text" placeholder={t('Automatique')} value={dim.label ?? ''} onchange={(e) => { const v = e.currentTarget.value.trim(); setD((d) => (d.label = v || undefined)); }} /></label>
      <label class="check"><input type="checkbox" checked={!!dim.flag} onchange={(e) => { const v = e.currentTarget.checked; setD((d) => (d.flag = v)); }} />{t('Cote à vérifier')}</label>
    {:else if note}
      <label class="field"><span>{t('Texte')}</span><textarea value={note.text} onchange={(e) => { const v = e.currentTarget.value; setN((n) => (n.text = v)); }}></textarea></label>
      <label class="check"><input type="checkbox" checked={!!note.flag} onchange={(e) => { const v = e.currentTarget.checked; setN((n) => (n.flag = v)); }} />{t('À vérifier')}</label>
    {/if}
  {/if}
</div>

<style>
  .insp { padding: 12px; gap: 14px; }
  section + section { padding-top: 12px; border-top: 1px solid var(--rule); }
  .head { min-height: 30px; }
  .seg .demolish[aria-pressed='true'] { color: var(--st-demolish); }
  .seg .new[aria-pressed='true'] { color: var(--st-new); }
  .facts { display: flex; gap: 22px; margin: 0; }
  .facts dt { font-size: 12px; color: var(--soft); }
  .facts dd { margin: 0; font-size: 15px; font-weight: 650; font-variant-numeric: tabular-nums; }
  .warn { color: var(--mark); font-weight: 600; }
  small { font-size: 11px; color: var(--soft); }
  .chips { display: grid; grid-template-columns: repeat(6, 1fr); gap: 3px; }
  .chips button { height: 26px; border: 0; border-radius: 2px; }
  .chips button[aria-pressed='true'] { outline: 2px solid var(--ink); outline-offset: 1px; }
  .deck { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px; }
  .deck button { display: grid; grid-template-columns: 22px 1fr; column-gap: 7px; align-items: center; padding: 4px; border: 1px solid var(--rule); border-radius: 3px; background: var(--panel); text-align: left; }
  .deck button:hover { border-color: var(--soft); }
  .deck button[aria-pressed='true'] { border-color: var(--ink); box-shadow: inset 0 0 0 1px var(--ink); }
  .deck i { grid-row: span 2; width: 22px; height: 28px; border-radius: 1px; }
  .deck b { font-size: 12px; font-weight: 550; line-height: 1.1; }
  .deck small { font-size: 10.5px; }
  .clr { padding: 2px !important; }
  .cover { display: flex; align-items: end; gap: 8px; }
  .cover .field { flex: 1; min-width: 0; }
  .cover > .clr { flex: 0 0 44px; }
  .face + .face { padding-top: 10px; border-top: 1px solid var(--rule); }
</style>
