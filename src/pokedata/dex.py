import json
import urllib.error
from collections.abc import Callable
from pathlib import Path
from typing import Any, NotRequired, TypedDict

from pokedata.build import API, Download, Fetch, base_stats, english_name, species_ids, type_names
from pokedata.evolution import EvolutionHow, evolution_label, pick_detail
from pokedata.forms import FormKind, form_kind, form_label
from pokedata.items import ItemRecord, item_record, merge_existing


class Ability(TypedDict):
    """One ability of a Pokémon."""

    name: str
    hidden: bool
    description: str


class EvolutionNode(TypedDict):
    """One species in an evolution tree; `how` is the method that reaches it (None for the base species)."""

    id: int
    how: EvolutionHow | None
    children: list["EvolutionNode"]


class VersionGroup(TypedDict):
    """Generation, sort order and display label of a PokéAPI version group."""

    gen: int
    order: int
    game: str


# TM/HM slot: ("tm", 24), ("hm", 5) or ("tm", "TR12") for Sword/Shield records
MachineSlot = tuple[str, int | str]


class MoveSet(TypedDict):
    """Learnable moves for one generation; rows hold move ids (see moves.json)."""

    gen: int
    game: str
    level: list[tuple[int, int]]
    tm: list[tuple[int | str, int]]
    hm: list[tuple[int | str, int]]
    tutor: list[int]
    egg: list[int]


# One move as stored in web/data/moves.json; `past` holds per-generation [type, power, accuracy] that differ from today.
# Functional syntax because "class" is a keyword.
MoveRecord = TypedDict(
    "MoveRecord",
    {
        "name": str,
        "type": str,
        "class": str,
        "power": int | None,
        "accuracy": int | None,
        "self": int,
        "foe": int,
        "past": dict[str, list[Any]],
    },
)


class Form(TypedDict):
    """An alternative form (regional, Mega, Gigantamax); only regional forms carry their own moves."""

    slug: str
    name: str
    label: str
    kind: FormKind
    gen: int
    types: list[str]
    abilities: list[Ability]
    stats: list[int]
    sprite: str | None
    shiny: str | None
    moves: NotRequired[list[MoveSet]]


class DexEntry(TypedDict):
    """One Pokémon as stored in web/data/dex{n}.json."""

    id: int
    types: list[str]
    abilities: list[Ability]
    catch_rate: int
    growth_rate: str
    stats: list[int]
    cry: str | None
    shiny: str | None
    evolves: list[EvolutionHow]
    evolution: EvolutionNode
    moves: list[MoveSet]
    forms: list[Form]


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


def evolution_tree(node: dict[str, Any], how_of: Callable[[list[dict[str, Any]]], EvolutionHow | None]) -> EvolutionNode:
    """Convert a PokéAPI evolution chain node into a compact tree.

    Args:
        node: A "chain" node from /evolution-chain/{id} (dict).
        how_of: Labels a node's "evolution_details" (Callable[[list[dict]], EvolutionHow | None]).

    Returns:
        Tree of species ids with the method that reaches each one (EvolutionNode).
    """
    return {
        "id": id_from_url(node["species"]["url"]),
        "how": how_of(node.get("evolution_details", [])),
        "children": [evolution_tree(child, how_of) for child in node["evolves_to"]],
    }


def evolves(tree: EvolutionNode, pid: int) -> list[EvolutionHow]:
    """Get the methods by which a species evolves (one per distinct label).

    Args:
        tree: Evolution tree containing the species (EvolutionNode).
        pid: Species id (int).

    Returns:
        Methods in chain order; empty if it does not evolve (list[EvolutionHow]).
    """
    stack = [tree]
    while stack:
        node = stack.pop()
        if node["id"] == pid:
            out: list[EvolutionHow] = []
            for child in node["children"]:
                how = child["how"]
                if how and all(h["label"] != how["label"] for h in out):
                    out.append(how)
            return out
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


def machine_slot(item_name: str) -> MachineSlot | None:
    """Parse a machine item name into its TM/HM slot.

    Args:
        item_name: /machine item name, e.g. "tm01", "hm05", "tr12" (str).

    Returns:
        ("tm", 1), ("hm", 5), ("tm", "TR12"), or None if unrecognised (MachineSlot | None).
    """
    kind, digits = item_name[:2], item_name[2:]
    if not digits.isdigit():
        return None
    if kind == "tr":
        return "tm", f"TR{digits}"
    if kind in ("tm", "hm"):
        return kind, int(digits)
    return None


