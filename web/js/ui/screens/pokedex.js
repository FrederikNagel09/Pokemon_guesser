import { GENERATIONS } from "../../config.js";
import { filterPokedex } from "../../core/dex.js";
import { poolFor } from "../../core/generations.js";
import { backIcon, iconButton } from "../components/iconButton.js";
import { el } from "../dom.js";

/**
 * Build one grid cell: sprite, number and name.
 * @param {{id: number, name: string, image: string, sprite?: string}} p Pokémon.
 * @param {(id: number) => void} onOpen Called with the id when tapped.
 * @returns {HTMLLIElement} The cell.
 */
function dexCell(p, onOpen) {
  return el("li", { class: "dex-cell" }, [
    el("button", { class: "dex-cell__btn", type: "button", onClick: () => onOpen(p.id) }, [
      el("img", { class: "dex-cell__img", src: p.sprite ?? p.image, alt: "", width: 96, height: 96, loading: "lazy", decoding: "async" }),
      el("span", { class: "dex-cell__num", text: `#${p.id}` }),
      el("span", { class: "dex-cell__name", text: p.name }),
    ]),
  ]);
}

export default {
  /**
   * Render the Pokédex: search on top, generation sidebar on the left, scrollable sprite grid.
   * @param {HTMLElement} section Section to render into.
   * @param {{query?: string, scrollTop?: number}} params State to restore when coming back from a detail page.
   * @param {{pokedex: Record<number, Array<object>>, router: {show: Function}}} ctx Shared context.
   * @returns {void}
   */
  mount(section, params, ctx) {
    const all = poolFor(ctx.pokedex, GENERATIONS);
    const grid = el("ol", { class: "dex-grid", "aria-label": "Pokémon" });
    const empty = el("p", { class: "dex-empty", text: "No Pokémon found", hidden: true });
    const input = el("input", {
      class: "search__input dex-search",
      type: "search",
      placeholder: "Search name or number",
      "aria-label": "Search Pokémon",
      autocomplete: "off",
      autocorrect: "off",
      autocapitalize: "off",
      spellcheck: "false",
      enterkeyhint: "search",
    });
    let shown = all;
    const open = (id) => ctx.router.show("pokemon", { id, back: { query: input.value, scrollTop: grid.scrollTop } });
    // Cells are built once and reused while filtering
    const cells = new Map(all.map((p) => [p.id, dexCell(p, open)]));

    const genButtons = GENERATIONS.map((gen) =>
      el("button", { class: "dex-gen", type: "button", text: String(gen), "aria-label": `Generation ${gen}`, onClick: () => jumpTo(gen) }),
    );
    // Highlight the generation of the topmost visible row (only for the unfiltered list)
    const syncActive = () => {
      let active = input.value.trim() ? null : GENERATIONS[0];
      if (active !== null) {
        const base = grid.firstElementChild?.offsetTop ?? 0;
        for (const gen of GENERATIONS) {
          const first = ctx.pokedex[gen]?.[0];
          if (first && cells.get(first.id).offsetTop - base <= grid.scrollTop + 8) active = gen;
        }
      }
      genButtons.forEach((b, i) => b.setAttribute("aria-current", String(GENERATIONS[i] === active)));
    };
    const render = () => {
      shown = filterPokedex(input.value, all);
      grid.replaceChildren(...shown.map((p) => cells.get(p.id)));
      empty.hidden = shown.length > 0;
      grid.scrollTop = 0;
      syncActive();
    };
    const jumpTo = (gen) => {
      if (input.value) {
        input.value = "";
        render();
      }
      const first = ctx.pokedex[gen]?.[0];
      if (first) grid.scrollTop = cells.get(first.id).offsetTop - grid.firstElementChild.offsetTop;
      syncActive();
    };

    input.addEventListener("input", render);
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && shown.length > 0) open(shown[0].id);
    });
    grid.addEventListener("scroll", syncActive, { passive: true });

    const header = el("header", { class: "dex-header" }, [iconButton({ label: "Back to start", icon: backIcon(), onClick: () => ctx.router.show("start") }), input]);
    const sidebar = el("nav", { class: "dex-gens", "aria-label": "Generations" }, [el("span", { class: "dex-gens__label", text: "Gen" }), ...genButtons]);
    section.append(header, sidebar, el("div", { class: "dex-main" }, [grid, empty]));

    input.value = params.query ?? "";
    render();
    grid.scrollTop = params.scrollTop ?? 0;
    syncActive();
  },

  /**
   * Nothing to release (listeners live on elements the router removes).
   * @returns {void}
   */
  unmount() {},
};
