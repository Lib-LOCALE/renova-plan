import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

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
  await expect(news).toContainText('Le soleil sur votre terrain');
  await expect(news.getByRole('button', { name: 'Précédent' })).toBeDisabled();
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
