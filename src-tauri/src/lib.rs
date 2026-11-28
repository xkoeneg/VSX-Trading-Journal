//! VSX Trading Journal for Windows.
//!
//! The app is a window around the journal website (the same one that runs on Vercel), so a
//! deploy updates the app too. What the website cannot do by itself lives here: the small chart
//! window that can stay on top of TradingView, and the key combination that shows or hides it.

use std::time::Duration;

use tauri::{
    AppHandle, Manager, Url, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent,
};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

/// Label of the small chart window.
const TRAY: &str = "tray";

/// Shows or hides the chart window from anywhere in Windows: Ctrl + Alt + T.
fn tray_shortcut() -> Shortcut {
    Shortcut::new(Some(Modifiers::CONTROL | Modifiers::ALT), Code::KeyT)
}

/// The address of the chart window's page, on the same site the main window shows.
fn tray_url(app: &AppHandle, trade_id: Option<&str>) -> Result<Url, String> {
    let main = app
        .get_webview_window("main")
        .ok_or_else(|| "the main window is not open".to_string())?;
    let mut url = main.url().map_err(|e| e.to_string())?;
    url.set_path("/tray");
    url.set_query(None);
    url.set_fragment(None);
    if let Some(id) = trade_id {
        url.query_pairs_mut().append_pair("trade", id);
    }
    Ok(url)
}

/// Opens the chart window (or brings it to the front); with a trade it shows that trade.
fn show_tray(app: &AppHandle, trade_id: Option<&str>) -> Result<(), String> {
    let url = tray_url(app, trade_id)?;
    if let Some(window) = app.get_webview_window(TRAY) {
        if trade_id.is_some() {
            window.navigate(url).map_err(|e| e.to_string())?;
        }
        window.show().map_err(|e| e.to_string())?;
        window.set_focus().map_err(|e| e.to_string())?;
        return Ok(());
    }
    WebviewWindowBuilder::new(app, TRAY, WebviewUrl::External(url))
        .title("VSX Charts")
        .inner_size(360.0, 600.0)
        // Small enough for the mini card (one row under the title strip).
        .min_inner_size(240.0, 84.0)
        // Only the card: the page draws its own thin top strip (drag, pin, close).
        .decorations(false)
        .always_on_top(true)
        // See-through around the round card, which draws its own shadow (a system shadow would
        // be a square one around the whole window).
        .transparent(true)
        .shadow(false)
        .build()
        .map_err(|e| e.to_string())?;
    Ok(())
}

/// Opens the chart window, for a trade when the journal says which one.
// `async` on purpose: building a window inside a plain command can freeze Windows.
#[tauri::command]
async fn open_tray(app: AppHandle, trade_id: Option<String>) -> Result<(), String> {
    show_tray(&app, trade_id.as_deref())
}

/// Turns "always on top" on or off for the window that asked.
#[tauri::command]
fn window_set_pinned(window: WebviewWindow, pinned: bool) -> Result<(), String> {
    window.set_always_on_top(pinned).map_err(|e| e.to_string())
}

/// Whether the window that asked is on top of the other windows.
#[tauri::command]
fn window_is_pinned(window: WebviewWindow) -> Result<bool, String> {
    window.is_always_on_top().map_err(|e| e.to_string())
}

/// Closes the window that asked.
#[tauri::command]
fn window_close(window: WebviewWindow) -> Result<(), String> {
    window.close().map_err(|e| e.to_string())
}

/// Minimizes the window that asked.
#[tauri::command]
fn window_minimize(window: WebviewWindow) -> Result<(), String> {
    window.minimize().map_err(|e| e.to_string())
}

/// Resizes the window that asked (the chart window's small / big card button).
#[tauri::command]
fn window_set_size(window: WebviewWindow, width: f64, height: f64) -> Result<(), String> {
    window
        .set_size(tauri::LogicalSize::new(width, height))
        .map_err(|e| e.to_string())
}

/// Maximizes the window that asked, or brings it back to its size when it already is.
#[tauri::command]
fn window_toggle_maximize(window: WebviewWindow) -> Result<(), String> {
    let result = if window.is_maximized().map_err(|e| e.to_string())? {
        window.unmaximize()
    } else {
        window.maximize()
    };
    result.map_err(|e| e.to_string())
}

/// Whether the window that asked is maximized (the page shows "restore" instead of "maximize").
#[tauri::command]
fn window_is_maximized(window: WebviewWindow) -> Result<bool, String> {
    window.is_maximized().map_err(|e| e.to_string())
}

/// Starts moving the window that asked (the page calls it when its top strip is pressed).
#[tauri::command]
fn window_drag(window: WebviewWindow) -> Result<(), String> {
    window.start_dragging().map_err(|e| e.to_string())
}