def move_effects(move: dict[str, Any]) -> tuple[int, int]:
    """Stat-stage effects of a status move, used to rank setup moves.

    Args:
        move: Parsed /move/{id} response (dict).

    Returns:
        (self, foe): net stages the user gains (Shell Smash = 4) and stages the target loses, positive (tuple[int, int]).
    """
    if (move.get("damage_class") or {}).get("name") != "status":
        return 0, 0
    changes = [int(c["change"]) for c in move.get("stat_changes", [])]
    if move.get("target", {}).get("name") in ("user", "user-and-allies"):
        return sum(changes), 0
    return 0, -sum(c for c in changes if c < 0)


def _slot_key(row: tuple[int | str, int]) -> tuple[int, int | str]:
    """Sort key for TM rows: numbered TMs first, then TRs.

    Args:
        row: (slot number or "TR12", move id) (tuple[int | str, int]).

    Returns:
        Comparable key (tuple[int, int | str]).
    """
    return (1, row[0]) if isinstance(row[0], str) else (0, row[0])


def move_sets(
    pokemon: dict[str, Any], groups: dict[str, VersionGroup], machine_of: Callable[[dict[str, str], str], MachineSlot | None]
) -> list[MoveSet]:
    """Collect learnable moves per generation.

    Level-up, TM/HM and egg moves come from the generation's first version group with level-up data (else any data),
    so the game label stays consistent; tutor moves are merged across all of the generation's version groups.

    Args:
        pokemon: Parsed /pokemon/{id} response (dict).
        groups: Version groups by name (dict[str, VersionGroup]).
        machine_of: TM/HM slot of a move in a version group (Callable[[dict, str], MachineSlot | None]).

    Returns:
        Move sets sorted by generation; level rows sorted by level then move slug, tutor/egg by slug (list[MoveSet]).
    """
    # group -> method -> {(level, slug, id, ref)}
    found: dict[str, dict[str, set[tuple[int, str, int]]]] = {}
    refs: dict[int, dict[str, str]] = {}
    for move in pokemon["moves"]:
        mid = id_from_url(move["move"]["url"])
        refs[mid] = move["move"]
        for detail in move["version_group_details"]:
            group = detail["version_group"]["name"]
            if group in groups:
                found.setdefault(group, {}).setdefault(detail["move_learn_method"]["name"], set()).add(
                    (int(detail["level_learned_at"]), move["move"]["name"], mid)
                )
    sets: list[MoveSet] = []
    for gen in sorted({groups[g]["gen"] for g in found}):
        in_gen = sorted((g for g in found if groups[g]["gen"] == gen), key=lambda g: groups[g]["order"])
        main = next((g for g in in_gen if "level-up" in found[g]), in_gen[0])
        rows = found[main]
        machines: dict[str, list[tuple[int | str, int]]] = {"tm": [], "hm": []}
        for _, _, mid in sorted(rows.get("machine", set())):
            slot = machine_of(refs[mid], main)
            if slot:
                machines[slot[0]].append((slot[1], mid))
        tutors = {(slug, mid) for g in in_gen for _, slug, mid in found[g].get("tutor", set())}
        sets.append(
            {
                "gen": gen,
                "game": groups[main]["game"],
                "level": [(lvl, mid) for lvl, _, mid in sorted(rows.get("level-up", set()))],
                "tm": sorted(set(machines["tm"]), key=_slot_key),
                "hm": sorted(set(machines["hm"]), key=_slot_key),
                "tutor": [mid for _, mid in sorted(tutors)],
                "egg": [mid for _, mid in sorted({(slug, mid) for _, slug, mid in rows.get("egg", set())})],
            }
        )
    return sets


