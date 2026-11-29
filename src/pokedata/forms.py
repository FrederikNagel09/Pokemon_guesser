from typing import Literal

FormKind = Literal["regional", "mega", "gmax"]

# Slug token -> chip adjective for regional forms
REGIONS = {"alola": "Alolan", "galar": "Galarian", "hisui": "Hisuian", "paldea": "Paldean"}
# Cosmetic variants that share a kept token (e.g. "pikachu-alola-cap", "raticate-totem-alola")
EXCLUDED_TOKENS = {"cap", "totem"}


def form_kind(slug: str, species_slug: str) -> FormKind | None:
    """Classify a non-default variety; only regional, Mega and Gigantamax forms are kept.

    Args:
        slug: Variety's /pokemon name, e.g. "raichu-alola" (str).
        species_slug: Species name, e.g. "raichu" (str).

    Returns:
        "regional", "mega" or "gmax", or None for forms we skip (FormKind | None).
    """
    tokens = set(slug.removeprefix(species_slug).strip("-").split("-"))
    if tokens & EXCLUDED_TOKENS:
        return None
    if tokens & REGIONS.keys():
        return "regional"
    if "gmax" in tokens:
        return "gmax"
    if "mega" in tokens:
        return "mega"
    return None


def form_label(slug: str, species_slug: str, kind: FormKind) -> str:
    """Short chip label for a form.

    Args:
        slug: Variety's /pokemon name, e.g. "charizard-mega-x" (str).
        species_slug: Species name (str).
        kind: The form's kind (FormKind).

    Returns:
        E.g. "Alolan", "Mega X", "Gigantamax", "Galarian Zen" (str).
    """
    tokens = slug.removeprefix(species_slug).strip("-").split("-")
    if kind == "regional":
        head = next(REGIONS[t] for t in tokens if t in REGIONS)
        rest = [t for t in tokens if t not in REGIONS]
    elif kind == "gmax":
        head, rest = "Gigantamax", [t for t in tokens if t != "gmax"]
    else:
        head, rest = "Mega", [t for t in tokens if t != "mega"]
    words = [w.upper() if len(w) == 1 else w.capitalize() for w in rest]
    return " ".join([head, *words])
