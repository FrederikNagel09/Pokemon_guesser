import { el } from "../dom.js";
import { closeIcon, iconButton } from "./iconButton.js";

/**
 * Show a modal card with an ability's name and description; ✕, Escape or a backdrop tap closes it.
 * @param {{name: string, description?: string}} ability Ability to describe.
 * @returns {HTMLDialogElement} The open dialog (removed from the DOM when closed).
 */
export function showAbilityCard({ name, description }) {
  const close = () => dialog.close();
  const dialog = el("dialog", { class: "dialog ability-card", "aria-label": name }, [
    el("div", { class: "ability-card__head" }, [el("h2", { class: "dialog__title ability-card__title", text: name }), iconButton({ label: "Close", icon: closeIcon(), onClick: close })]),
    el("p", { class: "ability-card__text", text: description || "No description available." }),
  ]);
  // A click on the dialog element itself (not its content) is a backdrop tap
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) close();
  });
  dialog.addEventListener("close", () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}
