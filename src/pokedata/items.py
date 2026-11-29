import json
from pathlib import Path
from typing import Any, TypedDict


class ItemGameText(TypedDict):
    """An item's description in one or more games that share the same text."""

    game: str
    text: str


class ItemRecord(TypedDict):
    """One evolution item as stored in web/data/items.json."""

    name: str
    sprite: str | None
    cost: int | None
    effect: str
    games: list[ItemGameText]


def squash(text: str) -> str:
    """Collapse all whitespace (newlines, form feeds) into single spaces.

    Args:
        text: Raw PokéAPI text (str).

    Returns:
        Cleaned text (str).
    """
    return " ".join(text.split())


def item_record(item: dict[str, Any], name: str, sprite: str | None, games: dict[str, tuple[int, str]]) -> ItemRecord:
    """Build an item card record; games with identical text are merged into one row.

    Args:
        item: Parsed /item/{slug} response (dict).
        name: English display name (str).
        sprite: Local sprite path under web/, or None (str | None).
        games: Version group name -> (order, game label) (dict[str, tuple[int, str]]).

    Returns:
        The record (ItemRecord).
    """
    effect = next((squash(e["short_effect"]) for e in item.get("effect_entries", []) if e["language"]["name"] == "en"), "")
    prices = [int(p["price"]) for p in item.get("prices", []) if p.get("price") is not None]
    flavors = sorted(
        (games[f["version_group"]["name"]], squash(f["text"]))
        for f in item.get("flavor_text_entries", [])
        if f["language"]["name"] == "en" and f["version_group"]["name"] in games
    )
    rows: list[ItemGameText] = []
    for (_, game), text in flavors:
        match = next((r for r in rows if r["text"] == text), None)
        if match:
            match["game"] += f", {game}"
        else:
            rows.append({"game": game, "text": text})
    return {"name": name, "sprite": sprite, "cost": prices[-1] if prices else None, "effect": effect, "games": rows}


def merge_existing(path: Path, table: dict[str, Any]) -> dict[str, Any]:
    """Merge a new table over an existing JSON file, so a run with only some generations keeps the others' rows.

    Args:
        path: Existing file, may be missing or unreadable (Path).
        table: New rows by key (dict[str, Any]).

    Returns:
        Old rows updated with the new ones, sorted by key (numeric keys numerically) (dict[str, Any]).
    """
    try:
        old = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        old = {}
    merged = {**(old if isinstance(old, dict) else {}), **table}
    return dict(sorted(merged.items(), key=lambda kv: (len(kv[0]), kv[0]) if kv[0].isdigit() else (0, kv[0])))


def write_items_json(items: dict[str, ItemRecord], web_dir: Path) -> Path:
    """Write web/data/items.json, keeping rows from earlier runs.

    Args:
        items: Records by item slug (dict[str, ItemRecord]).
        web_dir: Root of the web app (Path).

    Returns:
        Path of the written file (Path).
    """
    path = web_dir / "data" / "items.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(merge_existing(path, dict(items)), ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    return path
