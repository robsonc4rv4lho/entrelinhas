import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const base = process.env.VISUAL_BASE_URL || "http://127.0.0.1:4173/entrelinhas/";
await mkdir("visual-evidence", { recursive: true });
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const page = await context.newPage();

try {
  await page.goto(base, { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: /este espaço está disponível para você/i }).waitFor();
  await page.screenshot({ path: "visual-evidence/01-welcome-mobile.png", fullPage: true });
  await page.locator("button.secondary").click();
  await page.getByRole("heading", { name: /como foi estar/i }).waitFor();
  await page.screenshot({ path: "visual-evidence/02-home-mobile.png", fullPage: true });

  await page.getByRole("button", { name: /começar uma pausa/i }).click();
  const phase = page.locator('[aria-live="polite"]');
  await phase.waitFor();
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

  await page.goto(new URL("login", base).toString(), { waitUntil: "domcontentloaded" });
  await page.screenshot({ path: "visual-evidence/07-login-mobile.png", fullPage: true });

  await page.setViewportSize({ width: 1365, height: 900 });
  await page.goto(base, { waitUntil: "domcontentloaded" });
  await page.screenshot({ path: "visual-evidence/08-welcome-desktop.png", fullPage: true });
  await page.getByRole("heading", { name: /este espaço está disponível para você/i }).waitFor();
  await page.locator("button.secondary").click();
  await page.getByRole("heading", { name: /como foi estar/i }).waitFor();
  await page.screenshot({ path: "visual-evidence/09-home-desktop.png", fullPage: true });
  console.log("Visual smoke passed. Screenshots saved in visual-evidence/.");
} finally {
  await browser.close();
}
