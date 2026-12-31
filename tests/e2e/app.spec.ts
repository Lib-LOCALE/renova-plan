import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { jsPDF } from 'jspdf';
import { tinySh3d } from '../fixtures';

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  return errors;
}

async function openSampleFlat(page: Page) {
  await page.locator('header [aria-label="Menu"]').click();
  await page.getByRole('button', { name: 'Nouveau projet' }).click();
  const dialog = page.locator('dialog[open]');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: /Appartement T2/ }).click();
  await expect(dialog).toBeHidden();
}

/** Un étage de combles au-dessus de l'appartement, et un escalier qui y monte. */
async function addAttic(page: Page) {
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('renovaplan.autosave.v2') ?? 'null')?.rooms.length)).toBeGreaterThan(2);
  await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('renovaplan.autosave.v2')!);
    const base = p.levels[0];
    const outer = p.walls.filter((w: any) => w.level === base.id && w.kind === 'exterior');
    const xs = outer.flatMap((w: any) => [w.a.x, w.b.x]);
    const ys = outer.flatMap((w: any) => [w.a.y, w.b.y]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    p.levels.push({ ...base, id: 'l1', name: 'Combles', elevation: base.elevation + base.height + base.slab });
    p.walls.push(...outer.map((w: any, i: number) => ({ ...w, id: `up${i}`, level: 'l1' })));
    const t = outer[0].thickness / 2;
    p.rooms.push({ ...p.rooms[0], id: 'attic', name: 'Combles', level: 'l1', points: [{ x: x0 + t, y: y0 + t }, { x: x1 - t, y: y0 + t }, { x: x1 - t, y: y1 - t }, { x: x0 + t, y: y1 - t }] });
    p.stairs.push({ id: 'st1', level: base.id, x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: 3, d: 0.9, rotation: 0, shape: 'straight', steps: 14, status: 'create', view: 'both' });
    localStorage.setItem('renovaplan.autosave.v2', JSON.stringify(p));
  });
  await page.reload();
}

test('plan 2D vierge, glisser-déposer d’une pièce, annuler et rétablir', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');

  const planSvg = page.locator('svg.pl');
  await expect(planSvg).toBeVisible();
  await expect(page.locator('header .ver')).toHaveText(/^v\d{2}\.\d{2}\.\d+/);
  await page.locator('header [aria-label="Menu"]').click();
  await expect(page.locator('.menu-ver')).toContainText('RenovaPlan v');
  await page.locator('header [aria-label="Menu"]').click();
  await expect(page.locator('.menu-ver')).toBeHidden();
  const svgBox = await planSvg.boundingBox();
  expect(svgBox).not.toBeNull();
  expect(svgBox!.width).toBeGreaterThan(200);
  expect(svgBox!.height).toBeGreaterThan(200);

  await expect(page.locator('.hint')).toContainText('Pour commencer, faites glisser une pièce');

  const tile = page.locator('button.tile', { hasText: 'Séjour' }).first();
  await expect(tile).toBeVisible();
  const tileBox = (await tile.boundingBox())!;
  const planArea = page.getByRole('application', { name: 'Plan 2D' });
  const planBox = (await planArea.boundingBox())!;

  await page.mouse.move(tileBox.x + tileBox.width / 2, tileBox.y + tileBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(planBox.x + planBox.width / 2, planBox.y + planBox.height / 2, { steps: 10 });
  await page.mouse.up();

  const sum = page.locator('header button.sum[title="Pièces"]');
  await expect(sum).not.toHaveText(/^0([.,]0+)?\s*m²/);

  const undoBtn = page.locator('header button[title="Ctrl+Z"]');
  const redoBtn = page.locator('header button[title="Ctrl+Y"]');
  await expect(undoBtn).toBeEnabled();
  await undoBtn.click();
  await expect(sum).toHaveText(/^0([.,]0+)?\s*m²/);

  await expect(redoBtn).toBeEnabled();
  await redoBtn.click();
  await expect(sum).not.toHaveText(/^0([.,]0+)?\s*m²/);

  await page.locator('header button[title="Pièces"]').click();
  await expect(page.locator('aside .chip', { hasText: 'Séjour' })).toBeVisible();

  expect(errors).toEqual([]);
});

test('appartement T2, panneaux Pièces/Budget et recherche catalogue', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await openSampleFlat(page);

  await expect(page.locator('svg.pl polygon').first()).toBeVisible();
  await expect(page.locator('header button.sum[title="Pièces"]')).not.toHaveText(/^0([.,]0+)?\s*m²/);

  await page.locator('header button[title="Pièces"]').click();
  const chips = page.locator('aside .chip');
  await expect(chips.first()).toBeVisible();
  expect(await chips.count()).toBeGreaterThanOrEqual(3);
  await chips.first().click();
  await expect(chips.first()).toHaveAttribute('aria-pressed', 'true');

  await page.locator('header button[title="Budget"]').click();
  await page.locator('aside button', { hasText: 'Ajouter' }).click();
  await expect(page.locator('aside', { hasText: 'Nouveau poste' })).toBeVisible();

  await page.locator('[aria-label="Chercher partout"]').fill('ballon 200');
  const count = page.locator('.build .count');
  await expect(count).toBeVisible();
  await expect(count).toContainText(/\d+\s+articles/);
  await expect(count).not.toContainText('Aucun article trouvé');

  expect(errors).toEqual([]);
});

