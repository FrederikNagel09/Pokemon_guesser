import { el, svg } from "../dom.js";

/**
 * Build a trophy icon.
 * @returns {SVGElement} Decorative <svg> element.
 */
export function trophyIcon() {
  const attrs = { fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" };
  return svg("svg", { viewBox: "0 0 24 24", width: 24, height: 24, "aria-hidden": "true", focusable: "false", ...attrs }, [
    svg("path", { d: "M8 4h8v6a4 4 0 0 1-8 0z" }),
    svg("path", { d: "M8 6H4a4 4 0 0 0 4 5M16 6h4a4 4 0 0 1-4 5" }),
    svg("path", { d: "M12 14v4M8 20h8" }),
  ]);
}

/**
 * Build a progression (bar chart) icon.
 * @returns {SVGElement} Decorative <svg> element.
 */
export function progressIcon() {
  const attrs = { fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" };
  return svg("svg", { viewBox: "0 0 24 24", width: 24, height: 24, "aria-hidden": "true", focusable: "false", ...attrs }, [
    svg("path", { d: "M4 20h16" }),
    svg("path", { d: "M7 16v-4M12 16V8M17 16V5" }),
  ]);
}

/**
 * Build an icon-only button.
 * @param {{label: string, icon: SVGElement, onClick: () => void}} options Accessible label, icon node and click handler.
 * @returns {HTMLButtonElement} The button.
 */
export function iconButton({ label, icon, onClick }) {
  return el("button", { class: "icon-btn", type: "button", "aria-label": label, onClick }, [icon]);
}

/**
 * Build a close (✕) icon.
 * @returns {SVGElement} Decorative <svg> element.
 */
export function closeIcon() {
  const attrs = { fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round" };
  return svg("svg", { viewBox: "0 0 24 24", width: 24, height: 24, "aria-hidden": "true", focusable: "false", ...attrs }, [svg("path", { d: "M6 6l12 12M18 6L6 18" })]);
}

/**
 * Build a back (chevron left) icon.
 * @returns {SVGElement} Decorative <svg> element.
 */
export function backIcon() {
  const attrs = { fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" };
  return svg("svg", { viewBox: "0 0 24 24", width: 24, height: 24, "aria-hidden": "true", focusable: "false", ...attrs }, [svg("path", { d: "M15 5l-7 7 7 7" })]);
}

/**
 * Build a Pokédex (book) icon.
 * @returns {SVGElement} Decorative <svg> element.
 */
export function dexIcon() {
  const attrs = { fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" };
  return svg("svg", { viewBox: "0 0 24 24", width: 24, height: 24, "aria-hidden": "true", focusable: "false", ...attrs }, [
    svg("path", { d: "M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2z" }),
    svg("path", { d: "M5 18a2 2 0 0 1 2-2h12" }),
    svg("path", { d: "M9 8h6" }),
  ]);
}

/**
 * Build a filter (funnel) icon.
 * @returns {SVGElement} Decorative <svg> element.
 */
export function filterIcon() {
  const attrs = { fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" };
  return svg("svg", { viewBox: "0 0 24 24", width: 24, height: 24, "aria-hidden": "true", focusable: "false", ...attrs }, [svg("path", { d: "M4 5h16l-6 7v6l-4 2v-8z" })]);
}

/**
 * Build a team (group of people) icon.
 * @returns {SVGElement} Decorative <svg> element.
 */
export function teamIcon() {
  const attrs = { fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" };
  return svg("svg", { viewBox: "0 0 24 24", width: 24, height: 24, "aria-hidden": "true", focusable: "false", ...attrs }, [
    svg("circle", { cx: 9, cy: 8, r: 3 }),
    svg("path", { d: "M3 20a6 6 0 0 1 12 0" }),
    svg("circle", { cx: 17, cy: 9, r: 2.5 }),
    svg("path", { d: "M16 14a5 5 0 0 1 6 5" }),
  ]);
}
