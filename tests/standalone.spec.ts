import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { unzipSync } from "fflate";

const render = path.resolve("skills/cardagent/scripts/render.mjs");
test("Agent CLI delivers one movable HTML that edits, saves and exports offline", async ({
  page,
  context,
}, info) => {
  const dir = info.outputPath("agent");
  const recipient = info.outputPath("recipient");
  await Promise.all([
    mkdir(dir, { recursive: true }),
    mkdir(recipient, { recursive: true }),
  ]);
  const input = path.join(dir, "deck.json"),
    output = path.join(recipient, "deck.html");
  const special = "报价 </script> & “$&”";
  await writeFile(
    input,
    JSON.stringify({
      locale: "en",
      cards: [
        { topic: "Notes", title: special, body: "A bilingual note." },
        { topic: "Review", title: "Second card", body: "Ready for handoff." },
      ],
    }),
  );
  execFileSync(process.execPath, [render, input, output], { cwd: dir });
  const requests: string[] = [];
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url());
  });
  await context.setOffline(true);
  await page.goto(pathToFileURL(output).href);
  const preview = page.locator(".preview-card .print");
  await expect(preview.getByRole("heading")).toHaveText(special);
  await expect(preview.locator("img")).toHaveJSProperty("complete", true);
  await page
    .getByRole("textbox", { name: "Title", exact: true })
    .fill("Human revision");
  await page.getByLabel("Format").selectOption("wide");
  await page.getByLabel("Palette").selectOption("ocean");
  const save = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save HTML copy" }).click();
  const copy = path.join(recipient, "edited.html");
  await (await save).saveAs(copy);
  await page.goto(pathToFileURL(copy).href);
  await expect(preview.getByRole("heading")).toHaveText("Human revision");
  await expect(preview).toHaveClass(/p-ocean.*r-wide/);
  const single = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export PNG" }).click();
  const png = await readFile((await (await single).path())!);
  expect(png.subarray(1, 4).toString()).toBe("PNG");
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1600, 900]);
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(preview.getByRole("heading")).toHaveText("Second card");
  const batch = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export set" }).click();
  const zipped = unzipSync(await readFile((await (await batch).path())!));
  expect(Object.keys(zipped)).toEqual(["cardagent-01.png", "cardagent-02.png"]);
  expect(Buffer.compare(png, Buffer.from(zipped["cardagent-01.png"]))).toBe(0);
  expect(requests).toEqual([]);
});
test("studio exports only editable deck fields", async ({ page }, info) => {
  await page.goto("/");
  await page.getByRole("button", { name: "English" }).click();
  await page.getByLabel("Source text").fill("Private source marker");
  const downloaded = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save HTML", exact: true }).click();
  const out = info.outputPath("studio.html");
  await (await downloaded).saveAs(out);
  await page.goto(pathToFileURL(out).href);
  const data = JSON.parse(
    (await page.locator("#cardagent-data").textContent())!,
  );
  expect(Object.keys(data).sort()).toEqual([
    "cards",
    "font",
    "format",
    "locale",
    "palette",
    "template",
  ]);
  await expect(page.locator(".preview-card h2")).toContainText("Make room");
  expect(await readFile(out, "utf8")).not.toContain("Private source marker");
});
