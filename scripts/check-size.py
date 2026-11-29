"""Measure a clean source snapshot and its Git objects without changing the worktree."""
from pathlib import Path
from subprocess import check_output, run
from tempfile import TemporaryDirectory

root = Path(__file__).resolve().parents[1]
limit = 10_000_000
with TemporaryDirectory() as directory:
    scratch = Path(directory)
    metadata = scratch / "objects.git"
    run(["git", "init", "--bare", "--quiet", metadata], check=True)
    git = ["git", f"--git-dir={metadata}", f"--work-tree={root}", "-c", "core.autocrlf=false"]
    run([*git, "add", "--all", "--", "."], cwd=root, check=True)
    tree = check_output([*git, "write-tree"], cwd=root).strip()
    archive = scratch / "source.zip"
    run([*git, "archive", "--format=zip", f"--output={archive}", tree.decode()], check=True)
    pack = scratch / "source.pack"
    with pack.open("wb") as stream:
        run([*git, "pack-objects", "--stdout", "--revs"], input=tree+b"\n", stdout=stream, check=True)
    sizes = {"source ZIP": archive.stat().st_size, "one source tree packed": pack.stat().st_size}
    if (root / ".git").exists():
        history = scratch / "history.pack"
        with history.open("wb") as stream:
            run(["git", "pack-objects", "--stdout", "--all"], cwd=root, stdout=stream, check=True)
        sizes["packed local refs"] = history.stat().st_size
    else:
        print("Public repository history pending: no local .git exists.")
    for name, size in sizes.items():
        print(f"{name}: {size:,} bytes")
    raise SystemExit(int(any(size >= limit for size in sizes.values())))
