import json
from collections.abc import Callable
from pathlib import Path
from typing import Any, TypedDict

from pokedata.build import API, Fetch, english_name, species_ids

STAT_ORDER = ["hp", "attack", "defense", "special-attack", "special-defense", "speed"]


class Ability(TypedDict):
    """One ability of a Pokémon."""

    name: str
    hidden: bool
    description: str


class EvolutionNode(TypedDict):
    """One species in an evolution tree; `level` is the level-up level that reaches it (or None)."""

    id: int
    level: int | None
    children: list["EvolutionNode"]


class VersionGroup(TypedDict):
    """Generation, sort order and display label of a PokéAPI version group."""

    gen: int
    order: int
    game: str


# (name, type, power, accuracy) of a move as it was in one version group; power/accuracy None = "-".
MoveInfo = tuple[str, str, int | None, int | None]


class MoveSet(TypedDict):
    """Level-up moves for one generation, taken from its first version group with data."""

    gen: int
    game: str
    moves: list[tuple[int, str, str, int | None, int | None]]


class DexEntry(TypedDict):
    """One Pokémon as stored in web/data/dex{n}.json."""

    id: int
    types: list[str]
    abilities: list[Ability]
    catch_rate: int
    growth_rate: str
    stats: list[int]
    evolve_levels: list[int]
    evolution: EvolutionNode
    moves: list[MoveSet]


def id_from_url(url: str) -> int:
    """Extract the trailing numeric id from a PokéAPI resource URL.

    Args:
        url: Resource URL, e.g. ".../pokemon-species/25/" (str).

    Returns:
        The id (int).
    """
    return int(url.rstrip("/").rsplit("/", 1)[1])


def title(slug: str) -> str:
    """Turn a slug into a display label.

    Args:
        slug: Hyphenated slug, e.g. "medium-slow" (str).

    Returns:
        Title-cased words, e.g. "Medium Slow" (str).
    """
    return " ".join(word.capitalize() for word in slug.split("-"))


def label_for(fetch: Fetch, resource: dict[str, str]) -> str:
    """Get the English name of a named resource, falling back to its title-cased slug.

    Args:
        fetch: Returns parsed JSON for a URL (Callable[[str], dict]).
        resource: PokéAPI reference with "name" and "url" (dict[str, str]).

    Returns:
        Display name (str).
    """
    try:
        return english_name(fetch(resource["url"]))
    except (ValueError, KeyError):
        return title(resource["name"])


def ability_description(ability: dict[str, Any]) -> str:
    """Get an ability's short English description.

    Args:
        ability: Parsed /ability/{id} response (dict).

    Returns:
        English `short_effect`, else the latest English flavor text, else "" (str).
    """
    for entry in ability.get("effect_entries", []):
        if entry["language"]["name"] == "en" and entry.get("short_effect"):
            return " ".join(entry["short_effect"].split())
    # Newer abilities often lack effect entries; flavor text is ordered oldest game first
    flavors = [f["flavor_text"] for f in ability.get("flavor_text_entries", []) if f["language"]["name"] == "en"]
    return " ".join(flavors[-1].split()) if flavors else ""


def version_groups(fetch: Fetch) -> dict[str, VersionGroup]:
    """Fetch version groups with their generation, order and English game label.

    Japan-only groups ("red-green-japan", "blue-japan") are skipped so gen 1 uses Red / Blue.

    Args:
        fetch: Returns parsed JSON for a URL (Callable[[str], dict]).

    Returns:
        Version groups by name (dict[str, VersionGroup]).
    """
    groups: dict[str, VersionGroup] = {}
    for item in fetch(f"{API}/version-group?limit=100")["results"]:
        if item["name"].endswith("-japan"):
            continue
        vg = fetch(item["url"])
        game = " / ".join(label_for(fetch, v) for v in vg["versions"])
        groups[item["name"]] = {"gen": id_from_url(vg["generation"]["url"]), "order": int(vg["order"]), "game": game}
    return groups


def evolution_tree(node: dict[str, Any]) -> EvolutionNode:
    """Convert a PokéAPI evolution chain node into a compact tree.

    Args:
        node: A "chain" node from /evolution-chain/{id} (dict).

    Returns:
        Tree of species ids with the level-up level that reaches each one (EvolutionNode).
    """
    level = next(
        (d["min_level"] for d in node.get("evolution_details", []) if d["trigger"]["name"] == "level-up" and d["min_level"]),
        None,
    )
    return {
        "id": id_from_url(node["species"]["url"]),
        "level": level,
        "children": [evolution_tree(child) for child in node["evolves_to"]],
    }


def evolve_levels(tree: EvolutionNode, pid: int) -> list[int]:
    """Get the levels at which a species evolves by level-up.

    Args:
        tree: Evolution tree containing the species (EvolutionNode).
        pid: Species id (int).

    Returns:
        Sorted unique levels; empty if it never evolves by reaching a level (list[int]).
    """
    stack = [tree]
    while stack:
        node = stack.pop()
        if node["id"] == pid:
            return sorted({c["level"] for c in node["children"] if c["level"] is not None})
        stack.extend(node["children"])
    return []


