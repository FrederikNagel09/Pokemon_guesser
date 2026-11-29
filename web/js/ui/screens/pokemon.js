import { GENERATIONS, STAT_LABELS, STAT_MAX } from "../../config.js";
import { evolutionStages, evolvesLines, formView, genOf, howLabel, machineLabel, moveLevelLabel, moveValueLabel, resolveMove, statTotal } from "../../core/dex.js";
import { poolFor } from "../../core/generations.js";
import { multiplierLabel, typeMatchups } from "../../core/types.js";
import { loadDex, loadItems, loadMoves } from "../../services/data.js";
import { showAbilityCard } from "../components/abilityCard.js";
import { backIcon, iconButton } from "../components/iconButton.js";
import { showItemCard } from "../components/itemCard.js";
import { el } from "../dom.js";

// Bumped on every mount/unmount so a slow load never renders into a newer page.
let token = 0;
// The cry that is playing, stopped on unmount
let audio = null;

/**
 * Build a colored type badge.
 * @param {string|null} type Type name, e.g. "Fire"; null gives "-".
 * @param {string} [mult] Optional multiplier label shown after the name.
 * @returns {HTMLElement|string} The badge.
 */
function typeBadge(type, mult) {
  if (!type) return "-";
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
 * Open an evolution item's card (items.json loads on first use).
 * @param {string} slug Item slug.
 * @param {string} name Label to show if the item is missing.
 * @returns {void}
 */
function openItem(slug, name) {
  loadItems()
    .then((items) => showItemCard(items[slug], name))
    .catch(() => showItemCard(undefined, name));
}

/**
 * List how the Pokémon evolves, one method per line; items are tappable.
 * @param {Array<{label: string, item?: string}>} evolves Evolution methods.
 * @returns {HTMLElement|string} The list, or "-" when it does not evolve.
 */
function evolvesList(evolves) {
  const lines = evolvesLines(evolves);
  if (lines.length === 0) return "-";
  return el(
    "ul",
    { class: "mon-abilities" },
    lines.map(({ text, item }) =>
      el("li", {}, [item ? el("button", { class: "mon-ability", type: "button", "aria-haspopup": "dialog", text, onClick: () => openItem(item, text) }) : text]),
    ),
  );
}

/**
 * Build the info table (type, abilities, matchups, catch rate, growth rate, evolution methods).
 * @param {object} dex Detail entry from dex{n}.json.
 * @param {{types: string[], abilities: Array<object>}} view The selected form.
 * @returns {HTMLTableElement} The table.
 */
function infoTable(dex, view) {
  const { weak, resist, immune } = typeMatchups(view.types);
  const rows = [
    ["Type", badgeRow(view.types.map((t) => typeBadge(t)))],
    ["Abilities", abilityList(view.abilities)],
    ["Weaknesses", badgeRow(weak.map((m) => typeBadge(m.type, multiplierLabel(m.mult))))],
    ["Resists", badgeRow(resist.map((m) => typeBadge(m.type, multiplierLabel(m.mult))))],
    ["Immunities", badgeRow(immune.map((t) => typeBadge(t)))],
    ["Catch rate", String(dex.catch_rate)],
    ["Growth rate", dex.growth_rate],
    ["Evolves", evolvesList(dex.evolves)],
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
 * The method goes above the arrow when a stage shares one; branches with different methods show it on each card.
 * @param {object} tree Evolution tree.
 * @param {number} currentId Id of the shown Pokémon.
 * @param {Map<number, {name: string, image: string, sprite?: string}>} byId All Pokémon by id.
 * @param {(id: number) => void} onOpen Opens another Pokémon.
 * @returns {HTMLElement|null} The section, or null without evolutions.
 */
function evolutionSection(tree, currentId, byId, onOpen) {
  if (tree.children.length === 0) return null;
  const stages = evolutionStages(tree).map((stage, i) => {
    const labels = [...new Set(stage.map(({ how }) => howLabel(how)))];
    const shared = labels.length === 1 ? labels[0] : null;
    const arrow =
      i > 0
        ? el("span", { class: "evo-step" }, [shared ? el("span", { class: "evo-step__label", text: shared }) : "", el("span", { class: "evo-arrow", "aria-hidden": "true", text: "→" })])
        : "";
    const cards = stage.map(({ id, how }) => {
      const p = byId.get(id);
      const content = [
        el("img", { class: "evo-mon__img", src: p?.sprite ?? p?.image ?? "", alt: "", width: 64, height: 64, loading: "lazy" }),
        el("span", { class: "evo-mon__name", text: p?.name ?? `#${id}` }),
        shared === null && how ? el("span", { class: "evo-mon__level", text: howLabel(how) }) : "",
      ];
      return id === currentId || !p
        ? el("div", { class: "evo-mon evo-mon--current", "aria-current": "page" }, content)
        : el("button", { class: "evo-mon", type: "button", onClick: () => onOpen(id) }, content);
    });
    return [arrow, el("div", { class: "evo-stage" }, cards)];
  });
  return el("section", { class: "mon-section" }, [el("h2", { text: "Evolutions" }), el("div", { class: "evo-chain" }, stages.flat())]);
}

/**
 * Build one moves table.
 * @param {Array<number|[number|string, number]>} rows Move ids, or [level/machine, id] pairs.
 * @param {number} gen Generation of the move set (for past power/accuracy).
 * @param {object} table moves.json.
 * @param {{head: string, cell: (value: number|string) => string}|null} first Leading column, or null for none.
 * @param {string} emptyText Shown instead of an empty table.
 * @returns {HTMLElement} The table or a muted note.
 */
function movesTable(rows, gen, table, first, emptyText) {
  if (rows.length === 0) return el("p", { class: "mon-muted moves-empty", text: emptyText });
  const cols = [...(first ? [[first.head, "moves-level"]] : []), ["Move"], ["Type"], ["Pow.", "moves-num"], ["Acc.", "moves-num"]];
  const head = el("thead", {}, [el("tr", {}, cols.map(([text, cls]) => el("th", { scope: "col", class: cls, text })))]);
  const body = el(
    "tbody",
    {},
    rows.map((row) => {
      const [value, id] = Array.isArray(row) ? row : [null, row];
      const move = resolveMove(id, gen, table);
      return el("tr", {}, [
        ...(first ? [el("td", { class: "moves-level", text: first.cell(value) })] : []),
        el("td", { text: move.name }),
        el("td", {}, [typeBadge(move.type)]),
        el("td", { class: "moves-num", text: moveValueLabel(move.power) }),
        el("td", { class: "moves-num", text: moveValueLabel(move.accuracy) }),
      ]);
    }),
  );
  return el("table", { class: "moves" }, [head, body]);
}

const PANELS = ["Level-up", "TM", "HM", "Tutor & Egg"];

/**
 * Build the four swipeable move panels for one generation's move set.
 * @param {{gen: number, level: Array, tm: Array, hm: Array, tutor: number[], egg: number[]}} set Move set.
 * @param {object} table moves.json.
 * @returns {HTMLElement[]} One element per panel, in PANELS order.
 */
function movePanels(set, table) {
  const { gen } = set;
  return [
    movesTable(set.level, gen, table, { head: "Lv.", cell: moveLevelLabel }, "No level-up moves"),
    movesTable(set.tm, gen, table, { head: "TM", cell: (v) => machineLabel("TM", v) }, "No TMs"),
    gen >= 7 ? el("p", { class: "mon-muted moves-empty", text: "No HMs in this generation" }) : movesTable(set.hm, gen, table, { head: "HM", cell: (v) => machineLabel("HM", v) }, "No HMs"),
    el("div", { class: "moves-sub" }, [
      el("h3", { text: "Tutor" }),
      el("p", { class: "mon-muted moves-note", text: `All games in gen ${gen}` }),
      movesTable(set.tutor, gen, table, null, "No tutor moves"),
      el("h3", { text: "Egg" }),
      movesTable(set.egg, gen, table, null, "No egg moves"),
    ]),
  ];
}

/**
 * Build the moves section: generation toggle, panel tabs and a horizontal scroll-snap track.
 * @param {Array<{gen: number, game: string}>} sets Move sets by generation.
 * @param {object} table moves.json.
 * @param {{gen: number|null, panel: number}} state Selected generation and panel; updated in place so a form switch keeps them.
 * @returns {HTMLElement} The section.
 */
function movesSection(sets, table, state) {
  const section = el("section", { class: "mon-section" }, [el("h2", { text: "Moves" })]);
  if (sets.length === 0) {
    section.append(el("p", { class: "mon-muted", text: "No move data" }));
    return section;
  }
  const game = el("p", { class: "mon-muted moves-game" });
  const panels = PANELS.map((label) => el("div", { class: "moves-panel", role: "tabpanel", "aria-label": label }));
  const track = el("div", { class: "moves-track" }, panels);
  const panelTabs = PANELS.map((label, i) =>
    el("button", { class: "tab moves-panel-tab", type: "button", role: "tab", text: label, onClick: () => track.scrollTo({ left: i * track.clientWidth, behavior: "smooth" }) }),
  );
  const markPanel = (index) => {
    state.panel = index;
    panelTabs.forEach((b, i) => b.setAttribute("aria-selected", String(i === index)));
  };
  // The active tab follows the swipe position
  track.addEventListener("scroll", () => markPanel(Math.round(track.scrollLeft / Math.max(1, track.clientWidth))), { passive: true });

  const genButtons = sets.map((set) => el("button", { class: "tab moves-tab", type: "button", text: String(set.gen), "aria-label": `Generation ${set.gen}`, onClick: () => show(set) }));
  const show = (set) => {
    state.gen = set.gen;
    genButtons.forEach((b, i) => b.setAttribute("aria-pressed", String(sets[i] === set)));
    game.textContent = `Gen ${set.gen} · ${set.game}`;
    movePanels(set, table).forEach((content, i) => panels[i].replaceChildren(content));
  };
  show(sets.find((s) => s.gen === state.gen) ?? sets[sets.length - 1]);
  markPanel(state.panel);
  // Restore the panel once the track has a width
  requestAnimationFrame(() => {
    track.scrollLeft = state.panel * track.clientWidth;
  });

  // The generation toggle only appears when there is something to switch between
  const tabs = sets.length > 1 ? el("div", { class: "tabs moves-tabs", role: "group", "aria-label": "Generation" }, genButtons) : "";
  section.append(tabs, game, el("div", { class: "tabs moves-panel-tabs", role: "tablist", "aria-label": "Move list" }, panelTabs), track);
  return section;
}

/**
 * Build the cry button; it shows as pressed while playing and disables itself if audio fails.
 * @param {string|null} url Cry audio URL.
 * @returns {HTMLButtonElement|string} The button, or "" without a cry.
 */
function cryButton(url) {
  if (!url) return "";
  const button = el("button", { class: "mon-hero__btn mon-cry", type: "button", "aria-label": "Play cry", "aria-pressed": "false", text: "▶" });
  const fail = () => {
    button.disabled = true;
    button.setAttribute("aria-pressed", "false");
    button.title = "Cry unavailable";
  };
  button.addEventListener("click", () => {
    audio?.pause();
    audio = new Audio(url);
    const mine = audio;
    const stop = () => {
      if (audio === mine) button.setAttribute("aria-pressed", "false");
    };
    mine.addEventListener("ended", stop);
    mine.addEventListener("pause", stop);
    mine.addEventListener("error", fail);
    button.setAttribute("aria-pressed", "true");
    mine.play().catch(fail);
  });
  return button;
}

export default {
  /**
   * Render one Pokémon's page; details load from dex{gen}.json and moves.json.
   * @param {HTMLElement} section Section to render into.
   * @param {{id: number, form?: string, back?: object}} params Pokémon id, optional form slug and the Pokédex state to return to.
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
    const baseSprite = p?.sprite ?? p?.image ?? "";
    const sprite = el("img", { class: "mon-sprite", src: baseSprite, alt: p?.name ?? "", width: 96, height: 96 });
    const hero = el("div", { class: "mon-hero" }, [sprite]);
    const status = el("p", { class: "mon-muted mon-status", text: "Loading…" });
    const body = el("div", { class: "mon-body" }, [hero, status]);
    section.append(header, body);
    section.scrollTop = 0; // the section is reused when following evolution links

    const gen = genOf(ctx.pokedex, params.id);
    if (!p || gen === null) {
      status.textContent = "Unknown Pokémon";
      return;
    }
    // A missing move table only costs names and numbers, not the whole page
    Promise.all([loadDex(gen), loadMoves().catch(() => ({}))])
      .then(([entries, table]) => {
        if (mine !== token) return;
        const dex = entries.get(params.id);
        if (!dex) throw new Error(`No Pokédex entry for ${params.id}`);
        const moveState = { gen: null, panel: 0 };
        let shiny = false;
        let view = formView(dex, baseSprite, params.form ?? null);

        const shinyBtn = el("button", { class: "mon-hero__btn mon-shiny", type: "button", "aria-label": "Shiny", "aria-pressed": "false", text: "✨" });
        const showSprite = () => {
          shinyBtn.hidden = !view.shiny;
          if (!view.shiny) shiny = false;
          shinyBtn.setAttribute("aria-pressed", String(shiny));
          sprite.src = shiny ? view.shiny : view.sprite;
        };
        shinyBtn.addEventListener("click", () => {
          shiny = !shiny;
          showSprite();
        });
        hero.append(shinyBtn, cryButton(dex.cry));

        const forms = dex.forms ?? [];
        const chipFor = (slug, label) => el("button", { class: "form-chip", type: "button", dataset: { slug: slug ?? "" }, text: label, onClick: () => selectForm(slug) });
        const chips = forms.length > 0 ? el("div", { class: "form-chips", role: "group", "aria-label": "Form" }, [chipFor(null, "Normal"), ...forms.map((f) => chipFor(f.slug, f.label))]) : null;
        const details = el("div", { class: "mon-details" });
        const renderDetails = () => {
          chips?.querySelectorAll(".form-chip").forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.slug === (view.slug ?? ""))));
          showSprite();
          details.replaceChildren(
            ...[infoTable(dex, view), statsSection(view.stats), evolutionSection(dex.evolution, params.id, byId, open), movesSection(view.moves, table, moveState)].filter(Boolean),
          );
        };
        const selectForm = (slug) => {
          view = formView(dex, baseSprite, slug);
          renderDetails();
        };
        status.replaceWith(...[chips, details].filter(Boolean));
        renderDetails();
      })
      .catch((err) => {
        console.error(err);
        if (mine === token) status.textContent = "Could not load Pokédex data (needs internet)";
      });
  },

  /**
   * Invalidate any pending load and stop a playing cry.
   * @returns {void}
   */
  unmount() {
    token++;
    audio?.pause();
    audio = null;
  },
};
