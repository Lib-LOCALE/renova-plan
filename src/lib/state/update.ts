import { invoke } from '@tauri-apps/api/core';
import { app } from './app.svelte';
import { editor } from './editor.svelte';
import { t } from './i18n.svelte';
import { isTauri } from './platform';

const NOTICE = 1500;
/** Dès que le travail a commencé, on ne redémarre plus l'application. */
const working = () => app.dirty || app.past.length > 0 || !!editor.placing || editor.busy || !!app.dialog;

/** Au lancement : télécharge la dernière version en arrière-plan, l'installe et redémarre. */
export async function updateAtLaunch() {
  if (!isTauri()) return;
  let version: string | null;
  try {
    version = await invoke<string | null>('download_update');
  } catch (e) {
    // Hors ligne ou GitHub indisponible : l'application reste utilisable, on réessaiera au prochain lancement.
    console.info('Mise à jour non vérifiée', e);
    return;
  }
  if (!version) return;
  const name = `${t('Mise à jour')} ${version}`;
  const later = () => app.notify(`${name} · ${t('elle s’installera au prochain lancement')}`);
  if (working()) return later();
  app.notify(`${name} · ${t('l’application redémarre')}`);
  await new Promise((done) => setTimeout(done, NOTICE));
  if (working()) return later();
  try {
    await invoke('install_update');
  } catch (e) {
    app.notify(`${t('Mise à jour impossible')} : ${e}`, 'err');
  }
}
