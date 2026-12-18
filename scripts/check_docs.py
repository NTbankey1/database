#!/usr/bin/env python3
"""Validate local links and machine-specific paths in Markdown files.

Usage:
    python3 scripts/check_docs.py

Checks every Markdown file in the repository (tracked + untracked, excluding
git-ignored paths) for:
  1. Relative links whose target file does not exist.
  2. Machine-specific absolute paths (e.g. /home/<user>/..., C:\\Users\\...)
     that will break for other readers.

Exits non-zero if any problems are found.
"""

from __future__ import annotations

import os
import re
import subprocess
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent

FENCE_RE = re.compile(r"^```.*?^```", re.MULTILINE | re.DOTALL)
LINK_RE = re.compile(r"\]\(<?([^)\s>]+)>?(?:\s+\"[^\"]*\")?\)")
SKIP_SCHEMES = ("http://", "https://", "mailto:", "tel:", "data:", "#")
MACHINE_PATH_RE = re.compile(r"/home/[A-Za-z0-9_.-]+/|[A-Za-z]:\\Users\\")

IGNORED_DIRS = {".git", "node_modules", "target", "dist", "build", ".venv", "venv", "__pycache__"}


def markdown_files() -> list[Path]:
    try:
        out = subprocess.check_output(
            ["git", "ls-files", "-co", "--exclude-standard", "--", "*.md"],
            cwd=REPO_ROOT,
            stderr=subprocess.DEVNULL,
            text=True,
        )
        files = [REPO_ROOT / line for line in out.splitlines() if line.strip()]
        return [f for f in files if f.is_file()]
    except (OSError, subprocess.CalledProcessError):
        files = []
        for root, dirs, names in os.walk(REPO_ROOT):
            dirs[:] = [d for d in dirs if d not in IGNORED_DIRS]
            for name in names:
                if name.endswith(".md"):
                    files.append(Path(root) / name)
        return files


def check_file(path: Path) -> list[str]:
    errors: list[str] = []
    rel = path.relative_to(REPO_ROOT)
    text = path.read_text(encoding="utf-8", errors="ignore")
    # Ignore fenced code blocks so example snippets are not treated as links
    body = FENCE_RE.sub("", text)

    for lineno, line in enumerate(body.splitlines(), start=1):
        if MACHINE_PATH_RE.search(line):
            errors.append(f"{rel}:{lineno}: machine-specific absolute path")

        for match in LINK_RE.finditer(line):
            target = match.group(1).strip()
            if not target or target.startswith(SKIP_SCHEMES) or target.startswith("/"):
                continue
            target = target.split("#", 1)[0]
            if not target:
                continue
            resolved = (path.parent / target).resolve()
            if not resolved.exists():
                errors.append(f"{rel}:{lineno}: broken local link -> {target}")

    return errors


def main() -> int:
    files = markdown_files()
    errors: list[str] = []
    for md in sorted(files):
        errors.extend(check_file(md))

    if errors:
        print(f"Found {len(errors)} issue(s):\n")
        for err in errors:
            print(f"  - {err}")
        return 1

    print(f"OK: {len(files)} markdown file(s) checked, no broken links or machine paths.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
