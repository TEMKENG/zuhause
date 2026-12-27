"""Assemble the Windows runtime exclusively from project sources and CPython."""
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path


def prepare(root, dest):
    base = Path(sys.base_prefix)
    dest.mkdir(exist_ok=True)
    tag = f"python{sys.version_info.major}{sys.version_info.minor}"
    for name in ["python.exe", tag + ".dll", "python3.dll", "LICENSE.txt"]:
        shutil.copy2(base / name, dest)
    for dll in base.glob("vcruntime*.dll"):
        shutil.copy2(dll, dest)
    for lib in (base / "DLLs").iterdir():
        if lib.suffix in (".dll", ".pyd") and not lib.name.startswith(("tk", "_tk", "tcl", "_test")):
            shutil.copy2(lib, dest)
    with zipfile.ZipFile(dest / (tag + ".zip"), "w", zipfile.ZIP_DEFLATED) as archive:
        for folder in (base / "Lib").iterdir():
            if folder.name in {"site-packages", "test", "idlelib", "tkinter", "ensurepip", "__pycache__"}:
                continue
            for path in (folder.rglob("*.py") if folder.is_dir() else [folder]):
                if path.suffix == ".py":
                    archive.write(path, path.relative_to(base / "Lib"))
    (dest / (tag + "._pth")).write_text(tag + ".zip\n.\n", encoding="ascii")
    files = subprocess.check_output(["git", "ls-files", "-z", "--", "backend/*.py", "static", "server.py", "index.html"], cwd=root)
    for name in files.decode().strip("\0").split("\0"):
        out = dest / name
        out.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(root / name, out)
    shutil.copy2(root / "scripts/desktop.py", dest)
    subprocess.run(["powershell.exe", "-NoProfile", "-NonInteractive", "-File", str(root / "scripts/installer_logo.ps1")], check=True)
