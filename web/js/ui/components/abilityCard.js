import { infoCard } from "./infoCard.js";

/**
 * Show a card with an ability's name and description.
 * @param {{name: string, description?: string}} ability Ability to describe.
 * @returns {HTMLDialogElement} The open dialog.
 */
export function showAbilityCard({ name, description }) {
  return infoCard({ title: name, body: description || "No description available." });
}