def move_values(move: dict[str, Any], group: str, groups: dict[str, VersionGroup]) -> tuple[str, int | None, int | None]:
    """Get a move's type, power and accuracy as they were in one version group.

    A `past_values` entry holds the values used *before* its version group; None fields were unchanged then.

    Args:
        move: Parsed /move/{id} response (dict).
        group: Version group name (str).
        groups: Version groups by name (dict[str, VersionGroup]).

    Returns:
        (type title, power or None, accuracy or None) (tuple[str, int | None, int | None]).
    """
    order = groups[group]["order"]
    later = sorted(
        (
            pv
            for pv in move.get("past_values", [])
            if pv["version_group"]["name"] in groups and groups[pv["version_group"]["name"]]["order"] > order
        ),
        key=lambda pv: groups[pv["version_group"]["name"]]["order"],
    )

    def value(field: str) -> Any:
        """First older value for a field after this group, else the current one.

        Args:
            field: "type", "power" or "accuracy" (str).

        Returns:
            The field's value (Any).
        """
        return next((pv[field] for pv in later if pv[field] is not None), move[field])

    return title(value("type")["name"]), value("power"), value("accuracy")


def level_up_moves(
    pokemon: dict[str, Any], groups: dict[str, VersionGroup], move_info: Callable[[dict[str, str], str], MoveInfo]
) -> list[MoveSet]:
    """Collect level-up moves per generation, using each generation's first version group with data.

    Args:
        pokemon: Parsed /pokemon/{id} response (dict).
        groups: Version groups by name (dict[str, VersionGroup]).
        move_info: Maps a move reference and version group name to (name, type, power, accuracy) (Callable[[dict, str], MoveInfo]).

    Returns:
        Move sets sorted by generation; moves are (level, name, type, power, accuracy) sorted by level then name (list[MoveSet]).
    """
    by_group: dict[str, set[tuple[int, str, str, int | None, int | None]]] = {}
    for move in pokemon["moves"]:
        for detail in move["version_group_details"]:
            group = detail["version_group"]["name"]
            if detail["move_learn_method"]["name"] == "level-up" and group in groups:
                by_group.setdefault(group, set()).add((int(detail["level_learned_at"]), *move_info(move["move"], group)))
    sets: dict[int, MoveSet] = {}
    for group in sorted(by_group, key=lambda name: groups[name]["order"]):
        info = groups[group]
        if info["gen"] not in sets:
            sets[info["gen"]] = {"gen": info["gen"], "game": info["game"], "moves": sorted(by_group[group])}
    return [sets[gen] for gen in sorted(sets)]


def build_dex(gen: int, fetch: Fetch) -> list[DexEntry]:
    """Build the Pokédex detail entries for one generation.

    Args:
        gen: Generation number (int).
        fetch: Returns parsed JSON for a URL (Callable[[str], dict]); responses are cached on disk.

    Returns:
        Entries sorted by id (list[DexEntry]).
    """
    groups = version_groups(fetch)
    names: dict[str, str] = {}  # in-memory memo: moves repeat across hundreds of Pokémon

    def name_of(resource: dict[str, str]) -> str:
        """Memoized `label_for`.

        Args:
            resource: PokéAPI reference with "name" and "url" (dict[str, str]).

        Returns:
            Display name (str).
        """
        if resource["url"] not in names:
            names[resource["url"]] = label_for(fetch, resource)
        return names[resource["url"]]

    moves: dict[str, dict[str, Any]] = {}  # parsed /move/{id}, memoized like names

    def info_of(resource: dict[str, str], group: str) -> MoveInfo:
        """Move name plus type, power and accuracy in a version group.

        Args:
            resource: Move reference with "name" and "url" (dict[str, str]).
            group: Version group name (str).

        Returns:
            (name, type, power, accuracy) (MoveInfo).
        """
        if resource["url"] not in moves:
            moves[resource["url"]] = fetch(resource["url"])
        return (name_of(resource), *move_values(moves[resource["url"]], group, groups))

    abilities: dict[str, Ability] = {}  # name + description per /ability/{id}, memoized

    def ability_of(resource: dict[str, str], hidden: bool) -> Ability:
        """Ability name and description, with this Pokémon's hidden flag.

        Args:
            resource: Ability reference with "name" and "url" (dict[str, str]).
            hidden: Whether it is this Pokémon's hidden ability (bool).

        Returns:
            The ability (Ability).
        """
        if resource["url"] not in abilities:
            data = fetch(resource["url"])
            abilities[resource["url"]] = {"name": name_of(resource), "hidden": False, "description": ability_description(data)}
        return {**abilities[resource["url"]], "hidden": hidden}

    entries: list[DexEntry] = []
    for pid in species_ids(fetch(f"{API}/generation/{gen}")):
        species = fetch(f"{API}/pokemon-species/{pid}")
        pokemon = fetch(f"{API}/pokemon/{pid}")
        tree = evolution_tree(fetch(species["evolution_chain"]["url"])["chain"])
        stats = {s["stat"]["name"]: int(s["base_stat"]) for s in pokemon["stats"]}
        entries.append(
            {
                "id": pid,
                "types": [title(t["type"]["name"]) for t in sorted(pokemon["types"], key=lambda t: t["slot"])],
                "abilities": [
                    ability_of(a["ability"], bool(a["is_hidden"])) for a in sorted(pokemon["abilities"], key=lambda a: a["slot"])
                ],
                "catch_rate": int(species["capture_rate"]),
                "growth_rate": title(species["growth_rate"]["name"]),
                "stats": [stats[name] for name in STAT_ORDER],
                "evolve_levels": evolve_levels(tree, pid),
                "evolution": tree,
                "moves": level_up_moves(pokemon, groups, info_of),
            }
        )
    return entries


def write_dex_json(gen: int, entries: list[DexEntry], web_dir: Path) -> Path:
    """Write compact Pokédex entries to web/data/dex{gen}.json.

    Args:
        gen: Generation number (int).
        entries: Pokédex entries (list[DexEntry]).
        web_dir: Root of the web app (Path).

    Returns:
        Path of the written file (Path).
    """
    path = web_dir / "data" / f"dex{gen}.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    payload = {"generation": gen, "pokemon": sorted(entries, key=lambda e: e["id"])}
    path.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    return path