test('vue 3D WebGL, vue partagée, modes 3D et phases de travaux', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await openSampleFlat(page);

  const layoutGroup = page.locator('[aria-label="Affichage"]');
  await layoutGroup.getByRole('button', { name: 'Les deux' }).click();

  await expect(page.locator('svg.pl')).toBeVisible();
  const canvas = page.locator('.v3 canvas');
  await expect(canvas).toBeVisible();
  await expect(page.locator('.v3 .fail')).toHaveCount(0);
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeGreaterThan(100);
  expect(box!.height).toBeGreaterThan(100);

  await layoutGroup.getByRole('button', { name: '3D' }).click();
  await expect(canvas).toBeVisible();

  await page.getByRole('button', { name: 'Ce qui est affiché' }).click();
  const viewModes = page.locator('[aria-label="Vue 3D"]');
  await viewModes.getByRole('button', { name: 'Toute la maison' }).click();
  await expect(page.locator('.v3 .tags span').first()).toBeVisible();

  await viewModes.getByRole('button', { name: 'Étages séparés' }).click();
  await viewModes.getByRole('button', { name: 'Extérieur' }).click();
  const walk = page.getByRole('button', { name: 'Se promener' });
  await walk.click();
  await expect(page.locator('.hint')).toContainText('pour marcher');
  await walk.click();
  await expect(page.locator('.hint')).toHaveCount(0);

  const phases = page.locator('[aria-label="Travaux"]');
  for (const label of ['Avant', 'Chantier', 'Après']) {
    const btn = phases.getByRole('button', { name: label });
    await btn.click();
    await expect(btn).toHaveAttribute('aria-pressed', 'true');
  }

  expect(errors).toEqual([]);
});

test('exports réels (SVG, PNG 3D, CSV) et dossier pour artisans', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await openSampleFlat(page);

  await page.locator('[aria-label="Affichage"]').getByRole('button', { name: 'Les deux' }).click();
  await expect(page.locator('.v3 canvas')).toBeVisible();
  await expect(page.locator('.v3 .fail')).toHaveCount(0);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));

  const openMenu = () => page.locator('header [aria-label="Menu"]').click();

  await openMenu();
  const [svgDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exporter le plan' }).click(),
  ]);
  expect(svgDownload.suggestedFilename().endsWith('.svg')).toBe(true);
  const svgPath = await svgDownload.path();
  expect(svgPath).toBeTruthy();
  const svgText = await readFile(svgPath!, 'utf8');
  expect(svgText).toContain('<svg');
  expect(svgText).toContain('</svg>');

  await openMenu();
  const [pngDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exporter une image 3D' }).click(),
  ]);
  expect(pngDownload.suggestedFilename().endsWith('.png')).toBe(true);
  const pngPath = await pngDownload.path();
  expect(pngPath).toBeTruthy();
  const pngBytes = await readFile(pngPath!);
  expect(pngBytes.length).toBeGreaterThan(2000);
  expect([pngBytes[0], pngBytes[1], pngBytes[2], pngBytes[3]]).toEqual([0x89, 0x50, 0x4e, 0x47]);

  await openMenu();
  const [csvDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exporter le budget' }).click(),
  ]);
  expect(csvDownload.suggestedFilename().endsWith('.csv')).toBe(true);
  const csvPath = await csvDownload.path();
  expect(csvPath).toBeTruthy();
  const csvText = await readFile(csvPath!, 'utf8');
  expect(csvText.trim().length).toBeGreaterThan(0);

  await openMenu();
  await page.getByRole('button', { name: 'Dossier pour artisans' }).click();
  await expect(page.locator('dialog[open]')).toBeVisible();
  await expect(page.locator('#print-root img[src^="data:image/png"]')).toBeAttached();
  const sheetSvgs = await page.locator('#print-root .sheet svg').count();
  expect(sheetSvgs).toBeGreaterThanOrEqual(2);

  expect(errors).toEqual([]);
});

test('maison avec jardin : parcelle, piscine, clôtures et vue 3D Extérieur', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');

  await page.locator('header [aria-label="Menu"]').click();
  await page.getByRole('button', { name: 'Nouveau projet' }).click();
  const dialog = page.locator('dialog[open]');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: /Maison avec jardin/ }).click();
  await expect(dialog).toBeHidden();

  await expect(page.locator('svg.pl polygon.plot')).toBeVisible();
  await expect(page.locator('svg.pl polygon.zn.water')).toBeVisible();
  await expect(page.locator('svg.pl polygon.wl.low-wall').first()).toBeVisible();

  await page.locator('header button[title="Pièces"]').click();
  await expect(page.locator('aside', { hasText: 'Terrain & Extérieur' })).toBeVisible();
  await page.locator('aside .chip', { hasText: 'Piscine 8×4' }).click();
  await expect(page.locator('aside .chip', { hasText: 'Piscine 8×4' })).toHaveAttribute('aria-pressed', 'true');

  await page.locator('[aria-label="Affichage"]').getByRole('button', { name: '3D' }).click();
  await expect(page.locator('.v3 canvas')).toBeVisible();
  await expect(page.locator('.v3 .fail')).toHaveCount(0);
  await page.getByRole('button', { name: 'Ce qui est affiché' }).click();
  await page.locator('[aria-label="Vue 3D"]').getByRole('button', { name: 'Extérieur' }).click();
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));

  expect(errors).toEqual([]);
});

test('tiroir : familles, onglets, outil actif et repli', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  const families = page.locator('.families');

  await families.getByRole('button', { name: 'Meubles' }).click();
  await page.getByRole('tab', { name: 'Cuisine' }).click();
  await expect(page.locator('button.tile').first()).toBeVisible();

  // Recliquer la famille ouverte replie le tiroir, l'onglet choisi est retenu.
  await families.getByRole('button', { name: 'Meubles' }).click();
  await expect(page.locator('button.tile')).toHaveCount(0);
  await families.getByRole('button', { name: 'Meubles' }).click();
  await expect(page.getByRole('tab', { name: 'Cuisine' })).toHaveAttribute('aria-selected', 'true');

  await families.getByRole('button', { name: 'Mesures' }).click();
  await page.locator('button.tile', { hasText: 'Mesurer' }).click();
  await page.locator('.hint').getByRole('button', { name: 'Terminer' }).click();
  await expect(page.locator('.hint button')).toHaveCount(0);

  expect(errors).toEqual([]);
});