class DexBuilder:
    """Builds Pokédex entries across generations and collects the shared move and item tables.

    API responses are cached on disk by `fetch`; parsed resources are also memoized here for the run.
    """

    def __init__(self, fetch: Fetch, download: Download, web_dir: Path) -> None:
        """Create a builder.

        Args:
            fetch: Returns parsed JSON for a URL (Callable[[str], dict]).
            download: Saves a URL to a path (Callable[[str, Path], None]).
            web_dir: Root of the web app; sprites are saved under it (Path).

        Returns:
            None.
        """
        self.fetch = fetch
        self.download = download
        self.web_dir = web_dir
        self._groups: dict[str, VersionGroup] | None = None
        self._names: dict[str, str] = {}
        self._json: dict[str, dict[str, Any]] = {}
        self._abilities: dict[str, Ability] = {}
        self.move_ids: set[int] = set()
        self.item_slugs: set[str] = set()

    @property
    def groups(self) -> dict[str, VersionGroup]:
        """Version groups, fetched once.

        Returns:
            Version groups by name (dict[str, VersionGroup]).
        """
        if self._groups is None:
            self._groups = version_groups(self.fetch)
        return self._groups

    def get(self, url: str) -> dict[str, Any]:
        """Memoized fetch.

        Args:
            url: Resource URL (str).

        Returns:
            Parsed JSON (dict[str, Any]).
        """
        if url not in self._json:
            self._json[url] = self.fetch(url)
        return self._json[url]

    def name_of(self, resource: dict[str, str]) -> str:
        """Memoized English name of a named resource.

        Args:
            resource: PokéAPI reference with "name" and "url" (dict[str, str]).

        Returns:
            Display name (str).
        """
        if resource["url"] not in self._names:
            self._names[resource["url"]] = label_for(self.get, resource)
        return self._names[resource["url"]]

    def machine_of(self, resource: dict[str, str], group: str) -> MachineSlot | None:
        """TM/HM slot of a move in a version group.

        Args:
            resource: Move reference (dict[str, str]).
            group: Version group name (str).

        Returns:
            The slot, or None if PokéAPI has no machine for it (MachineSlot | None).
        """
        for m in self.get(resource["url"]).get("machines", []):
            if m["version_group"]["name"] == group:
                return machine_slot(str(self.get(m["machine"]["url"])["item"]["name"]))
        return None

    def ability_of(self, resource: dict[str, str], hidden: bool) -> Ability:
        """Ability name and description, with this Pokémon's hidden flag.

        Args:
            resource: Ability reference with "name" and "url" (dict[str, str]).
            hidden: Whether it is this Pokémon's hidden ability (bool).

        Returns:
            The ability (Ability).
        """
        if resource["url"] not in self._abilities:
            data = self.get(resource["url"])
            self._abilities[resource["url"]] = {"name": self.name_of(resource), "hidden": False, "description": ability_description(data)}
        return {**self._abilities[resource["url"]], "hidden": hidden}

    def save(self, url: str | None, rel: str) -> str | None:
        """Download a file under web/, tolerating missing files.

        Args:
            url: Source URL, or None (str | None).
            rel: Target path relative to web/ (str).

        Returns:
            `rel` on success, None if there is no URL or the download failed (str | None).
        """
        if not url:
            return None
        try:
            self.download(url, self.web_dir / rel)
        except (urllib.error.URLError, OSError) as err:
            print(f"Skipped {url}: {err}")
            return None
        return rel

    def how_of(self, details: list[dict[str, Any]]) -> EvolutionHow | None:
        """Label the current evolution method and remember its item.

        Args:
            details: "evolution_details" of a chain node (list[dict]).

        Returns:
            The method, or None for a base species (EvolutionHow | None).
        """
        detail = pick_detail(details, lambda name: self.groups[name]["order"] if name in self.groups else -1)
        if detail is None:
            return None
        how = evolution_label(detail, self.name_of)
        if "item" in how:
            self.item_slugs.add(how["item"])
        return how

    def learnset(self, pokemon: dict[str, Any]) -> list[MoveSet]:
        """Move sets of a /pokemon response; their move ids join the shared move table.

        Args:
            pokemon: Parsed /pokemon response (dict).

        Returns:
            Move sets per generation (list[MoveSet]).
        """
        sets = move_sets(pokemon, self.groups, self.machine_of)
        for s in sets:
            self.move_ids.update(mid for _, mid in s["level"] + s["tm"] + s["hm"])
            self.move_ids.update(s["tutor"] + s["egg"])
        return sets

    def abilities(self, pokemon: dict[str, Any]) -> list[Ability]:
        """Abilities of a /pokemon response in slot order.

        Args:
            pokemon: Parsed /pokemon response (dict).

        Returns:
            Abilities (list[Ability]).
        """
        return [self.ability_of(a["ability"], bool(a["is_hidden"])) for a in sorted(pokemon["abilities"], key=lambda a: a["slot"])]

    def forms(self, species: dict[str, Any], base_gen: int) -> list[Form]:
        """Regional, Mega and Gigantamax forms of a species.

        Args:
            species: Parsed /pokemon-species response (dict).
            base_gen: The species' own generation, used if a form's version group is unknown (int).

        Returns:
            Forms in PokéAPI variety order (list[Form]).
        """
        out: list[Form] = []
        for variety in species.get("varieties", []):
            slug = str(variety["pokemon"]["name"])
            kind = form_kind(slug, str(species["name"])) if not variety["is_default"] else None
            if kind is None:
                continue
            pokemon = self.get(variety["pokemon"]["url"])
            form = self.get(pokemon["forms"][0]["url"]) if pokemon.get("forms") else {}
            group = (form.get("version_group") or {}).get("name", "")
            label = form_label(slug, str(species["name"]), kind)
            try:
                name = english_name(form)
            except (ValueError, KeyError):
                name = f"{label} {english_name(species)}"
            entry: Form = {
                "slug": slug,
                "name": name,
                "label": label,
                "kind": kind,
                "gen": self.groups[group]["gen"] if group in self.groups else base_gen,
                "types": type_names(pokemon),
                "abilities": self.abilities(pokemon),
                "stats": base_stats(pokemon),
                "sprite": self.save(pokemon["sprites"].get("front_default"), f"assets/sprites/forms/{slug}.png"),
                "shiny": self.save(pokemon["sprites"].get("front_shiny"), f"assets/sprites/forms/shiny/{slug}.png"),
            }
            if kind == "regional":
                entry["moves"] = self.learnset(pokemon)
            out.append(entry)
        return out

    def entry(self, pid: int, gen: int) -> DexEntry:
        """Build one Pokédex entry.

        Args:
            pid: Species id (int).
            gen: The species' generation (int).

        Returns:
            The entry (DexEntry).
        """
        species = self.get(f"{API}/pokemon-species/{pid}")
        pokemon = self.get(f"{API}/pokemon/{pid}")
        tree = evolution_tree(self.get(species["evolution_chain"]["url"])["chain"], self.how_of)
        cries = pokemon.get("cries") or {}
        return {
            "id": pid,
            "types": type_names(pokemon),
            "abilities": self.abilities(pokemon),
            "catch_rate": int(species["capture_rate"]),
            "growth_rate": title(species["growth_rate"]["name"]),
            "stats": base_stats(pokemon),
            "cry": cries.get("latest") or cries.get("legacy"),
            "shiny": self.save(pokemon["sprites"].get("front_shiny"), f"assets/sprites/shiny/{pid}.png"),
            "evolves": evolves(tree, pid),
            "evolution": tree,
            "moves": self.learnset(pokemon),
            "forms": self.forms(species, gen),
        }

    def moves_table(self) -> dict[str, MoveRecord]:
        """Build the shared move table for every move seen so far.

        `past[gen]` = [type, power, accuracy] in the generation's first version group, only where it differs from today.

        Returns:
            Records by move id as a string (dict[str, MoveRecord]).
        """
        first: dict[int, str] = {}
        for name, vg in sorted(self.groups.items(), key=lambda item: item[1]["order"]):
            first.setdefault(vg["gen"], name)
        table: dict[str, MoveRecord] = {}
        for mid in sorted(self.move_ids):
            ref = {"name": "", "url": f"{API}/move/{mid}/"}
            move = self.get(ref["url"])
            ref["name"] = str(move.get("name", mid))
            current = [title(move["type"]["name"]), move["power"], move["accuracy"]]
            intro = id_from_url(move["generation"]["url"]) if move.get("generation") else 1
            past = {}
            for gen, group in first.items():
                values = list(move_values(move, group, self.groups))
                if gen >= intro and values != current:
                    past[str(gen)] = values
            own, foe = move_effects(move)
            table[str(mid)] = {
                "name": self.name_of(ref),
                "type": current[0],
                "class": str((move.get("damage_class") or {}).get("name", "status")),
                "power": current[1],
                "accuracy": current[2],
                "self": own,
                "foe": foe,
                "past": past,
            }
        return table

    def items_table(self) -> dict[str, ItemRecord]:
        """Build item cards for every evolution item seen so far, downloading their sprites.

        Returns:
            Records by item slug (dict[str, ItemRecord]).
        """
        games = {name: (vg["order"], vg["game"]) for name, vg in self.groups.items()}
        table: dict[str, ItemRecord] = {}
        for slug in sorted(self.item_slugs):
            ref = {"name": slug, "url": f"{API}/item/{slug}"}
            try:
                item = self.get(ref["url"])
            except urllib.error.HTTPError as err:
                print(f"Skipped item {slug}: {err}")
                continue
            sprite = self.save((item.get("sprites") or {}).get("default"), f"assets/items/{slug}.png")
            table[slug] = item_record(item, self.name_of(ref), sprite, games)
        return table


def build_dex(gen: int, builder: DexBuilder) -> list[DexEntry]:
    """Build the Pokédex detail entries for one generation.

    Args:
        gen: Generation number (int).
        builder: Shared builder; collects moves and items across generations (DexBuilder).

    Returns:
        Entries sorted by id (list[DexEntry]).
    """
    return [builder.entry(pid, gen) for pid in species_ids(builder.get(f"{API}/generation/{gen}"))]


def write_moves_json(table: dict[str, MoveRecord], web_dir: Path) -> Path:
    """Write web/data/moves.json, keeping rows from earlier runs.

    Args:
        table: Records by move id (dict[str, MoveRecord]).
        web_dir: Root of the web app (Path).

    Returns:
        Path of the written file (Path).
    """
    path = web_dir / "data" / "moves.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(merge_existing(path, dict(table)), ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    return path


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
