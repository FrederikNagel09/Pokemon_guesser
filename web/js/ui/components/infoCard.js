import { el } from "../dom.js";
import { closeIcon, iconButton } from "./iconButton.js";

/**
 * Show a modal info card with a title, optional icon and body; ✕, Escape or a backdrop tap closes it.
 * @param {{title: string, icon?: Node, body: Node|string, className?: string}} options Title, optional icon left of the title, body content and an extra class.
 * @returns {HTMLDialogElement} The open dialog (removed from the DOM when closed).
 */
export function infoCard({ title, icon, body, className = "" }) {
  const close = () => dialog.close();
  const dialog = el("dialog", { class: `dialog info-card ${className}`.trim(), "aria-label": title }, [
    el("div", { class: "info-card__head" }, [
      icon ? el("span", { class: "info-card__icon" }, [icon]) : el("span"),
      el("h2", { class: "dialog__title info-card__title", text: title }),
      iconButton({ label: "Close", icon: closeIcon(), onClick: close }),
    ]),
    typeof body === "string" ? el("p", { class: "info-card__text", text: body }) : el("div", { class: "info-card__body" }, [body]),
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
