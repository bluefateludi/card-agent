import { z } from "zod";
import {
  cardsSchema,
  locales,
  templates,
  formats,
  palettes,
  fonts,
} from "./model";

export const deckSchema = z.object({
  cards: cardsSchema,
  locale: z.enum(locales).default("zh"),
  template: z.enum(templates).default("atlas"),
  format: z.enum(formats).default("portrait"),
  palette: z.enum(palettes).default("forest"),
  font: z.enum(fonts).default("serif"),
});
export type Deck = z.infer<typeof deckSchema>;
export const dataTag = '<script id="cardagent-data" type="application/json">';
export function withDeck(html: string, deck: Deck) {
  const start = html.indexOf(dataTag);
  const end = html.indexOf("</script>", start + dataTag.length);
  if (start < 0 || end < 0) throw new Error("Invalid CardAgent document");
  // Script raw text ends at a literal closing tag, even for application/json.
  const json = JSON.stringify(deckSchema.parse(deck)).replace(/</g, "\\u003c");
  return html.slice(0, start + dataTag.length) + json + html.slice(end);
}
