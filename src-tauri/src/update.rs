use std::{sync::Mutex, time::Duration};
use tauri::{AppHandle, State};
use tauri_plugin_updater::{Update, UpdaterExt};

/// Mise à jour téléchargée et vérifiée, prête à être installée.
#[derive(Default)]
pub struct Pending(Mutex<Option<(Update, Vec<u8>)>>);

/// Télécharge la dernière version publiée si elle est plus récente, et renvoie son numéro.
#[tauri::command]
pub async fn download_update(
    app: AppHandle,
    pending: State<'_, Pending>,
) -> Result<Option<String>, String> {
    if cfg!(debug_assertions) {
        return Ok(None);
    }
    if let Some((ref existing, _)) = *pending.0.lock().map_err(|e| e.to_string())? {
        return Ok(Some(existing.version.clone()));
    }
    let updater = app
        .updater_builder()
        .timeout(Duration::from_secs(15))
        .build()
        .map_err(|e| e.to_string())?;
    let Some(update) = updater.check().await.map_err(|e| e.to_string())? else {
        return Ok(None);
    };
    // La signature est contrôlée ici : un fichier altéré est refusé.
    let bytes = update
        .download(|_, _| {}, || {})
        .await
        .map_err(|e| e.to_string())?;
    let version = update.version.clone();
    *pending.0.lock().map_err(|e| e.to_string())? = Some((update, bytes));
    Ok(Some(version))
}

/// Installe la version téléchargée puis relance l'application.
#[tauri::command]
pub fn install_update(app: AppHandle, pending: State<'_, Pending>) -> Result<(), String> {
    let ready = pending.0.lock().map_err(|e| e.to_string())?.take();
    let Some((update, bytes)) = ready else {
        return Ok(());
    };
    // Sous Windows, l'installeur ferme l'application et la rouvre lui-même.
    update.install(bytes).map_err(|e| e.to_string())?;
    app.restart()
}
