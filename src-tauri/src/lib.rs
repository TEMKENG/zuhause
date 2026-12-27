#[cfg(windows)]
fn start_local(app: &mut tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    use std::{
        io::{BufRead, BufReader},
        os::windows::process::CommandExt,
        process::{Command, Stdio},
    };
    use tauri::{webview::Cookie, Manager};

    let runtime = app.path().resource_dir()?.join("runtime");
    let data = app.path().app_local_data_dir()?.join("Haushalt");
    let window = app.get_webview_window("main").ok_or("Fenster fehlt")?;
    let mut child = Command::new(runtime.join("python.exe"))
        .current_dir(&runtime)
        .args(["-I", "-B", "desktop.py"])
        .env("ZUHAUSE_DATA_DIR", data)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .creation_flags(0x08000000)
        .spawn()?;
    // Closing the parent releases this pipe and stops the server, including after a crash.
    app.manage(child.stdin.take().ok_or("Startkanal fehlt")?);
    let output = child.stdout.take().ok_or("Antwortkanal fehlt")?;
    // WebView2 cookie operations must not block the UI thread.
    std::thread::spawn(move || {
        let start = || -> Result<(), Box<dyn std::error::Error>> {
            let mut session = String::new();
            BufReader::new(output).read_line(&mut session)?;
            let session = session.trim();
            if session.len() != 108 || !session.bytes().all(|c| c.is_ascii_hexdigit() || c == b'.')
            {
                return Err("Keine lokale Sitzung".into());
            }
            window.set_cookie(
                Cookie::build(("zuhause", session.to_owned()))
                    .domain("127.0.0.1")
                    .path("/")
                    .http_only(true)
                    .build(),
            )?;
            window.navigate("http://127.0.0.1:18765/".parse()?)?;
            Ok(())
        };
        if start().is_err() {
            let _ = window.eval("document.body.innerText='Lokaler Start fehlgeschlagen. Prüfe, ob Zuhause bereits geöffnet ist oder Port 18765 belegt ist.'");
        }
        let _ = child.wait();
    });
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();
    #[cfg(windows)]
    let builder = builder.setup(start_local);
    builder
        .run(tauri::generate_context!())
        .expect("Zuhause konnte nicht starten");
}
