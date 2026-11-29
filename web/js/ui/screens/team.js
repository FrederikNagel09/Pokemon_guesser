import { GENERATIONS, TEAM_SIZE } from "../../config.js";
import { filterPokedex, formView, genOf, moveValueLabel, resolveMove } from "../../core/dex.js";
import { poolFor } from "../../core/generations.js";
import { optimizeMoves } from "../../core/moveOptimizer.js";
import { missingIn, movepoolOf, optimizableGens, pickGen, teamCoverage, teamDefense } from "../../core/team.js";
import { multiplierLabel } from "../../core/types.js";
import { loadDex, loadMoves } from "../../services/data.js";
import { backIcon, iconButton } from "../components/iconButton.js";
import { infoCard } from "../components/infoCard.js";
import { createSegmentTabs } from "../components/segmentTabs.js";
import { el } from "../dom.js";

const PICKER_LIMIT = 40;

// Bumped on every mount/unmount so slow loads never render into a newer page.
let token = 0;

/**
 * Build a small colored type badge.
 * @param {string|null} type Type name; null gives "-".
 * @returns {HTMLElement|string} The badge.
 */
function typeBadge(type) {
  return type ? el("span", { class: "type-badge", dataset: { type: type.toLowerCase() }, text: type }) : "-";
}

/**
 * Show a search dialog over all Pokémon.
 * @param {Array<{id: number, name: string, image: string, sprite?: string}>} all All Pokémon by id.
 * @param {(id: number) => void} onPick Called with the chosen id.
 * @returns {void}
 */
function showPicker(all, onPick) {
  const list = el("ul", { class: "team-picker__list" });
  const input = el("input", { class: "search__input", type: "search", placeholder: "Search name or number", "aria-label": "Search Pokémon", autocomplete: "off", spellcheck: "false" });
  const dialog = infoCard({ title: "Add Pokémon", body: el("div", { class: "team-picker" }, [input, list]), className: "team-picker-dialog" });
  const pick = (id) => {
    dialog.close();
    onPick(id);
  };
  const render = () => {
    const shown = filterPokedex(input.value, all).slice(0, PICKER_LIMIT);
    list.replaceChildren(
      ...shown.map((p) =>
        el("li", {}, [
          el("button", { class: "team-picker__item", type: "button", onClick: () => pick(p.id) }, [
            el("img", { src: p.sprite ?? p.image, alt: "", width: 40, height: 40, loading: "lazy" }),
            el("span", { class: "team-picker__num", text: `#${p.id}` }),
            el("span", { text: p.name }),
          ]),
        ]),
      ),
    );
  };
  input.addEventListener("input", render);
  input.addEventListener("keydown", (event) => {
    const first = filterPokedex(input.value, all)[0];
    if (event.key === "Enter" && first) pick(first.id);
  });
  render();
  input.focus();
}

