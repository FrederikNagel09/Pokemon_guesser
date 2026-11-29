import { NAME_MAX } from "../../config.js";
import { cleanName } from "../../core/entry.js";
import { el } from "../dom.js";

/**
 * Show a modal dialog, optionally asking for a name.
 * @param {{title: string, message?: string, confirmLabel: string, cancelLabel?: string, askName?: boolean, initialName?: string}} options Texts and variant; `message` is an optional line under the title; no `cancelLabel` means it cannot be dismissed.
 * @returns {Promise<string|null>} Cleaned name ("" when `askName` is false) on confirm, null on cancel.
 */
export function showNameDialog({ title, message, confirmLabel, cancelLabel, askName = true, initialName = "" }) {
  return new Promise((resolve) => {
    const input = askName
      ? el("input", {
          class: "dialog__input",
          type: "text",
          maxlength: NAME_MAX,
          required: true,
          autocomplete: "off",
          autocorrect: "off",
          spellcheck: "false",
          "aria-label": "Your name",
          placeholder: "Your name",
          value: initialName,
        })
      : null;
    const cancel = cancelLabel ? el("button", { class: "btn", type: "button", text: cancelLabel }) : null;
    const form = el("form", { method: "dialog", class: "dialog__form" }, [
      el("h2", { class: "dialog__title", text: title }),
      ...(message ? [el("p", { class: "dialog__message", text: message })] : []),
      ...(input ? [input] : []),
      el("div", { class: "dialog__actions" }, [...(cancel ? [cancel] : []), el("button", { class: "btn btn--primary", type: "submit", text: confirmLabel })]),
    ]);
    const dialog = el("dialog", { class: "dialog", "aria-label": title }, [form]);
    let result = null;

    const finish = () => dialog.close();
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (input) {
        input.value = cleanName(input.value, NAME_MAX);
        if (!input.value) return input.reportValidity();
      }
      result = input ? input.value : "";
      finish();
    });
    cancel?.addEventListener("click", finish);
    // Escape cancels, unless the dialog must be answered
    dialog.addEventListener("cancel", (event) => {
      if (!cancel) event.preventDefault();
    });
    dialog.addEventListener("close", () => {
      dialog.remove();
      resolve(result);
    });

    document.body.append(dialog);
    dialog.showModal();
    input?.select();
  });
}
