import { translate } from "./translations.js";
import { escapeHtml } from "../utils/telegram.js";

export function welcomeMessage(firstName, language = "en") {
  return translate(language, "welcome", {
    firstName: escapeHtml(firstName),
  });
}
