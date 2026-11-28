/**
 * Create an element. Text children are added as text nodes (never innerHTML).
 * @param {string} tag Tag name.
 * @param {Record<string, any>} [attrs] Attributes; `class`, `dataset`, `on*` handlers and `text` are special-cased.
 * @param {Array<Node|string>} [children] Child nodes or strings.
 * @returns {HTMLElement} The new element.
 */
export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === false || value == null) continue;
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key === "dataset") Object.assign(node.dataset, value);
    else if (key.startsWith("on")) node.addEventListener(key.slice(2).toLowerCase(), value);
    else node.setAttribute(key, value === true ? "" : value);
  }
  node.append(...children);
  return node;
}

/**
 * Remove all children of a node.
 * @param {Node} node Node to empty.
 * @returns {void}
 */
export function clear(node) {
  node.replaceChildren();
}

const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * Create an SVG element (no innerHTML).
 * @param {string} tag SVG tag name.
 * @param {Record<string, string|number>} [attrs] Attributes set via setAttribute.
 * @param {Element[]} [children] Child SVG elements.
 * @returns {SVGElement} The new element.
 */
export function svg(tag, attrs = {}, children = []) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  node.append(...children);
  return node;
}
