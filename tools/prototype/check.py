"""Self-check of the built site: every link lands on a screen, every screen has a picture of the right size."""
import json
from pathlib import Path

from PIL import Image

site = Path(__file__).resolve().parents[2] / "prototype-site"
data = json.loads((site / "manifest.json").read_text(encoding="utf-8"))
ids = {s["id"] for s in data["screens"]}
assert len(ids) == len(data["screens"]), "duplicate ids"
assert all(l["from"] in ids and l["to"] in ids for l in data["links"]), "link to unknown screen"
for sid in ids:
    with Image.open(site / "shots" / "light" / f"{sid}.webp") as image:
        assert list(image.size) == data["size"], sid
reached, queue = {data["screens"][0]["id"]}, [data["screens"][0]["id"]]
while queue:
    here = queue.pop()
    for link in data["links"]:
        if link["from"] == here and link["to"] not in reached:
            reached.add(link["to"])
            queue.append(link["to"])
dark = sum((site / "shots" / "dark" / f"{sid}.webp").exists() for sid in ids)
print(f"{len(ids)} screens, {len(data['links'])} links, {dark} dark, unreachable: {sorted(ids - reached)}")
