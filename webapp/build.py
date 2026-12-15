import pathlib, subprocess, sys
root = pathlib.Path(__file__).resolve().parent
subprocess.run([sys.executable, str(root / "build_data.py")], check=True)
data = (root / "data.json").read_text(encoding="utf-8").replace("<", "\\u003c")
src = (root / "app.src.html").read_text(encoding="utf-8")
assert src.count("/*DATA*/null") == 1 and src.count("/*FIGS*/") == 1
figs = (root / "figures.js").read_text(encoding="utf-8")
src = src.replace("/*FIGS*/", figs)
(root / "index.html").write_text(src.replace("/*DATA*/null", data), encoding="utf-8")
print("index.html", (root / "index.html").stat().st_size, "bytes")
