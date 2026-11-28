import { svg } from "../dom.js";

/**
 * Build the pokéball icon.
 * @param {number} [size] Width and height in px.
 * @returns {SVGElement} Decorative <svg> element.
 */
export function pokeball(size = 96) {
  const stroke = { stroke: "#000", "stroke-width": 6 };
  return svg("svg", { viewBox: "0 0 100 100", width: size, height: size, "aria-hidden": "true", focusable: "false" }, [
    svg("circle", { cx: 50, cy: 50, r: 46, fill: "#fff", ...stroke }),
    svg("path", { d: "M4 50a46 46 0 0 1 92 0z", fill: "#e8484d", ...stroke }),
    svg("line", { x1: 4, y1: 50, x2: 96, y2: 50, ...stroke }),
    svg("circle", { cx: 50, cy: 50, r: 13, fill: "#fff", ...stroke }),
  ]);
}
