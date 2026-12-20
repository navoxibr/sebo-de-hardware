import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";
import { formatarData, formatarPreco } from "@/lib/format";

const ROTULOS_ANTIGOS = [
  ["breadcrumb.tsx", 'aria-label="breadcrumb"'],
  ["breadcrumb.tsx", '<span className="sr-only">More</span>'],
  ["carousel.tsx", 'aria-roledescription="carousel"'],
  ["carousel.tsx", 'aria-roledescription="slide"'],
  ["carousel.tsx", '<span className="sr-only">Previous slide</span>'],
  ["carousel.tsx", '<span className="sr-only">Next slide</span>'],
  ["pagination.tsx", 'aria-label="pagination"'],
  ["pagination.tsx", 'text = "Previous"'],
  ["pagination.tsx", 'aria-label="Go to previous page"'],
  ["pagination.tsx", 'text = "Next"'],
  ["pagination.tsx", 'aria-label="Go to next page"'],
  ["pagination.tsx", '<span className="sr-only">More pages</span>'],
  ["dialog.tsx", '<span className="sr-only">Close</span>'],
  ["dialog.tsx", "\n          Close\n"],
  ["sheet.tsx", '<span className="sr-only">Close</span>'],
  ["spinner.tsx", 'aria-label="Loading"'],
] as const;

test("rótulos dos componentes de UI estão em português", async () => {
  for (const [arquivo, rotulo] of ROTULOS_ANTIGOS) {
    const fonte = await readFile(resolve(process.cwd(), "components/ui", arquivo), "utf8");
    expect(fonte, `${arquivo} ainda contém ${rotulo}`).not.toContain(rotulo);
  }
});

test("moeda e data usam o formato brasileiro e o fuso de São Paulo", () => {
  expect(formatarPreco(123456)).toMatch(/R\$\s1\.234,56/);
  expect(formatarData("2026-12-17T01:00:00.000Z")).toBe("16 de dezembro de 2026");
  expect(formatarData("2026-12-17")).toBe("17 de dezembro de 2026");
});

test("rodapé leva aos termos e à política pública de privacidade", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");

  const rodape = page.getByRole("contentinfo");
  await expect(rodape.getByRole("link", { name: "Termos de uso" })).toHaveAttribute("href", "/termos");
  await expect(rodape.getByRole("link", { name: "Política de privacidade" })).toHaveAttribute("href", "/privacidade");

  const emailSuporte = process.env.NEXT_PUBLIC_EMAIL_SUPORTE?.trim();
  const contato = rodape.getByRole("link", { name: "Fale com o suporte" });
  if (emailSuporte) {
    await expect(contato).toHaveAttribute("href", `mailto:${emailSuporte}`);
  } else {
    await expect(contato).toHaveCount(0);
  }

  await rodape.getByRole("link", { name: "Política de privacidade" }).click();
  await expect(page).toHaveURL(/\/privacidade$/);
  await expect(page.getByRole("heading", { name: "Política de privacidade", exact: true })).toBeVisible();
  await expect(page.getByText(/está em revisão/)).toBeVisible();

  await page.getByRole("contentinfo").getByRole("link", { name: "Termos de uso" }).click();
  await expect(page).toHaveURL(/\/termos$/);
  await expect(page.getByRole("heading", { name: "Termos de uso", exact: true })).toBeVisible();
});

test("gaveta de filtros tem um botão de fechar em português", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/c/placas-de-video");
  await page.getByRole("button", { name: /Todos os filtros/ }).click();
  await expect(page.getByRole("button", { name: "Fechar" })).toBeVisible();
});
