import { GENERATIONS, STAT_LABELS, STAT_MAX } from "../../config.js";
import { evolutionStages, evolveLabel, genOf, moveLevelLabel, moveValueLabel, statTotal } from "../../core/dex.js";
import { poolFor } from "../../core/generations.js";
import { multiplierLabel, typeMatchups } from "../../core/types.js";
import { loadDex } from "../../services/data.js";
import { showAbilityCard } from "../components/abilityCard.js";
import { backIcon, iconButton } from "../components/iconButton.js";
import { el } from "../dom.js";

// Bumped on every mount/unmount so a slow load never renders into a newer page.
let token = 0;

/**
 * Build a colored type badge.
 * @param {string} type Type name, e.g. "Fire".
 * @param {string} [mult] Optional multiplier label shown after the name.
 * @returns {HTMLElement} The badge.
 */
function typeBadge(type, mult) {
  return el("span", { class: "type-badge", dataset: { type: type.toLowerCase() } }, [type, mult ? el("span", { class: "type-badge__mult", text: ` ${mult}` }) : ""]);
}

/**
 * Wrap badges in a row, or "-" when there are none.
 * @param {HTMLElement[]} badges Type badges.
 * @returns {HTMLElement|string} The row or "-".
 */
function badgeRow(badges) {
  return badges.length === 0 ? "-" : el("span", { class: "mon-types" }, badges);
}

/**
 * List abilities one per line; tapping one opens its description card.
 * @param {Array<{name: string, hidden: boolean, description?: string}>} abilities The Pokémon's abilities.
 * @returns {HTMLElement} The list.
 */
function abilityList(abilities) {
  return el(
    "ul",
    { class: "mon-abilities" },
    abilities.map((a) =>
      el("li", {}, [
        el("button", { class: "mon-ability", type: "button", "aria-haspopup": "dialog", onClick: () => showAbilityCard(a) }, [
          a.name,
          a.hidden ? el("span", { class: "mon-ability__hidden", text: " (hidden)" }) : "",
        ]),
      ]),
    ),
  );
}

/**
 * Build the info table (type, abilities, matchups, catch rate, growth rate, evolve level).
 * @param {object} dex Detail entry from dex{n}.json.
 * @returns {HTMLTableElement} The table.
 */
function infoTable(dex) {
  const { weak, resist, immune } = typeMatchups(dex.types);
  const rows = [
    ["Type", badgeRow(dex.types.map((t) => typeBadge(t)))],
    ["Abilities", abilityList(dex.abilities)],
    ["Weaknesses", badgeRow(weak.map((m) => typeBadge(m.type, multiplierLabel(m.mult))))],
    ["Resists", badgeRow(resist.map((m) => typeBadge(m.type, multiplierLabel(m.mult))))],
    ["Immunities", badgeRow(immune.map((t) => typeBadge(t)))],
    ["Catch rate", String(dex.catch_rate)],
    ["Growth rate", dex.growth_rate],
    ["Levels up", evolveLabel(dex.evolve_levels)],
  ];
  return el("table", { class: "mon-info" }, [el("tbody", {}, rows.map(([label, value]) => el("tr", {}, [el("th", { scope: "row", text: label }), el("td", {}, [value])])))]);
}

/**
 * Build the base stat bars with the total last.
 * @param {number[]} stats Six base stats.
 * @returns {HTMLElement} The section.
 */
function statsSection(stats) {
  const row = (label, value, bar) =>
    el("div", { class: "stat-row" }, [
      el("span", { class: "stat-row__label", text: label }),
      el("span", { class: "stat-row__value", text: String(value) }),
      bar ? el("span", { class: "stat-row__track" }, [el("span", { class: "stat-row__bar", style: `width: ${Math.min(100, (value / STAT_MAX) * 100)}%` })]) : el("span"),
    ]);
  return el("section", { class: "mon-section" }, [
    el("h2", { text: "Base stats" }),
    ...stats.map((value, i) => row(STAT_LABELS[i], value, true)),
    el("div", { class: "stat-row stat-row--total" }, [el("span", { class: "stat-row__label", text: "Total" }), el("span", { class: "stat-row__value", text: String(statTotal(stats)) }), el("span")]),
  ]);
}

/**
 * Build the evolution chain as stages of links; the current Pokémon is highlighted, not a link.
 * @param {object} tree Evolution tree.
 * @param {number} currentId Id of the shown Pokémon.
 * @param {Map<number, {name: string, image: string, sprite?: string}>} byId All Pokémon by id.
 * @param {(id: number) => void} onOpen Opens another Pokémon.
 * @returns {HTMLElement|null} The section, or null without evolutions.
 */
