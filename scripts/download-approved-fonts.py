"""Download approved static Google Fonts instances used by TrueDiet.

Run from the frontend repository root. Fonts are fetched from the official
Fonts CSS API; only the requested latin static TTF URLs are downloaded.
"""
import os
import re
import urllib.request

ROOT = "assets/fonts"
FAMILIES = {
    "Pliant": (
        "pliant",
        "Pliant:ital,wght@0,300;0,400;0,600;0,700;0,800;1,300;1,400;1,600;1,700",
        ["300", "400", "600", "700", "800"],
        ["300", "400", "600", "700"],
    ),
    "Chivo": (
        "chivo",
        "Chivo:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,300;1,400;1,600;1,700",
        ["300", "400", "500", "600", "700", "800"],
        ["300", "400", "600", "700"],
    ),
    "Sofia Sans": (
        "sofiasans",
        "Sofia+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,300;1,400;1,500;1,600;1,700",
        ["300", "400", "500", "600", "700", "800"],
        ["300", "400", "500", "600", "700"],
    ),
    "Encode Sans Semi Expanded": (
        "encodesans",
        "Encode+Sans+Semi+Expanded:wght@100;200;300;400;500;600;700;800;900",
        [str(w) for w in range(100, 1000, 100)],
        [],
    ),
}


def fetch(url: str, headers=None) -> bytes:
    request = urllib.request.Request(url, headers=headers or {"User-Agent": "Mozilla/5.0"})
    return urllib.request.urlopen(request).read()


for family, (slug, query, upright, italic) in FAMILIES.items():
    css = fetch(f"https://fonts.googleapis.com/css2?family={query}&display=swap").decode()
    for match in re.finditer(r"@font-face\s*\{([^}]+)\}", css):
        block = match.group(1)
        style = re.search(r"font-style:\s*([^;]+)", block).group(1).strip()
        weight = re.search(r"font-weight:\s*([^;]+)", block).group(1).strip()
        src = re.search(r"url\(([^)]+)\)", block).group(1).strip()
        wanted = upright if style == "normal" else italic
        if weight not in wanted:
            continue
        folder = os.path.join(ROOT, slug)
        os.makedirs(folder, exist_ok=True)
        name = f"{family.replace(' ', '')}-{style}-{weight}.ttf"
        path = os.path.join(folder, name)
        data = fetch(src)
        with open(path, "wb") as handle:
            handle.write(data)
        print(f"{path} {len(data)}")
