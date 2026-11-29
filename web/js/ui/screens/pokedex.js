import { GENERATIONS } from "../../config.js";
import { filterPokedex } from "../../core/dex.js";
import { applyFilters, DEFAULT_FILTER, isFiltered, sortValue } from "../../core/dexFilter.js";
import { showFilterDialog } from "../components/filterDialog.js";
import { backIcon, filterIcon, iconButton } from "../components/iconButton.js";
import { el } from "../dom.js";

/**
 * Build one grid cell: sprite, number, name and (while sorting by a stat) the stat value.
 * @param {{id: number, name: string, image: string, sprite?: string}} p Pokémon.
 * @param {(id: number) => void} onOpen Called with the id when tapped.
 * @returns {{li: HTMLLIElement, stat: HTMLElement}} The cell and its stat line.
 */
function dexCell(p, onOpen) {
  const stat = el("span", { class: "dex-cell__stat", hidden: true });
  const li = el("li", { class: "dex-cell" }, [
    el("button", { class: "dex-cell__btn", type: "button", onClick: () => onOpen(p.id) }, [
      el("img", { class: "dex-cell__img", src: p.sprite ?? p.image, alt: "", width: 96, height: 96, loading: "lazy", decoding: "async" }),
      el("span", { class: "dex-cell__num", text: `#${p.id}` }),
      el("span", { class: "dex-cell__name", text: p.name }),
      stat,
    ]),
  ]);
  return { li, stat };
}

export default {
  /**
   * Render the Pokédex: search and filter on top, generation sidebar on the left, scrollable sprite grid.
   * Sorted by number, the generation buttons scroll; sorted by a stat, they filter to one generation.
   * @param {HTMLElement} section Section to render into.
   * @param {{query?: string, scrollTop?: number, filter?: object}} params State to restore when coming back from a detail page.
   * @param {{pokedex: Record<number, Array<object>>, router: {show: Function}}} ctx Shared context.
   * @returns {void}
   */
  mount(section, params, ctx) {
    const genById = new Map(GENERATIONS.flatMap((g) => (ctx.pokedex[g] ?? []).map((p) => [p.id, g])));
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
    let filter = { ...DEFAULT_FILTER, ...(params.filter ?? {}) };
    let shown = [];
    const byStat = () => filter.sort !== "id";
    const open = (id) => ctx.router.show("pokemon", { id, back: { query: input.value, scrollTop: grid.scrollTop, filter } });
    // Cells are built once and reused while filtering
    const cells = new Map(applyFilters(ctx.pokedex).map((p) => [p.id, dexCell(p, open)]));

    const filterBtn = iconButton({ label: "Filter and sort", icon: filterIcon(), onClick: () => showFilterDialog(filter, applyFilter) });
    filterBtn.classList.add("dex-filter-btn");
    const genButtons = GENERATIONS.map((gen) =>
      el("button", { class: "dex-gen", type: "button", text: String(gen), "aria-label": `Generation ${gen}`, onClick: () => pickGen(gen) }),
    );

    // Number sort: highlight the generation of the topmost visible row; stat sort: the filtered generation
    const syncActive = () => {
      let active = null;
      if (byStat()) active = filter.gen;
      else if (!input.value.trim() && shown.length > 0) {
        const base = grid.firstElementChild?.offsetTop ?? 0;
        active = genById.get(shown[0].id);
        for (const p of shown) {
          if (cells.get(p.id).li.offsetTop - base > grid.scrollTop + 8) break;
          active = genById.get(p.id);
        }
      }
      genButtons.forEach((b, i) => b.setAttribute("aria-current", String(GENERATIONS[i] === active)));
    };
    const render = () => {
      const list = applyFilters(ctx.pokedex, { ...filter, gen: byStat() ? filter.gen : null });
      shown = filterPokedex(input.value, list);
      grid.replaceChildren(
        ...shown.map((p) => {
          const cell = cells.get(p.id);
          cell.stat.hidden = !byStat();
          if (byStat()) cell.stat.textContent = String(sortValue(p, filter.sort));
          return cell.li;
        }),
      );
      empty.hidden = shown.length > 0;
      filterBtn.classList.toggle("dex-filter-btn--active", isFiltered(filter));
      grid.scrollTop = 0;
      syncActive();
    };
    const applyFilter = (next) => {
      filter = next;
      render();
    };
    const pickGen = (gen) => {
      if (byStat()) {
        applyFilter({ ...filter, gen: filter.gen === gen ? null : gen });
        return;
      }
      if (input.value) {
        input.value = "";
        render();
      }
      const first = shown.find((p) => genById.get(p.id) === gen);
      if (first) grid.scrollTop = cells.get(first.id).li.offsetTop - grid.firstElementChild.offsetTop;
      syncActive();
    };

    input.addEventListener("input", render);
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && shown.length > 0) open(shown[0].id);
    });
    grid.addEventListener("scroll", syncActive, { passive: true });

    const header = el("header", { class: "dex-header" }, [iconButton({ label: "Back to start", icon: backIcon(), onClick: () => ctx.router.show("start") }), input, filterBtn]);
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