test('cadran solaire : saison, fiche d’arbre et parcelle de l’IGN', async ({ page }) => {
  const errors = watchErrors(page);
  const headers = { 'access-control-allow-origin': '*' };
  await page.route('https://data.geopf.fr/**', (r) => r.fulfill({ headers, json: { features: [{ geometry: { coordinates: [2, 46.6] }, properties: { city: 'Exempleville' } }] } }));
  await page.route('https://apicarto.ign.fr/**', (r) =>
    r.fulfill({ headers, json: { features: [{ geometry: { type: 'MultiPolygon', coordinates: [[[[2, 46.6], [2.0004, 46.6], [2.0004, 46.6003], [2, 46.6003], [2, 46.6]]]] }, properties: { section: 'AB', numero: '0012' } }] } }),
  );
  await page.goto('/');
  await page.locator('header [aria-label="Menu"]').click();
  await page.getByRole('button', { name: 'Nouveau projet' }).click();
  await page.locator('dialog[open]').getByRole('button', { name: /Maison avec jardin/ }).click();
  await page.locator('[aria-label="Affichage"]').getByRole('button', { name: 'Plan' }).click();

  const drawer = page.locator('.build');
  const tall = (await drawer.boundingBox())!.height;
  await page.getByRole('button', { name: 'Soleil', exact: true }).click();
  const pilot = page.locator('.pilot');
  await expect(pilot).toBeVisible();
  await expect(page.locator('svg.pl .dial .arc')).toBeVisible();
  await expect.poll(async () => (await drawer.boundingBox())!.height).toBeLessThan(tall);

  await pilot.getByRole('button', { name: 'Midi', exact: true }).click();
  await expect(pilot).toContainText('Soleil au Sud');
  await expect(page.locator('svg.pl .shade.light polygon')).toHaveCount(0);
  await pilot.getByRole('button', { name: 'Hiver', exact: true }).click();
  await expect(page.locator('svg.pl .shade.light polygon').first()).toBeAttached();

  // Le disque se glisse jusqu'au matin.
  const disc = (await page.locator('svg.pl .dial .core').boundingBox())!;
  const ring = (await page.locator('svg.pl .dial .ring').boundingBox())!;
  await page.mouse.move(disc.x + disc.width / 2, disc.y + disc.height / 2);
  await page.mouse.down();
  await page.mouse.move(ring.x + ring.width * 0.95, ring.y + ring.height * 0.7, { steps: 6 });
  await page.mouse.up();
  await expect(pilot).toContainText('Soleil au Sud-Est');

  const aside = page.locator('aside');
  await aside.getByRole('button', { name: 'Olivier' }).click();
  await expect(page.locator('svg.pl .dial .gapt')).toHaveText(/m$/);
  await expect(aside).toContainText('Persistant');
  await expect(aside.locator('.rule')).toContainText('Code civil');

  await aside.getByLabel('Trouver ma parcelle').fill('1 rue des Exemples');
  await aside.getByRole('button', { name: 'Chercher la parcelle' }).click();
  await expect(aside).toContainText('AB 0012');

  await pilot.getByRole('button', { name: 'Fermer le soleil' }).click();
  await expect(pilot).toBeHidden();
  await expect.poll(async () => (await drawer.boundingBox())!.height).toBe(tall);
  expect(errors).toEqual([]);
});

test('nouveautés : une fois après une mise à jour, puis depuis le menu', async ({ page }) => {
  const errors = watchErrors(page);
  const news = page.locator('dialog[open] .news');
  await page.goto('/');
  await expect(page.locator('svg.pl')).toBeVisible();
  await expect(news).toHaveCount(0);

  // Un habitué qui vient d'une version sans cette fenêtre.
  await page.evaluate(() => {
    localStorage.setItem('renovaplan.prefs.v3', '{"theme":"light"}');
    localStorage.removeItem('renovaplan.nouveautes');
  });
  await page.reload();
  await expect(news).toContainText('Électricité vérifiée et tracé de l’eau');
  await expect(news.getByRole('button', { name: 'Précédent' })).toBeDisabled();
  await news.getByRole('button', { name: 'Suivant' }).click();
  await expect(news).toContainText('Sur Mac, et en pieds et pouces');
  await news.getByRole('button', { name: 'Suivant' }).click();
  await expect(news).toContainText('Le soir, vos lampes éclairent');
  await news.getByRole('button', { name: 'Suivant' }).click();
  await expect(news).toContainText('Vos fichiers entrent et sortent');
  await news.getByRole('button', { name: 'Suivant' }).click();
  await expect(news).toContainText('Des plans à l’échelle pour vos artisans');
  await news.getByRole('button', { name: 'Suivant' }).click();
  await expect(news).toContainText('Des toits et des combles');
  await news.getByRole('button', { name: 'Suivant' }).click();
  await expect(news).toContainText('Chaque mur a sa finition');
  await news.getByRole('button', { name: 'Suivant' }).click();
  await expect(news).toContainText('Le budget suit la rénovation');
  await news.getByRole('button', { name: 'Suivant' }).click();
  await expect(news).toContainText('Le soleil sur votre terrain');
  await news.getByRole('button', { name: 'Suivant' }).click();
  await expect(news).toContainText('Les murs donnent leurs cotes');
  await page.keyboard.press('ArrowRight');
  await news.getByRole('button', { name: 'C’est compris' }).click();
  await expect(news).toHaveCount(0);

  await page.reload();
  await expect(page.locator('svg.pl')).toBeVisible();
  await expect(news).toHaveCount(0);
  await page.locator('header [aria-label="Menu"]').click();
  await page.getByRole('button', { name: 'Nouveautés' }).click();
  await expect(news).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(news).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('rénovation : sol et murs à refaire, prix changé, ligne convertie en devis', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await openSampleFlat(page);
  await page.locator('header button[title="Pièces"]').click();
  await page.locator('aside .chip').first().click();
  await page.getByRole('button', { name: 'Détails' }).click();
  const side = page.locator('aside');
  await side.getByLabel('Sol', { exact: true }).check();
  await side.getByLabel('Murs', { exact: true }).check();
  if (process.env.CAPTURES) await page.screenshot({ path: 'test-results/piece.png' });

  await page.locator('header button[title="Budget"]').click();
  const total = side.locator('.sum b');
  const before = await total.textContent();
  await side.locator('button.line', { hasText: 'Peinture des murs' }).click();
  await side.getByLabel(/Prix unitaire TTC/).fill('48');
  await side.getByLabel(/Prix unitaire TTC/).press('Tab');
  await expect(total).not.toHaveText(before!);
  const priced = await total.textContent();
  await side.getByRole('button', { name: 'Convertir en poste' }).click();
  await expect(side).toContainText('remplacé par un devis');
  await expect(total).toHaveText(priced!);
  if (process.env.CAPTURES) await page.locator('aside').screenshot({ path: 'test-results/budget-1.png' });
  if (process.env.CAPTURES) { await side.locator('.side-body').evaluate((e) => (e.scrollTop = 1e6)); await side.screenshot({ path: 'test-results/budget-2.png' }); }
  expect(errors).toEqual([]);
});

test('murs : couper un mur, annuler un étage, vue de dessus', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await openSampleFlat(page);
  const walls = () => page.evaluate(() => JSON.parse(localStorage.getItem('renovaplan.autosave.v2')!).walls.length as number);
  const n = await walls();
  await page.getByRole('tab', { name: 'Murs', exact: true }).click();
  await page.locator('button.tile', { hasText: 'Couper un mur' }).click();
  // Le point visé : au quart du premier mur sans ouverture, ramené à l'écran.
  const at = await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('renovaplan.autosave.v2')!);
    const free = (w: any, t: number) => !p.openings.some((o: any) => o.wall === w.id && Math.abs(o.offset - t) < o.width / 2 + 0.3);
    const w = p.walls.map((w: any) => ({ w, l: Math.hypot(w.b.x - w.a.x, w.b.y - w.a.y) })).find((e: any) => e.l > 3 && free(e.w, e.l * 0.3));
    const m = (document.querySelector('svg.pl') as SVGSVGElement).getScreenCTM()!;
    const q = new DOMPoint(w.w.a.x + (w.w.b.x - w.w.a.x) * 0.3, w.w.a.y + (w.w.b.y - w.w.a.y) * 0.3).matrixTransform(m);
    return { x: q.x, y: q.y };
  });
  await page.mouse.click(at.x, at.y);
  await expect.poll(walls).toBe(n + 1);
  await expect(page.getByRole('toolbar')).toBeVisible();
  if (process.env.CAPTURES) await page.screenshot({ path: 'test-results/coupe.png' });

  await page.getByRole('button', { name: 'Ajouter un étage' }).or(page.locator('.levels .add')).first().click();
  await expect(page.locator('.levels button')).toHaveCount(3);
  await page.locator('.levels button').nth(1).click();
  await page.locator('header button[title="Budget"]').click();
  await page.keyboard.press('Control+z');
  await expect(page.locator('.levels button')).toHaveCount(2);

  await page.locator('[aria-label="Affichage"]').getByRole('button', { name: '3D' }).click();
  await page.getByRole('button', { name: 'Ce qui est affiché' }).click();
  await page.getByRole('button', { name: 'Vue de dessus' }).click();
  await page.waitForTimeout(1500);
  if (process.env.CAPTURES) await page.screenshot({ path: 'test-results/dessus.png' });
  await page.locator('[aria-label="Affichage"]').getByRole('button', { name: 'Plan' }).click();
  await page.getByRole('button', { name: 'Ce qui est affiché' }).click();
  if (process.env.CAPTURES) await page.screenshot({ path: 'test-results/oeil.png' });
  expect(errors).toEqual([]);
});

