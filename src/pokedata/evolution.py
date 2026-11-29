from collections.abc import Callable
from typing import Any, NotRequired, TypedDict

# English name of a PokéAPI named resource (item, move, location, species)
NameOf = Callable[[dict[str, str]], str]


class EvolutionHow(TypedDict):
    """How a species is reached: a short label, plus the item slug when an item is involved."""

    label: str
    item: NotRequired[str]


GENDERS = {1: "female", 2: "male"}
RELATIVE_STATS = {1: "Atk > Def", -1: "Atk < Def", 0: "Atk = Def"}


def pick_detail(details: list[dict[str, Any]], order: Callable[[str], int]) -> dict[str, Any] | None:
    """Pick the evolution detail that applies today.

    PokéAPI flags the current method with `is_default`; otherwise the newest version group wins, else the last entry.

    Args:
        details: "evolution_details" of a chain node (list[dict]).
        order: Sort order of a version group name; unknown groups give -1 (Callable[[str], int]).

    Returns:
        The chosen detail, or None for a base species (dict | None).
    """
    if not details:
        return None
    default = next((d for d in details if d.get("is_default")), None)
    if default:
        return default
    return max(enumerate(details), key=lambda pair: (order((pair[1].get("version_group") or {}).get("name", "")), pair[0]))[1]


def _type_label(resource: dict[str, str] | None) -> str:
    """Capitalize a type reference's slug.

    Args:
        resource: Type reference with "name" (dict | None).

    Returns:
        E.g. "Fairy", or "" without a reference (str).
    """
    return str(resource["name"]).capitalize() if resource else ""


def _qualifiers(detail: dict[str, Any]) -> list[str]:
    """Extra conditions shown in parentheses after the main label.

    Args:
        detail: One evolution detail (dict).

    Returns:
        Short words like "day", "female", "rain" (list[str]).
    """
    out = []
    if detail.get("time_of_day"):
        out.append(str(detail["time_of_day"]).replace("-", " "))
    if detail.get("gender") in GENDERS:
        out.append(GENDERS[detail["gender"]])
    if detail.get("relative_physical_stats") in RELATIVE_STATS:
        out.append(RELATIVE_STATS[detail["relative_physical_stats"]])
    if detail.get("needs_overworld_rain"):
        out.append("rain")
    if detail.get("turn_upside_down"):
        out.append("upside down")
    return out


def _level_up(detail: dict[str, Any], name_of: NameOf) -> EvolutionHow:
    """Label a level-up evolution by its strongest condition.

    Args:
        detail: Evolution detail with trigger "level-up" (dict).
        name_of: English name of a named resource (NameOf).

    Returns:
        Label, with the held item's slug if one is needed (EvolutionHow).
    """
    held = detail.get("held_item")
    if held:
        return {"label": f"Hold {name_of(held)}", "item": held["name"]}
    if detail.get("min_level"):
        return {"label": str(detail["min_level"])}
    move_type = _type_label(detail.get("known_move_type"))
    if detail.get("min_happiness"):
        return {"label": "Friendship"}
    if detail.get("min_affection"):
        return {"label": f"Affection + {move_type} move" if move_type else "Affection"}
    if detail.get("known_move"):
        return {"label": f"Knows {name_of(detail['known_move'])}"}
    if move_type:
        return {"label": f"Knows {move_type} move"}
    if detail.get("location"):
        return {"label": f"Level up at {name_of(detail['location'])}"}
    if detail.get("min_beauty"):
        return {"label": "Beauty"}
    if detail.get("party_species"):
        return {"label": f"With {name_of(detail['party_species'])} in party"}
    if detail.get("party_type"):
        return {"label": f"With {_type_label(detail['party_type'])} type in party"}
    return {"label": "Level up"}


def evolution_label(detail: dict[str, Any], name_of: NameOf) -> EvolutionHow:
    """Turn one PokéAPI evolution detail into a short display label.

    Level-up by level gives just the number ("16"); the UI adds "Lv." where it fits.

    Args:
        detail: One evolution detail (dict).
        name_of: English name of a named resource (NameOf).

    Returns:
        Label such as "16", "Fire Stone", "Trade holding Metal Coat" or "Friendship (day)", plus `item` when an item is used (EvolutionHow).
    """
    trigger = detail["trigger"]["name"]
    how: EvolutionHow
    if trigger == "level-up":
        how = _level_up(detail, name_of)
    elif trigger == "use-item" and detail.get("item"):
        how = {"label": name_of(detail["item"]), "item": detail["item"]["name"]}
    elif trigger == "trade":
        held = detail.get("held_item")
        if held:
            how = {"label": f"Trade holding {name_of(held)}", "item": held["name"]}
        elif detail.get("trade_species"):
            how = {"label": f"Trade for {name_of(detail['trade_species'])}"}
        else:
            how = {"label": "Trade"}
    else:
        how = {"label": " ".join(word.capitalize() for word in trigger.split("-"))}
    extra = _qualifiers(detail)
    if extra:
        how["label"] += f" ({', '.join(extra)})"
    return how
