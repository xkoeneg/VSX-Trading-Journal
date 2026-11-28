fn main() {
    // The site (the journal on Vercel) may call these commands, so they are listed here and
    // allowed by name in capabilities/site.json (nothing else of the app is open to it).
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "open_tray",
            "window_set_pinned",
            "window_is_pinned",
            "window_close",
            "window_drag",
            "fetch_snapshot",
            "window_minimize",
            "window_set_size",
            "window_toggle_maximize",
            "window_is_maximized",
        ]),
    ))
    .expect("failed to run the Tauri build step");
}