test('couleurs : peindre un mur en 3D, une pièce en plan, motif importé et sens de pose', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await openSampleFlat(page);
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('renovaplan.autosave.v2')!));
  const cell = await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('renovaplan.autosave.v2')!);
    const m = (document.querySelector('svg.pl') as SVGSVGElement).getScreenCTM()!;
    const r = p.rooms.find((x: any) => x.name === 'Chambre');
    const xs = r.points.map((q: any) => q.x);
    const ys = r.points.map((q: any) => q.y);
    const q = new DOMPoint(Math.min(...xs) + 0.4, Math.max(...ys) - 0.5).matrixTransform(m);
    return { x: q.x, y: q.y };
  });
  await page.locator('.families button[title="Couleurs"]').click();
  await page.getByRole('tab', { name: 'Murs', exact: true }).click();
  await page.locator('button.tile', { hasText: 'Bleu canard' }).click();
  await page.mouse.click(cell.x, cell.y);
  await expect.poll(async () => (await read()).rooms.find((r: any) => r.name === 'Chambre').wall).toBe('paint:#3d6078');
  await expect(page.locator('svg.pl .cv').first()).toBeAttached();
  if (process.env.CAPTURES) await page.screenshot({ path: 'test-results/couleurs-plan.png' });
  await page.keyboard.press('Escape');

  // Un petit damier sert de photo de carrelage.
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFElEQVR4nGP4z8DwH4QZGP6DEQMAPeoG+gKb5EQAAAAASUVORK5CYII=';
  await page.getByRole('tab', { name: 'Sols', exact: true }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.locator('button.tile', { hasText: 'Mon motif' }).click();
  await (await chooser).setFiles({ name: 'damier.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await expect(page.locator('button.tile', { hasText: 'damier' })).toBeVisible();
  await page.mouse.click(cell.x, cell.y);
  await expect.poll(async () => (await read()).rooms.find((r: any) => r.name === 'Chambre').floorTexture).toBeTruthy();
  await page.keyboard.press('Escape');

  await page.locator('[aria-label="Affichage"]').getByRole('button', { name: '3D' }).click();
  await page.waitForTimeout(1200);
  await page.getByRole('tab', { name: 'Murs', exact: true }).click();
  await page.locator('button.tile', { hasText: 'Carreaux métro' }).click();
  const box = (await page.locator('.v3').boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.42, box.y + box.height * 0.2);
  // Balaye la maquette jusqu'à viser une face de mur.
  for (let i = 0; i < 14; i++) {
    await page.mouse.click(box.x + box.width * 0.42, box.y + box.height * (0.14 + i * 0.02));
    const p = await read();
    if (p.walls.some((w: any) => w.covers) || p.rooms.some((r: any) => Object.values(r.covers ?? {}).some((c: any) => c.key === 'metro'))) break;
  }
  const p = await read();
  expect(p.walls.some((w: any) => w.covers) || p.rooms.some((r: any) => Object.values(r.covers ?? {}).some((c: any) => c.key === 'metro'))).toBe(true);
  await page.keyboard.press('Escape');
  if (process.env.CAPTURES) await page.screenshot({ path: 'test-results/couleurs-3d.png' });

  await page.locator('header button[title="Pièces"]').click();
  await page.locator('aside .chip', { hasText: 'Pièce de vie' }).click();
  await page.getByRole('button', { name: 'Détails' }).click();
  await page.locator('aside').getByLabel(/Sens de pose/).fill('45');
  await page.locator('aside').getByLabel(/Sens de pose/).press('Tab');
  await expect.poll(async () => (await read()).rooms.find((r: any) => r.name === 'Pièce de vie').floorAngle).toBe(45);
  await page.locator('aside label', { hasText: 'Tous les murs' }).locator('select').selectOption({ label: 'Sauge' });
  await page.waitForTimeout(600);
  if (process.env.CAPTURES) await page.screenshot({ path: 'test-results/couleurs-piece.png' });
  expect(errors).toEqual([]);
});

test('toits : quatre formes, combles sous rampants, trémie et garde-corps', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await openSampleFlat(page);
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('renovaplan.autosave.v2')!));
  const shot = async (name: string) => {
    if (!process.env.CAPTURES) return;
    await page.waitForTimeout(900);
    await page.screenshot({ path: `test-results/${name}.png` });
  };
  await addAttic(page);
  await page.locator('[aria-label="Affichage"]').getByRole('button', { name: 'Les deux' }).click();
  await page.getByRole('tab', { name: 'Toits', exact: true }).click();
  await page.locator('button.tile', { hasText: 'Toit 4 pans' }).click();
  await expect.poll(async () => (await read()).roofs?.[0]?.kind).toBe('hip');
  expect((await read()).roofs[0].level).toBe('l1');
  await shot('toit-4-pans');

  await page.locator('button.tile', { hasText: 'Toit 2 pans' }).click();
  await expect.poll(async () => (await read()).roofs[0].kind).toBe('gable');
  expect((await read()).roofs).toHaveLength(1);
  const side = page.locator('aside');
  await side.getByLabel(/Pied du toit/).fill('0.9');
  await side.getByLabel(/Pied du toit/).press('Tab');
  await side.getByLabel(/^Pente/).fill('40');
  await side.getByLabel(/^Pente/).press('Tab');
  await expect.poll(async () => (await read()).roofs[0].base).toBe(0.9);
  // Limite des 1,80 m et trémie sur le plan des combles.
  await expect(page.locator('svg.pl .hr')).toHaveCount(1);
  await expect(page.locator('svg.pl .well')).toHaveCount(1);

  const spot = await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('renovaplan.autosave.v2')!);
    const m = (document.querySelector('svg.pl') as SVGSVGElement).getScreenCTM()!;
    const r = p.roofs[0];
    const q = new DOMPoint(r.x + r.w * 0.3, r.y + r.d * 0.22).matrixTransform(m);
    return { x: q.x, y: q.y };
  });
  const tile = (await page.locator('button.tile', { hasText: 'Fenêtre de toit' }).boundingBox())!;
  await page.mouse.move(tile.x + tile.width / 2, tile.y + tile.height / 2);
  await page.mouse.down();
  await page.mouse.move(spot.x, spot.y, { steps: 10 });
  await page.mouse.up();
  await expect.poll(async () => (await read()).items.some((x: any) => x.kind === 'roof-window')).toBe(true);
  await shot('toit-combles');
  for (const [name, file] of [['Extérieur', 'toit-exterieur'], ['Ce niveau', 'toit-niveau']]) {
    await page.getByRole('button', { name: 'Ce qui est affiché' }).click();
    await page.getByRole('button', { name, exact: true }).click();
    await page.getByRole('button', { name: 'Ce qui est affiché' }).click();
    await shot(file);
  }
  await page.getByRole('button', { name: 'Se promener' }).click();
  const v = (await page.locator('.v3').boundingBox())!;
  await page.mouse.move(v.x + 40, v.y + 150);
  await page.mouse.down();
  await page.mouse.move(v.x + 330, v.y + 190, { steps: 6 });
  await page.mouse.up();
  await shot('toit-visite');
  await page.locator('button.tile', { hasText: 'Toit monopente' }).click();
  await expect.poll(async () => (await read()).roofs[0].kind).toBe('shed');
  await shot('toit-monopente');
  await page.getByRole('tab', { name: 'Structure', exact: true }).click();
  await expect(page.locator('button.tile', { hasText: 'Poutre' })).toBeVisible();
  await shot('toit-structure');
  expect(errors).toEqual([]);
});

