#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod update;

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(update::Pending::default())
        .invoke_handler(tauri::generate_handler![
            update::download_update,
            update::install_update
        ])
        .run(tauri::generate_context!())
        .expect("impossible de démarrer RenovaPlan");
}
