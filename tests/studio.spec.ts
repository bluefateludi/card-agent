import { expect, test, type Page, type Download } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { unzipSync } from "fflate";

const preview = (page: Page) => page.locator(".preview-card .print");
async function readDownload(download: Download) {
  const file = await download.path();
  if (!file) throw new Error("The download did not complete.");
  return readFile(file);
}
function checkPng(data: Buffer, w: number, h: number) {
  expect(data.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  expect(data.readUInt32BE(16)).toBe(w);
  expect(data.readUInt32BE(20)).toBe(h);
  expect(data.length).toBeGreaterThan(6000);
}
test("editable bilingual draft and file import survive reload", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "English" }).click();
  await page
    .locator('input[type="file"]')
    .setInputFiles({
      name: "research.md",
      mimeType: "text/markdown",
      buffer: Buffer.from("# Notes\nA small experiment."),
    });
  await expect(page.getByLabel("Source text")).toHaveValue(/# Notes/);
  await page.getByRole("button", { name: "Next card" }).click();
  await page.getByRole("button", { name: "Edit card" }).click();
  await page.getByLabel("Title", { exact: true }).fill("An edited card");
  await page.getByRole("button", { name: "Orbit", exact: true }).click();
  await page.getByRole("button", { name: "Ocean", exact: true }).click();
  await page.getByRole("button", { name: "Mono", exact: true }).click();
  await page.getByRole("combobox").selectOption("square");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(preview(page)).toContainText("An edited card");
  await expect(preview(page)).toHaveClass(/t-orbit p-ocean f-mono r-square/);
  await expect(page.getByLabel("Source text")).toHaveValue(
    "# Notes\nA small experiment.",
  );
});
test("custom Chat Completions request validates results and keeps prior cards on errors", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "English" }).click();
  await page.getByLabel("Source text").fill("Spaced practice improves recall.");
  await page.getByRole("button", { name: "Generate cards" }).click();
  await page.getByLabel("Base URL").fill("https://provider.example/v1");
  await page.getByLabel("Model name").fill("my-model");
  await page.getByLabel("API Key").fill("synthetic-test-key");
  await page.getByRole("button", { name: "Save settings" }).click();
  let answer = JSON.stringify([
    {
      topic: "Learning",
      title: "Spacing matters",
      body: "Return to the material over time.",
    },
  ]);
  let calls = 0;
  await page.route(
    "https://provider.example/v1/chat/completions",
    async (route) => {
      const request = route.request();
      expect(request.headers().authorization).toBe("Bearer synthetic-test-key");
      expect(request.postDataJSON().model).toBe("my-model");
      expect(request.postDataJSON().messages.at(-1).content).toContain(
        "Spaced practice",
      );
      calls++;
      await route.fulfill({
        json: {
          id: "chatcmpl-demo",
          object: "chat.completion",
          created: 1,
          model: "my-model",
          choices: [
            {
              index: 0,
              message: { role: "assistant", content: answer },
              finish_reason: "stop",
            },
          ],
          usage: { prompt_tokens: 9, completion_tokens: 12, total_tokens: 21 },
        },
      });
    },
  );
  await page.getByRole("button", { name: "Generate cards" }).click();
  await expect(preview(page)).toContainText("Spacing matters");
  answer = "[]";
  await page.getByRole("button", { name: "Generate cards" }).click();
  await expect(page.getByRole("status")).toContainText("invalid card set");
  await expect(preview(page)).toContainText("Spacing matters");
  expect(calls).toBe(2);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(
    "synthetic-test-key",
  );
});
test("single and zipped PNG exports match the chosen dimensions", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "English" }).click();
  for (const [format, w, h] of [
    ["portrait", 1080, 1440],
    ["square", 1080, 1080],
    ["wide", 1600, 900],
  ] as const) {
    await page.getByRole("combobox").selectOption(format);
    const result = page.waitForEvent("download");
    await page.getByRole("button", { name: "PNG", exact: true }).click();
    checkPng(await readDownload(await result), w, h);
  }
  const batch = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export set" }).click();
  const files = unzipSync(await readDownload(await batch));
  expect(Object.keys(files)).toEqual([
    "cardagent-01.png",
    "cardagent-02.png",
    "cardagent-03.png",
  ]);
  for (const data of Object.values(files))
    checkPng(Buffer.from(data), 1600, 900);
});
test("mobile canvas and all five templates fit dense bilingual cards", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "English" }).click();
  await page.getByRole("button", { name: "Edit card" }).click();
  await page
    .getByLabel("Title", { exact: true })
    .fill("量子计算与信息科学".repeat(10));
  await page
    .getByRole("textbox", { name: "Body", exact: true })
    .fill("From evidence to practice. 研究细节。".repeat(14).slice(0, 320));
  for (const template of [
    "Field Notes",
    "Orbit",
    "Gazette",
    "Bauhaus",
    "Notebook",
  ]) {
    await page.getByRole("button", { name: template, exact: true }).click();
    for (const format of ["portrait", "square", "wide"]) {
      await page.getByRole("combobox").selectOption(format);
      const fits = await preview(page)
        .locator(".print-copy")
        .evaluate(
          (el) =>
            el.scrollHeight <= el.clientHeight + 1 &&
            el.scrollWidth <= el.clientWidth + 1,
        );
      expect(fits, template + "/" + format).toBe(true);
    }
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