test('planches : élévations, façades, coupes et PDF à l’échelle', async ({ page }, info) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await openSampleFlat(page);
  await page.locator('header [aria-label="Menu"]').click();
  await page.getByRole('button', { name: 'Plans à l’échelle' }).click();
  const dialog = page.locator('dialog.sheets');
  await expect(dialog.locator('.pages')).toHaveAttribute('aria-busy', 'false', { timeout: 60_000 });
  const pages = dialog.locator('.page > svg');
  expect(await pages.count()).toBeGreaterThan(4);
  if (process.env.CAPTURES) for (let i = 0; i < (await pages.count()); i++) await pages.nth(i).screenshot({ path: info.outputPath(`planche-${i}.png`) });
  const wait = page.waitForEvent('download', { timeout: 60_000 });
  await dialog.getByRole('button', { name: 'Enregistrer en PDF' }).click();
  const file = await (await wait).path();
  const pdf = await readFile(file);
  if (process.env.CAPTURES) await (await wait).saveAs(info.outputPath('planches.pdf'));
  // A3 paysage : 420 × 297 mm, soit 1190,55 × 841,89 points.
  expect(pdf.toString('latin1')).toMatch(/MediaBox \[0 0 1190\.5\d* 841\.8\d*\]/);
  await dialog.getByRole('button', { name: 'Fermer' }).click();
  await expect(dialog).toBeHidden();
  expect(errors).toEqual([]);
});