function evolutionSection(tree, currentId, byId, onOpen) {
  if (tree.children.length === 0) return null;
  const stages = evolutionStages(tree).map((stage, i) => [
    i > 0 ? el("span", { class: "evo-arrow", "aria-hidden": "true", text: "→" }) : "",
    el(
      "div",
      { class: "evo-stage" },
      stage.map(({ id, level }) => {
        const p = byId.get(id);
        const content = [
          el("img", { class: "evo-mon__img", src: p?.sprite ?? p?.image ?? "", alt: "", width: 64, height: 64, loading: "lazy" }),
          el("span", { class: "evo-mon__name", text: p?.name ?? `#${id}` }),
          level ? el("span", { class: "evo-mon__level", text: `Lv. ${level}` }) : "",
        ];
        return id === currentId || !p
          ? el("div", { class: "evo-mon evo-mon--current", "aria-current": "page" }, content)
          : el("button", { class: "evo-mon", type: "button", onClick: () => onOpen(id) }, content);
      }),
    ),
  ]);
  return el("section", { class: "mon-section" }, [el("h2", { text: "Evolutions" }), el("div", { class: "evo-chain" }, stages.flat())]);
}

/**
 * Build level-up moves with one toggle per generation (latest selected).
 * @param {Array<{gen: number, game: string, moves: Array<[number, string, string, number|null, number|null]>}>} sets
 *   Move sets by generation; each move is [level, name, type, power, accuracy].
 * @returns {HTMLElement} The section.
 */
function movesSection(sets) {
  const section = el("section", { class: "mon-section" }, [el("h2", { text: "Level-up moves" })]);
  if (sets.length === 0) {
    section.append(el("p", { class: "mon-muted", text: "No level-up moves" }));
    return section;
  }
  const game = el("p", { class: "mon-muted moves-game" });
  const body = el("tbody");
  const buttons = sets.map((set) => el("button", { class: "tab moves-tab", type: "button", text: String(set.gen), "aria-label": `Generation ${set.gen}`, onClick: () => show(set) }));
  const show = (set) => {
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(sets[i] === set)));
    game.textContent = `Gen ${set.gen} · ${set.game}`;
    body.replaceChildren(
      ...set.moves.map(([level, name, type, power, accuracy]) =>
        el("tr", {}, [
          el("td", { class: "moves-level", text: moveLevelLabel(level) }),
          el("td", { text: name }),
          el("td", {}, [typeBadge(type)]),
          el("td", { class: "moves-num", text: moveValueLabel(power) }),
          el("td", { class: "moves-num", text: moveValueLabel(accuracy) }),
        ]),
      ),
    );
  };
  show(sets[sets.length - 1]);
  const cols = [["Lv."], ["Move"], ["Type"], ["Pow.", "moves-num"], ["Acc.", "moves-num"]];
  const head = el("thead", {}, [el("tr", {}, cols.map(([text, cls]) => el("th", { scope: "col", class: cls, text })))]);
  // The generation toggle only appears when there is something to switch between
  const tabs = sets.length > 1 ? el("div", { class: "tabs moves-tabs", role: "group", "aria-label": "Generation" }, buttons) : "";
  section.append(tabs, game, el("table", { class: "moves" }, [head, body]));
  return section;
}

export default {
  /**
   * Render one Pokémon's page; details load from dex{gen}.json.
   * @param {HTMLElement} section Section to render into.
   * @param {{id: number, back?: object}} params Pokémon id and the Pokédex state to return to.
   * @param {{pokedex: Record<number, Array<object>>, router: {show: Function}}} ctx Shared context.
   * @returns {void}
   */
  mount(section, params, ctx) {
    const mine = ++token;
    const byId = new Map(poolFor(ctx.pokedex, GENERATIONS).map((p) => [p.id, p]));
    const p = byId.get(params.id);
    const back = () => ctx.router.show("pokedex", params.back ?? {});
    const open = (id) => ctx.router.show("pokemon", { id, back: params.back });
    const header = el("header", { class: "page-header mon-header" }, [
      iconButton({ label: "Back to Pokédex", icon: backIcon(), onClick: back }),
      el("h1", { class: "page-title" }, [el("span", { class: "mon-header__num", text: `#${params.id}` }), ` ${p?.name ?? ""}`]),
    ]);
    const status = el("p", { class: "mon-muted mon-status", text: "Loading…" });
    const body = el("div", { class: "mon-body" }, [el("img", { class: "mon-sprite", src: p?.sprite ?? p?.image ?? "", alt: p?.name ?? "", width: 96, height: 96 }), status]);
    section.append(header, body);
    section.scrollTop = 0; // the section is reused when following evolution links

    const gen = genOf(ctx.pokedex, params.id);
    if (!p || gen === null) {
      status.textContent = "Unknown Pokémon";
      return;
    }
    loadDex(gen)
      .then((entries) => {
        if (mine !== token) return;
        const dex = entries.get(params.id);
        if (!dex) throw new Error(`No Pokédex entry for ${params.id}`);
        status.replaceWith(...[infoTable(dex), statsSection(dex.stats), evolutionSection(dex.evolution, params.id, byId, open), movesSection(dex.moves)].filter(Boolean));
      })
      .catch((err) => {
        console.error(err);
        if (mine === token) status.textContent = "Could not load Pokédex data (needs internet)";
      });
  },

  /**
   * Invalidate any pending load.
   * @returns {void}
   */
  unmount() {
    token++;
  },
};
