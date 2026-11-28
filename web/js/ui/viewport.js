/**
 * Keep --app-height equal to the visual viewport so the iOS keyboard shrinks the layout instead of scrolling it.
 * @param {HTMLElement} [root] Element receiving the CSS variable.
 * @returns {void}
 */
export function trackViewport(root = document.documentElement) {
  const vv = window.visualViewport;
  if (!vv) return;
  const update = () => {
    root.style.setProperty("--app-height", `${vv.height}px`);
    window.scrollTo(0, 0);
  };
  vv.addEventListener("resize", update);
  vv.addEventListener("scroll", update);
  update();
}