test('planches : maison à combles, façades et coupes avec toit', async ({ page }, info) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await openSampleFlat(page);
  await addAttic(page);
  await page.getByRole('tab', { name: 'Toits', exact: true }).click();
  await page.locator('button.tile', { hasText: 'Toit 2 pans' }).click();
  await page.locator('header [aria-label="Menu"]').click();
  await page.getByRole('button', { name: 'Plans à l’échelle' }).click();
  const dialog = page.locator('dialog.sheets');
  for (const name of ['Avant travaux', 'Après travaux']) await dialog.getByLabel(name).uncheck();
  await expect(dialog.locator('.pages')).toHaveAttribute('aria-busy', 'false', { timeout: 60_000 });
  const captions = dialog.locator('figcaption');
  await expect(captions.filter({ hasText: 'Façades' }).first()).toBeVisible();
  await expect(captions.filter({ hasText: 'Coupes' }).first()).toBeVisible();
  if (process.env.CAPTURES) for (let i = 0; i < (await captions.count()); i++) await dialog.locator('.page > svg').nth(i).screenshot({ path: info.outputPath(`maison-${i}.png`) });
  expect(errors).toEqual([]);
});

async function importFile(page: Page, file: { name: string; buffer: Buffer }) {
  const chooser = page.waitForEvent('filechooser');
  await page.locator('header [aria-label="Menu"]').click();
  await page.getByRole('button', { name: 'Importer un fichier' }).click();
  await (await chooser).setFiles({ mimeType: 'application/octet-stream', ...file });
}
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('renovaplan.autosave.v2') ?? '{}'));

test('échanges : Sweet Home 3D, DXF, puis la maison en GLB reposée comme objet', async ({ page }, info) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await importFile(page, { name: 'Studio.sh3d', buffer: Buffer.from(tinySh3d()) });
  await expect(page.locator('.toast')).toContainText('4 murs, 1 pièces, 2 meubles');
  const p = await saved(page);
  expect([p.name, p.openings.length, p.models.length]).toEqual(['Studio', 1, 1]);
  expect(p.items.find((i: any) => i.model).label).toBe('Totem');

  const get = async (name: string) => {
    const wait = page.waitForEvent('download', { timeout: 40_000 });
    await page.locator('header [aria-label="Menu"]').click();
    await page.getByRole('button', { name }).click();
    return readFile(await (await wait).path());
  };
  const dxf = (await get('Exporter en DXF')).toString('latin1');
  expect(dxf).toContain('MURS EXISTANTS');
  expect(dxf.trimEnd().endsWith('EOF')).toBe(true);
  const glb = await get('Exporter la 3D en GLB');
  expect(glb.toString('latin1', 0, 4)).toBe('glTF');
  expect(glb.readUInt32LE(8)).toBe(glb.length);

  await importFile(page, { name: 'maquette.glb', buffer: glb });
  const box = (await page.locator('svg.pl').boundingBox())!;
  await expect.poll(async () => (await saved(page)).models.length).toBe(2);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 3, { steps: 4 });
  // La maquette recouvre les murs : Alt force la pose.
  await page.keyboard.down('Alt');
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 3);
  await page.keyboard.up('Alt');
  await expect.poll(async () => (await saved(page)).items.length).toBe(3);
  await page.keyboard.press('Escape');
  const { models } = await saved(page);
  // La maison fait 5,2 × 4,2 m hors tout, murs compris.
  expect(models[1].w).toBeCloseTo(5.2, 0);
  expect(models[1].d).toBeCloseTo(4.2, 0);
  await page.getByRole('button', { name: 'Meubles', exact: true }).click();
  await page.getByRole('tab', { name: 'Mes meubles' }).click();
  await expect(page.locator('button.tile', { hasText: 'maquette' }).locator('img')).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'Les deux' }).click();
  if (process.env.CAPTURES) { await page.waitForTimeout(1500); await page.screenshot({ path: info.outputPath('objets.png') }); }
  await page.getByRole('button', { name: 'Retirer de Mes meubles : maquette' }).click();
  await expect.poll(async () => (await saved(page)).items.length).toBe(2);
  expect(errors).toEqual([]);
});

test('échanges : plan PDF posé à son échelle', async ({ page }, info) => {
  const errors = watchErrors(page);
  await page.goto('/');
  const pdf = new jsPDF({ orientation: 'landscape', format: 'a4' });
  pdf.text('Page de garde', 20, 20);
  pdf.addPage('a4', 'landscape');
  pdf.setLineWidth(3).rect(40, 40, 200, 120);
  pdf.text('Rez-de-chaussée, échelle 1/50', 40, 180);
  await importFile(page, { name: 'plan.pdf', buffer: Buffer.from(pdf.output('arraybuffer')) });
  const dialog = page.getByRole('dialog', { name: 'Importer un plan PDF' });
  await expect(dialog).toContainText('Page 1 / 2', { timeout: 20_000 });
  await expect(dialog.getByRole('combobox')).toHaveValue('0');
  await dialog.getByRole('button', { name: 'Page suivante' }).click();
  await expect(dialog.getByRole('img', { name: 'Page 2' })).toBeVisible();
  // 297 mm à 1:50 font 14,85 m.
  await expect(dialog.locator('select option:checked')).toHaveText('1:50');
  await expect(dialog).toContainText(/14,[89] m × 10,5 m/);
  if (process.env.CAPTURES) await page.screenshot({ path: info.outputPath('pdf.png') });
  await dialog.getByRole('button', { name: 'Poser sous le plan' }).click();
  await expect(dialog).toBeHidden();
  const { underlays } = await saved(page);
  expect(underlays[0].width).toBeCloseTo(14.85, 2);
  if (process.env.CAPTURES) { await page.waitForTimeout(400); await page.screenshot({ path: info.outputPath('pdf-pose.png') }); }
  expect(errors).toEqual([]);
});

