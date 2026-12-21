"""Generer og kontroller en lokal utgave av Kirkereisen uten å endre appen."""

from argparse import ArgumentParser
from pathlib import Path
import os
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent


def locate_blender():
    installed = shutil.which("blender")
    if installed:
        return installed
    roots = [Path("/Applications"), Path.home() / "Applications"]
    paths = [p / "Blender.app/Contents/MacOS/Blender" for p in roots]
    windows = Path(os.environ.get("ProgramFiles", "C:/Program Files"))
    paths += sorted(
        windows.glob("Blender Foundation/Blender */blender.exe"), reverse=True
    )
    return next((str(p) for p in paths if p.is_file()), None)


def run(*args):
    subprocess.run(args, cwd=ROOT, check=True)


def model(exe, script, name, suffix=".glb"):
    if not exe:
        sys.exit("Fant ingen Blender. Bruk --blender med full sti til programmet.")
    with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
        run(
            exe,
            "--background",
            "--factory-startup",
            "--python-exit-code",
            "1",
            "--python",
            str(ROOT / "blender" / script),
            "--",
            tmp,
        )
        asset = Path(tmp) / (name.lower() + suffix)
        magic = b"RIFF" if suffix == ".webp" else b"glTF"
        if asset.read_bytes()[:4] != magic:
            sys.exit("Ugyldig modellfil")
        # No manual .blend project is overwritten. Keep a new version for every run.
        versions = ROOT / "dist" / "blender"
        versions.mkdir(parents=True, exist_ok=True)
        i = 1
        while (versions / f"{name}-{i}.blend").exists():
            i += 1
        dest = versions / f"{name}-{i}.blend"
        shutil.copy2(Path(tmp) / (name + ".blend"), dest)
        target = ROOT / "blender" / asset.name
        if target.is_file() and asset.read_bytes() != target.read_bytes():
            shutil.copy2(target, versions / f"Tidligere-{name}-{i}{suffix}")
        if name == "Oppdrag":
            for portrait in ["bear.webp", "per.webp"]:
                os.replace(Path(tmp) / portrait, ROOT / "blender" / portrait)
        os.replace(asset, target)
        print(f"Modell lagret i {dest}")


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--blender", help="Full sti til Blender-programmet")
    parser.add_argument(
        "--behold-modell", action="store_true", help="Bruk eksisterende GLB"
    )
    parser.add_argument(
        "--kun-modell", action="store_true", help="Hopp over spillbygg og tester"
    )
    args = parser.parse_args()
    if not args.behold_modell:
        exe = args.blender or os.environ.get("BLENDER") or locate_blender()
        model(exe, "modell.py", "Klokketarn")
        model(exe, "levanger.py", "Levanger")
        model(exe, "verdalsora.py", "Verdalsora")
        model(exe, "kirker.py", "Kirker")
        model(exe, "kirkegard.py", "Kirkegard")
        model(exe, "landemerker.py", "Landemerker")
        model(exe, "mule.py", "Mule")
        model(exe, "oppdrag.py", "Oppdrag")
        model(exe, "borge.py", "Borge", ".webp")
        model(exe, "fisk.py", "Fisk")
        model(exe, "funn.py", "Funn")
        model(exe, "vandrer.py", "Vandrer")
        model(exe, "folge.py", "Folge")
    if args.kun_modell:
        return
    npm = shutil.which("npm")
    if not npm:
        sys.exit("Installer Node.js med npm for å bygge lokalt.")
    if not all(
        (ROOT / "node_modules" / x / "package.json").is_file()
        for x in ("three", "esbuild")
    ):
        run(npm, "ci", "--no-audit", "--no-fund")
    run(npm, "test")
    run(npm, "run", "build")


if __name__ == "__main__":
    main()