export default {
  /**
   * Render the team builder: six slots, defense and coverage grids, and the move optimizer.
   * Types and stats come from gen{n}.json; dex{n}.json loads in the background for forms and move sets.
   * @param {HTMLElement} section Section to render into.
   * @param {object} _params Unused.
   * @param {{pokedex: Record<number, Array<object>>, storage: object, router: {show: Function}}} ctx Shared context.
   * @returns {void}
   */
  mount(section, _params, ctx) {
    const mine = ++token;
    const all = poolFor(ctx.pokedex, GENERATIONS);
    const byId = new Map(all.map((p) => [p.id, p]));
    const dexes = new Map(); // gen -> Map<id, dex entry>
    let table = null; // moves.json once loaded
    let busy = false;
    const saved = ctx.storage.getTeam();
    const team = { members: saved.members.filter((m) => byId.has(m.id)), gen: saved.gen };

    /**
     * Combine a stored member with its list entry and (once loaded) its dex entry.
     * @param {{id: number, form?: string, moves?: number[]}} member Stored member.
     * @returns {{id: number, name: string, sprite: string, types: string[], stats: number[], gen: number, sets: Array<object>|undefined, forms: Array<object>, moves?: number[]}} Resolved member.
     */
    const resolve = (member) => {
      const p = byId.get(member.id);
      const baseGen = genOf(ctx.pokedex, member.id);
      const dex = dexes.get(baseGen)?.get(member.id);
      const form = member.form ? dex?.forms?.find((f) => f.slug === member.form) : null;
      const view = dex ? formView(dex, p.sprite ?? p.image, form?.slug ?? null) : null;
      return {
        id: member.id,
        name: form ? form.name : p.name,
        sprite: view?.sprite ?? p.sprite ?? p.image,
        types: view?.types ?? p.types ?? [],
        stats: view?.stats ?? p.stats ?? [0, 0, 0, 0, 0, 0],
        gen: form?.gen ?? baseGen,
        sets: dexes.has(baseGen) ? (view?.moves ?? []) : undefined,
        forms: dex?.forms ?? [],
        moves: member.moves,
      };
    };

    const save = () => ctx.storage.setTeam({ members: team.members, gen: team.gen });
    // Any change to the team or generation makes the computed moves stale
    const changed = () => {
      team.members.forEach((m) => delete m.moves);
      save();
      refresh();
    };

    const showMember = (index) => {
      const r = resolve(team.members[index]);
      let dialog = null;
      const close = () => dialog.close();
      const chips =
        r.forms.length > 0
          ? el(
              "div",
              { class: "form-chips" },
              [{ slug: null, label: "Normal" }, ...r.forms].map((f) =>
                el("button", {
                  class: "form-chip",
                  type: "button",
                  "aria-pressed": String((team.members[index].form ?? null) === f.slug),
                  text: f.label,
                  onClick: () => {
                    if (f.slug) team.members[index].form = f.slug;
                    else delete team.members[index].form;
                    close();
                    changed();
                  },
                }),
              ),
            )
          : "";
      const actions = el("div", { class: "team-member__actions" }, [
        el("button", {
          class: "btn",
          type: "button",
          text: "Replace",
          onClick: () => {
            close();
            showPicker(all, (id) => {
              team.members[index] = { id };
              changed();
            });
          },
        }),
        el("button", {
          class: "btn",
          type: "button",
          text: "Remove",
          onClick: () => {
            team.members.splice(index, 1);
            close();
            changed();
          },
        }),
      ]);
      dialog = infoCard({ title: r.name, body: el("div", { class: "team-member" }, [chips, actions]) });
    };

    const slotsView = (resolved) =>
      el(
        "ol",
        { class: "team-slots", "aria-label": "Team" },
        Array.from({ length: TEAM_SIZE }, (_, i) => {
          const r = resolved[i];
          if (!r) {
            const add = () =>
              showPicker(all, (id) => {
                team.members.push({ id });
                changed();
              });
            return el("li", {}, [
              el("button", { class: "team-slot team-slot--empty", type: "button", onClick: add, disabled: i > resolved.length }, [el("span", { class: "team-slot__plus", text: "+" }), "Add"]),
            ]);
          }
          return el("li", {}, [
            el("button", { class: "team-slot", type: "button", "aria-haspopup": "dialog", onClick: () => showMember(i) }, [
              el("img", { class: "team-slot__img", src: r.sprite, alt: "", width: 64, height: 64 }),
              el("span", { class: "team-slot__name", text: r.name }),
              el("span", { class: "mon-types team-slot__types" }, r.types.map(typeBadge)),
            ]),
          ]);
        }),
      );

    const defenseView = (resolved) =>
      el("section", { class: "mon-section" }, [
        el("h2", { text: "Defense" }),
        el("p", { class: "mon-muted team-note", text: "Weak / resist (incl. immune) per attacking type. Red: shared weakness." }),
        el(
          "div",
          { class: "team-grid" },
          teamDefense(resolved).map((row) =>
            el("div", { class: `team-cell${row.shared ? " team-cell--bad" : ""}` }, [
              typeBadge(row.type),
              el("span", { class: "team-cell__value", text: `${row.weak} / ${row.resist + row.immune}` }),
            ]),
          ),
        ),
      ]);

    const coverageView = (resolved) => {
      const fromMoves = table && resolved.length > 0 && resolved.some((r) => r.moves?.length);
      const types = fromMoves
        ? resolved.flatMap((r) => (r.moves ?? []).map((id) => (table[id]?.class === "status" ? null : resolveMove(id, team.gen, table).type)).filter(Boolean))
        : resolved.flatMap((r) => r.types);
      return el("section", { class: "mon-section" }, [
        el("h2", { text: "Coverage" }),
        el("p", { class: "mon-muted team-note", text: `Best hit on each type from ${fromMoves ? "the chosen moves" : "the team's own types"}. Red: nothing super-effective.` }),
        el(
          "div",
          { class: "team-grid" },
          teamCoverage(types).map((row) =>
            el("div", { class: `team-cell${row.gap ? " team-cell--bad" : ""}` }, [
              typeBadge(row.type),
              el("span", { class: "team-cell__value", text: row.best === 0 ? "-" : multiplierLabel(row.best) }),
            ]),
          ),
        ),
      ]);
    };

    const optimizerView = (resolved) => {
      const gens = optimizableGens(resolved);
      const loaded = resolved.every((r) => r.sets);
      const panel = el("section", { class: "mon-section" }, [el("h2", { text: "Moves" })]);
      if (gens.length === 0) {
        panel.append(el("p", { class: "mon-muted", text: "Add Pokémon to calculate moves" }));
        return panel;
      }
      const warn = (g) => loaded && missingIn(resolved.map((r) => ({ id: r.id, moves: r.sets })), g).length > 0;
      const tabs = createSegmentTabs({
        options: gens.map((g) => ({ id: String(g), label: warn(g) ? `${g}⚠` : String(g) })),
        selected: String(team.gen),
        label: "Generation to optimize for",
        onSelect: (id) => {
          if (Number(id) === team.gen) return;
          team.gen = Number(id);
          changed();
        },
      });
      tabs.el.classList.add("team-gens");
      const button = el("button", { class: "btn btn--primary", type: "button", text: busy ? "Calculating…" : "Calculate optimal moves", disabled: busy || !loaded, onClick: calculate });
      panel.append(el("p", { class: "mon-muted team-note", text: "Generation (⚠ = some Pokémon have no move data there)" }), tabs.el, button);
      if (!loaded) panel.append(el("p", { class: "mon-muted team-note", text: "Loading move data…" }));
      if (table && resolved.some((r) => r.moves)) {
        panel.append(
          ...resolved.map((r) =>
            el("div", { class: "team-moves" }, [
              el("h3", { text: r.name }),
              !(r.sets ?? []).some((s) => s.gen === team.gen)
                ? el("p", { class: "mon-muted", text: `No move data in Gen ${team.gen}` })
                : el(
                    "table",
                    { class: "moves" },
                    [
                      el(
                        "tbody",
                        {},
                        (r.moves ?? []).map((id) => {
                          const mv = resolveMove(id, team.gen, table);
                          return el("tr", {}, [
                            el("td", { text: mv.name }),
                            el("td", {}, [typeBadge(mv.type)]),
                            el("td", { class: "team-moves__class", text: table[id]?.class ?? "" }),
                            el("td", { class: "moves-num", text: moveValueLabel(mv.power) }),
                          ]);
                        }),
                      ),
                    ],
                  ),
            ]),
          ),
        );
      }
      return panel;
    };

    const calculate = () => {
      busy = true;
      render();
      loadMoves()
        .then((moves) => {
          if (mine !== token) return;
          table = moves;
          const resolved = team.members.map(resolve);
          const result = optimizeMoves(
            resolved.map((r) => ({ types: r.types, stats: r.stats, movepool: movepoolOf((r.sets ?? []).find((s) => s.gen === team.gen)) })),
            moves,
            team.gen,
          );
          team.members.forEach((m, i) => (m.moves = result[i]));
          save();
        })
        .catch((err) => console.error(err))
        .finally(() => {
          busy = false;
          if (mine === token) render();
        });
    };

    const content = el("div", { class: "mon-body team-body" });
    const render = () => {
      const resolved = team.members.map(resolve);
      const gens = optimizableGens(resolved);
      const next = team.gen === null ? (gens.at(-1) ?? null) : pickGen(gens, team.gen);
      if (next !== team.gen) {
        team.gen = next;
        save();
      }
      content.replaceChildren(slotsView(resolved), defenseView(resolved), coverageView(resolved), optimizerView(resolved));
    };

    // Background loads: dex files for the team's generations (forms, move sets) and moves.json when moves are saved
    const refresh = () => {
      render();
      loadData();
    };
    const loadData = () => {
      const gens = [...new Set(team.members.map((m) => genOf(ctx.pokedex, m.id)))].filter((g) => !dexes.has(g));
      const jobs = gens.map((g) =>
        loadDex(g)
          .then((entries) => dexes.set(g, entries))
          .catch(() => dexes.set(g, new Map())),
      );
      if (!table && team.members.some((m) => m.moves)) jobs.push(loadMoves().then((t) => (table = t)).catch(() => {}));
      if (jobs.length === 0) return;
      Promise.all(jobs).then(() => {
        if (mine === token) render();
      });
    };
    const header = el("header", { class: "page-header mon-header" }, [
      iconButton({ label: "Back to start", icon: backIcon(), onClick: () => ctx.router.show("start") }),
      el("h1", { class: "page-title", text: "Team builder" }),
    ]);
    section.append(header, content);
    section.scrollTop = 0;
    refresh();
  },

  /**
   * Invalidate pending loads.
   * @returns {void}
   */
  unmount() {
    token++;
  },
};