test('soir : lampe réglée, angle gardé, photo retrouvée et image 4K', async ({ page }, info) => {
  test.setTimeout(120_000);
  const errors = watchErrors(page);
  await page.goto('/');
  await openSampleFlat(page);
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('renovaplan.autosave.v2') ?? 'null')?.rooms.length)).toBeGreaterThan(2);
  await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('renovaplan.autosave.v2')!);
    p.items = p.rooms.slice(0, 2).map((r: any, i: number) => {
      const mid = (k: 'x' | 'y') => (Math.min(...r.points.map((q: any) => q[k])) + Math.max(...r.points.map((q: any) => q[k]))) / 2;
      return { id: `lampe${i}`, level: r.level, kind: 'elec-plafonnier', x: mid('x'), y: mid('y'), w: 0.3, d: 0.3, h: 0.08, elevation: 2.42, rotation: 0, status: 'existing' };
    });
    localStorage.setItem('renovaplan.autosave.v2', JSON.stringify(p));
  });
  await page.reload();
  await page.keyboard.press('1');
  await page.locator('.tools [aria-label="Soleil"]').click();
  const pilot = page.locator('.pilot');
  await pilot.getByRole('button', { name: 'Nuit', exact: true }).click();
  await expect(pilot).toContainText('2 lampes allumées');

  // Le même état que l'application : le module servi à la page est partagé.
  const state = '/src/lib/state/app.svelte.ts';
  const inspector = page.locator('aside');
  await page.evaluate(async (m) => {
    const { app } = await import(m);
    app.select([{ kind: 'item', id: 'lampe0' }]);
    app.panel = 'props';
  }, state);
  await inspector.getByRole('button', { name: 'Froide' }).click();
  await inspector.getByLabel('Allumée le soir').uncheck();
  await expect(pilot).toContainText('1 lampe allumée');
  if (process.env.CAPTURES) await page.screenshot({ path: info.outputPath('lampe.png') });
  await inspector.getByLabel('Allumée le soir').check();

  // Un angle gardé ramène la caméra, l'heure et la phase.
  const kept = await page.evaluate(async (m) => {
    const { app } = await import(m);
    app.keepView();
    const v = app.project.views[0];
    app.hour = 9;
    app.setPhase('before');
    app.mode3d = 'exterior';
    return { eye: v.eye, night: v.night, thumb: v.thumb.length };
  }, state);
  expect(kept.night).toBe(true);
  expect(kept.thumb).toBeGreaterThan(2000);
  await page.waitForTimeout(500);
  await page.evaluate(async (m) => {
    const { app } = await import(m);
    app.openView(app.project.views[0]);
  }, state);
  await expect.poll(() => page.evaluate(async (m) => {
    const { app } = await import(m);
    const gap = app.camera.pose().eye.map((x: number, i: number) => Math.abs(x - app.project.views[0].eye[i]));
    return app.night && app.phase === 'after' && Math.max(...gap) < 0.02;
  }, state)).toBe(true);

  // Pellicule : l'angle gardé s'y range, se renomme et se rouvre.
  await page.getByRole('button', { name: 'Vues et photos' }).click();
  const film = page.locator('.film');
  await film.getByRole('button', { name: 'Garder cette vue' }).click();
  await expect(film.locator('.view')).toHaveCount(2);
  await film.getByLabel('Nom de la vue').fill('Salon le soir');
  await film.getByLabel('Nom de la vue').press('Enter');
  await film.locator('.view .shot').first().click();
  await expect(film.locator('.view').nth(1)).toContainText('Salon le soir');

  // Rideau : l'état d'avant suit la même caméra, et la poignée se déplace.
  await page.getByRole('button', { name: 'Comparer' }).click();
  const grip = page.getByRole('slider', { name: 'Rideau Avant / Après' });
  await expect(grip).toHaveAttribute('aria-valuenow', '50');
  const line = (await grip.boundingBox())!;
  await page.mouse.move(line.x + 22, line.y + line.height * 0.46);
  await page.mouse.down();
  await page.mouse.move(line.x - 178, line.y + line.height * 0.46, { steps: 5 });
  await page.mouse.up();
  expect(Number(await grip.getAttribute('aria-valuenow'))).toBeLessThan(45);
  await page.waitForTimeout(800);
  if (process.env.CAPTURES) {
    await page.screenshot({ path: info.outputPath('comparer.png') });
    await pilot.getByRole('button', { name: 'Midi', exact: true }).click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: info.outputPath('comparer-jour.png') });
    const both = page.waitForEvent('download', { timeout: 60_000 });
    await page.locator('header [aria-label="Menu"]').click();
    await page.getByRole('button', { name: 'Exporter une image 3D' }).click();
    await (await both).saveAs(info.outputPath('comparer4k.png'));
  }
  await page.locator('.phases').getByRole('button', { name: 'Après' }).click();
  await expect(grip).toHaveCount(0);

  // La photo reste hors de la sauvegarde automatique, et revient après un redémarrage.
  const shot = await page.screenshot();
  const chooser = page.waitForEvent('filechooser');
  await film.getByRole('button', { name: 'Ajouter une photo' }).click();
  await (await chooser).setFiles([{ name: 'cloison.png', mimeType: 'image/png', buffer: shot }]);
  const photo = page.getByRole('dialog', { name: 'Photo de chantier' });
  await photo.getByLabel('Note').fill('Rail à reprendre');
  await photo.getByLabel('Note').blur();
  if (process.env.CAPTURES) await page.screenshot({ path: info.outputPath('photo.png') });
  await photo.getByRole('button', { name: 'Épingler sur le plan' }).click();
  await page.keyboard.press('2');
  const plan = (await page.locator('.plan').first().boundingBox())!;
  await page.mouse.click(plan.x + plan.width * 0.42, plan.y + plan.height * 0.45);
  await expect(page.locator('.pin')).toHaveCount(1);
  if (process.env.CAPTURES) await page.screenshot({ path: info.outputPath('pastille.png') });
  await page.locator('.pin').click();
  await expect(photo.getByLabel('Note')).toHaveValue('Rail à reprendre');
  await photo.getByRole('button', { name: 'Fermer' }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('renovaplan.autosave.v2')!).photos[0].src)).toBeUndefined();
  await page.reload();
  await expect.poll(() => page.evaluate(async (m) => {
    const { app } = await import(m);
    return app.pictures[app.project.photos?.[0]?.id]?.startsWith('data:image/jpeg') ?? false;
  }, state)).toBe(true);

  await page.keyboard.press('1');
  await expect(page.locator('.v3 canvas')).toBeVisible();
  const download = page.waitForEvent('download', { timeout: 60_000 });
  await page.locator('header [aria-label="Menu"]').click();
  await page.getByRole('button', { name: 'Exporter une image 3D' }).click();
  const png = await readFile((await (await download).path())!);
  expect(png.readUInt32BE(16)).toBe(3840);
  if (process.env.CAPTURES) await (await download).saveAs(info.outputPath('image4k.png'));
  expect(errors).toEqual([]);
});

