import { readFile, writeFile } from "node:fs/promises";
import { resolve, extname } from "node:path";
import { deckSchema, withDeck } from "../lib/document";

async function main() {
  const args = process.argv.slice(2);
  if (args.length !== 2 || extname(args[1]).toLowerCase() !== ".html")
    throw new Error("Usage: node render.mjs <deck.json> <output.html>");
  const [input, output] = args;
  const data = await readFile(input, "utf8");
  const parsed = deckSchema.safeParse(JSON.parse(data.replace(/^\uFEFF/, "")));
  if (!parsed.success)
    throw new Error(
      parsed.error.issues
        .map((issue) => issue.path.join(".") + ": " + issue.message)
        .join("\n"),
    );
  const template = await readFile(
    new URL("../assets/cardagent.html", import.meta.url),
    "utf8",
  );
  await writeFile(output, withDeck(template, parsed.data), { flag: "wx" });
  console.log(resolve(output));
}
main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
