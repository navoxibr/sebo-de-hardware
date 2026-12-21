import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const baseUrl = process.env.BASE_URL ?? "http://localhost:4714";
const saida = fileURLToPath(new URL("../docs/screenshots/", import.meta.url));
await mkdir(saida, { recursive: true });

const browser = await chromium.launch({ headless: true });
try {
  for (const largura of [375, 768, 1440]) {
    const page = await browser.newPage({ viewport: { width: largura, height: 900 }, deviceScaleFactor: 1 });
    for (const [nome, rota] of [["vender", "/vender"], ["vender-anunciar", "/vender/anunciar"]]) {
      await page.goto(new URL(rota, baseUrl).toString(), { waitUntil: "networkidle" });
      await page.screenshot({ path: fileURLToPath(new URL(`../docs/screenshots/${nome}-${largura}.png`, import.meta.url)), fullPage: true });
    }
    await page.close();
  }
} finally {
  await browser.close();
}