test('cotes : pieds et pouces lus et tapés', async ({ page }, info) => {
  const errors = watchErrors(page);
  await page.goto('/?demo=1');
  await page.keyboard.press('2');
  const state = '/src/lib/state/app.svelte.ts';
  await page.locator('header [aria-label="Menu"]').click();
  await page.getByRole('button', { name: 'Réglages' }).click();
  await page.locator('aside').getByLabel('Cotes en').selectOption('ft');
  const wall = await page.evaluate(async (m) => {
    const { app } = await import(m);
    const w = app.project.walls[0];
    app.select([{ kind: 'wall', id: w.id }]);
    return { id: w.id, height: w.height };
  }, state);
  const height = page.locator('aside label', { hasText: 'Hauteur' }).locator('input').first();
  await expect(height).toHaveValue(/^\d+' \d+½?"$/);
  // Passer dans le champ sans rien changer garde la mesure exacte.
  const read = () => page.evaluate(async ([m, id]) => (await import(m)).app.project.walls.find((w: { id: string }) => w.id === id).height, [state, wall.id]);
  await height.focus();
  await height.blur();
  expect(await read()).toBe(wall.height);
  await height.fill(`8' 6`);
  await height.press('Enter');
  await expect.poll(read).toBeCloseTo(2.5908, 4);
  await expect(height).toHaveValue(`8' 6"`);
  await page.getByRole('button', { name: 'Ce qui est affiché' }).click();
  await page.getByLabel('Cotes', { exact: true }).check();
  await page.getByRole('button', { name: 'Ce qui est affiché' }).click();
  await expect(page.locator('svg.pl')).toContainText(/\d+' \d+½?"/);
  if (process.env.CAPTURES) await page.screenshot({ path: info.outputPath('pieds.png') });
  expect(errors).toEqual([]);
});

test('réseaux : contrôle électrique, tableau et tracé de l’eau', async ({ page }, info) => {
  const errors = watchErrors(page);
  await page.goto('/?demo=1');
  await page.keyboard.press('2');
  const state = '/src/lib/state/app.svelte.ts';
  await page.evaluate(async (m) => {
    const { app } = await import(m);
    const { addItem } = await import('/src/lib/model/ops.ts');
    const bath = app.project.rooms.find((r: { name: string }) => /bain/i.test(r.name))!;
    const kitchen = app.project.rooms.find((r: { name: string }) => /cuisine/i.test(r.name))!;
    const xs = bath.points.map((q: { x: number }) => q.x);
    const ys = bath.points.map((q: { y: number }) => q.y);
    const bx = Math.min(...xs);
    const by = Math.min(...ys);
    const kxs = kitchen.points.map((q: { x: number }) => q.x);
    const kys = kitchen.points.map((q: { y: number }) => q.y);
    const kx = Math.min(...kxs);
    const ky = Math.min(...kys);
    app.commit((p: unknown) => {
      const proj = p as { items: Array<Record<string, unknown>> };
      const put = (kind: string, x: number, y: number, extra: Record<string, unknown> = {}) => {
        const it = addItem(proj as never, 'l0', kind, x, y);
        Object.assign(it, { x, y, rotation: 0 }, extra);
      };
      // Équipements d'eau et une prise trop proche de la douche/baignoire.
      put('eau-arrivee', kx + 0.3, ky + 0.3);
      put('eau-chute', bx + 0.2, by + 0.2);
      put('ballon-200', kx + 0.8, ky + 0.4);
      put('elec-inter', kx + 0.2, ky + 1.0);
      put('elec-plafonnier', kx + 1.5, ky + 1.5);
      put('elec-prise-double', kx + 1.0, ky + 0.05);
      put('cui-plaque-ind-4f-60', kx + 2.0, ky + 0.4);
      const tub = proj.items.find((i) => i.kind === 'bathtub' || i.kind === 'shower') as { x: number; y: number } | undefined;
      if (tub) put('elec-prise-ip44', tub.x + 0.35, tub.y + 0.15);
      else {
        put('bathtub', bx + 1.0, by + 0.5);
        put('elec-prise-ip44', bx + 1.35, by + 0.6);
      }
      put('elec-spot', bx + 1.0, by + 1.0);
      put('elec-inter', bx + 0.2, by + 1.0);
    });
  }, state);

  await page.getByRole('button', { name: 'Réseaux' }).click();
  const side = page.locator('aside.side');
  await expect(side.locator('h2')).toHaveText('Réseaux');
  await expect(side.locator('.alert').first()).toBeVisible();
  await expect(side.locator('.ln .add').first()).toBeVisible();
  await expect(page.locator('svg.pl .nw-elec').first()).toBeVisible();

  // Poser depuis la liste lance le placement, puis Échap annule.
  await side.locator('.ln .add').first().click();
  await page.keyboard.press('Escape');

  // Cliquer un disjoncteur affiche son détail et surligne ses éléments sur le plan.
  await side.locator('.din .br').first().click();
  await expect(side.locator('.circuit-info')).toBeVisible();
  await expect(page.locator('svg.pl .nw-focus').first()).toBeVisible();
  if (process.env.CAPTURES) await page.screenshot({ path: info.outputPath('reseaux-elec.png') });

  // Onglet Eau : longueurs estimées et tuyaux visibles sur le plan.
  await side.getByRole('tab', { name: 'Eau' }).click();
  await expect(side).toContainText('Longueurs estimées');
  await expect(page.locator('svg.pl .nw-cold').first()).toBeVisible();
  await expect(page.locator('svg.pl .nw-hot').first()).toBeVisible();
  await expect(page.locator('svg.pl .nw-waste').first()).toBeVisible();
  if (process.env.CAPTURES) await page.screenshot({ path: info.outputPath('reseaux-eau.png') });
  expect(errors).toEqual([]);
});
