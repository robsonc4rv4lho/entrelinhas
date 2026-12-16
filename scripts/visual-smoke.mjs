import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";

const base = process.env.VISUAL_BASE_URL || "http://127.0.0.1:4173/entrelinhas/";
await mkdir("visual-evidence", { recursive: true });
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(`pageerror: ${error.stack || error.message}`));
page.on("console", (message) => { if (message.type() === "error") errors.push(`console: ${message.text()}`); });
page.on("requestfailed", (request) => errors.push(`requestfailed: ${request.url()} — ${request.failure()?.errorText}`));

try {
  await page.goto(base, { waitUntil: "networkidle", timeout: 45000 });
  await page.locator("#welcome-title").waitFor({ state: "visible", timeout: 15000 });
  await page.screenshot({ path: "visual-evidence/01-welcome-mobile.png", fullPage: true });
  await page.getByRole("button", { name: /começar sem cadastro/i }).click();
  await page.getByRole("heading", { name: /como foi estar/i }).waitFor({ timeout: 15000 });
  await page.screenshot({ path: "visual-evidence/02-home-mobile.png", fullPage: true });

  await page.getByRole("button", { name: /começar uma pausa/i }).click();
  const phase = page.locator('strong[aria-live="polite"]');
  await phase.waitFor({ state: "visible" });
  await page.screenshot({ path: "visual-evidence/03-breath-rest-mobile.png", fullPage: true });
  await page.getByRole("button", { name: "Começar", exact: true }).click();
  if ((await phase.innerText()).trim() !== "INSPIRE") throw new Error("Pausa não iniciou na fase INSPIRE");
  await page.screenshot({ path: "visual-evidence/04-breath-inspire-mobile.png", fullPage: true });
  await page.waitForTimeout(4300);
  if ((await phase.innerText()).trim() !== "EXPIRE") throw new Error("Pausa não avançou para a fase EXPIRE");
  await page.screenshot({ path: "visual-evidence/05-breath-expire-mobile.png", fullPage: true });
  await page.getByRole("button", { name: "Pausar", exact: true }).click();
  if ((await phase.innerText()).trim() !== "PAUSA") throw new Error("Estado de pausa não foi refletido na interface");
  await page.screenshot({ path: "visual-evidence/06-breath-paused-mobile.png", fullPage: true });

  await page.goto(new URL("login", base).toString(), { waitUntil: "networkidle" });
  await page.screenshot({ path: "visual-evidence/07-login-mobile.png", fullPage: true });

  await page.setViewportSize({ width: 1365, height: 900 });
  await page.goto(base, { waitUntil: "networkidle" });
  await page.screenshot({ path: "visual-evidence/08-welcome-desktop.png", fullPage: true });
  await page.locator("#welcome-title").waitFor({ state: "visible" });
  await page.getByRole("button", { name: /começar sem cadastro/i }).click();
  await page.getByRole("heading", { name: /como foi estar/i }).waitFor();
  await page.screenshot({ path: "visual-evidence/09-home-desktop.png", fullPage: true });
  console.log("Visual smoke passed. Screenshots saved in visual-evidence/.");
} catch (error) {
  await page.screenshot({ path: "visual-evidence/failure.png", fullPage: true }).catch(() => {});
  const diagnostics = [
    `URL: ${page.url()}`,
    `TITLE: ${await page.title().catch(() => "")}`,
    `BODY: ${(await page.locator("body").innerText().catch(() => "")).slice(0, 6000)}`,
    "BROWSER ERRORS:",
    ...errors,
    "TEST ERROR:",
    error instanceof Error ? error.stack || error.message : String(error),
  ].join("\\n");
  await writeFile("visual-evidence/diagnostics.txt", diagnostics);
  console.error(diagnostics);
  throw error;
} finally {
  await browser.close();
}
