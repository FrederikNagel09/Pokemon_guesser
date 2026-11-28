import { clear } from "./dom.js";

/**
 * Create a router that shows one <section data-screen="…"> at a time.
 * Each screen module exports { mount(sectionEl, params, ctx), unmount() }.
 * @param {HTMLElement} root Element containing the sections.
 * @param {Record<string, {mount: Function, unmount: Function}>} screens Screen modules by name.
 * @param {object} ctx Shared context passed to mount (pokemon, storage, …); `router` is added.
 * @returns {{show: (name: string, params?: object) => void}} Router.
 */
export function createRouter(root, screens, ctx) {
  let current = null;
  const router = {
    show(name, params = {}) {
      if (!screens[name]) throw new Error(`Unknown screen: ${name}`);
      if (current) {
        screens[current.name].unmount();
        clear(current.section);
        current.section.hidden = true;
      }
      const section = root.querySelector(`[data-screen="${name}"]`);
      section.hidden = false;
      screens[name].mount(section, params, { ...ctx, router });
      current = { name, section };
    },
  };
  return router;
}