/// The biggest snapshot picture the app will take (a chart picture is well under 1 MB).
const MAX_SNAPSHOT_BYTES: usize = 15 * 1024 * 1024;

/// Only TradingView's own snapshot pictures may be downloaded through this command.
fn snapshot_url_allowed(url: &Url) -> bool {
    url.scheme() == "https"
        && url.host_str() == Some("s3.tradingview.com")
        && url.path().starts_with("/snapshots/")
        && url.path().ends_with(".png")
}

/// Downloads a TradingView snapshot picture. The link TradingView's Alt+S puts on the clipboard
/// points to one, and the website itself cannot read it (the browser's cross-site rule), so the
/// app does. The picture goes back to the page as raw bytes.
#[tauri::command]
async fn fetch_snapshot(url: String) -> Result<tauri::ipc::Response, String> {
    let url = Url::parse(&url).map_err(|_| "that is not a link".to_string())?;
    if !snapshot_url_allowed(&url) {
        return Err("only TradingView snapshot pictures can be downloaded".to_string());
    }
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(20))
        // A redirect could lead somewhere that is not TradingView's picture store.
        .redirect(reqwest::redirect::Policy::none())
        .build()
        .map_err(|e| e.to_string())?;
    let response = client.get(url).send().await.map_err(|e| e.to_string())?;
    if !response.status().is_success() {
        return Err(format!("TradingView answered {}", response.status()));
    }
    let bytes = response.bytes().await.map_err(|e| e.to_string())?;
    if bytes.len() > MAX_SNAPSHOT_BYTES {
        return Err("that picture is too big".to_string());
    }
    Ok(tauri::ipc::Response::new(bytes.to_vec()))
}

/// Gives the journal window its own minimize / maximize / close buttons and a draggable top.
/// The window has no Windows title bar; `window_frame.js` is added to every page it shows.
fn window_frame_plugin<R: tauri::Runtime>() -> tauri::plugin::TauriPlugin<R> {
    tauri::plugin::Builder::new("window-frame")
        .js_init_script(include_str!("window_frame.js").to_string())
        .build()
}

pub fn run() {
    tauri::Builder::default()
        .plugin(window_frame_plugin())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, shortcut, event| {
                    if event.state() != ShortcutState::Pressed || shortcut != &tray_shortcut() {
                        return;
                    }
                    let app = app.clone();
                    // Off the key handler's thread, so creating a window cannot block it.
                    tauri::async_runtime::spawn(async move {
                        match app.get_webview_window(TRAY) {
                            Some(window) => {
                                let _ = window.close();
                            }
                            None => {
                                if let Err(error) = show_tray(&app, None) {
                                    eprintln!("could not open the chart window: {error}");
                                }
                            }
                        }
                    });
                })
                .build(),
        )
        .setup(|app| {
            // Another program may already own the key combination: that is not worth a crash.
            if let Err(error) = app.global_shortcut().register(tray_shortcut()) {
                eprintln!("could not register Ctrl+Alt+T: {error}");
            }
            Ok(())
        })
        .on_window_event(|window, event| {
            // Closing the journal closes the whole app, the chart window too.
            if window.label() == "main" {
                if let WindowEvent::CloseRequested { .. } = event {
                    window.app_handle().exit(0);
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            open_tray,
            window_set_pinned,
            window_is_pinned,
            window_close,
            window_drag,
            window_minimize,
            window_set_size,
            window_toggle_maximize,
            window_is_maximized,
            fetch_snapshot
        ])
        .run(tauri::generate_context!())
        .expect("error while running the VSX Trading Journal app");
}

#[cfg(test)]
mod tests {
    use super::*;

    fn allowed(url: &str) -> bool {
        snapshot_url_allowed(&Url::parse(url).unwrap())
    }

    #[test]
    fn allows_a_tradingview_snapshot_picture() {
        assert!(allowed(
            "https://s3.tradingview.com/snapshots/e/Ej3z4WAE.png"
        ));
    }

    #[test]
    fn refuses_anything_else() {
        assert!(!allowed(
            "http://s3.tradingview.com/snapshots/e/Ej3z4WAE.png"
        ));
        assert!(!allowed("https://example.com/snapshots/e/Ej3z4WAE.png"));
        assert!(!allowed(
            "https://s3.tradingview.com.evil.com/snapshots/e/a.png"
        ));
        assert!(!allowed("https://s3.tradingview.com/other/e/Ej3z4WAE.png"));
        assert!(!allowed(
            "https://s3.tradingview.com/snapshots/e/Ej3z4WAE.html"
        ));
        assert!(!allowed("https://www.tradingview.com/x/Ej3z4WAE/"));
    }
}
