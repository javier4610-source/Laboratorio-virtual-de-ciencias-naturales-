import { expect, test } from "@playwright/test";

test.describe("Avatares y escenas interactivas", () => {
  test("el estudiante crea su avatar y aparece frente a Lía en la escena", async ({ page }) => {
    await page.goto("/avatar?lang=fr");
    await page.getByTestId("avatar-opt-hair-curly").click();
    await expect(page.getByTestId("avatar-opt-hair-curly")).toHaveAttribute("aria-checked", "true");
    await page.getByTestId("avatar-opt-glasses-round").click();
    await page.getByTestId("avatar-name").fill("Ana");
    await page.getByTestId("avatar-save").click();
    await expect(page.getByTestId("avatar-status")).toContainText("guardado");

    // Se conserva al recargar.
    await page.reload();
    await expect(page.getByTestId("avatar-name")).toHaveValue("Ana");
    await expect(page.getByTestId("avatar-opt-glasses-round")).toHaveAttribute("aria-checked", "true");

    await page.goto("/roleplay?lang=fr&escena=cafeteria");
    const stage = page.locator('[data-testid="tutor-stage"]:visible');
    await expect(stage).toHaveCount(1);
    await expect(stage).toContainText("Ana");
    await expect(stage.getByTestId("avatar-glasses")).toHaveCount(1);
    await expect(page.getByTestId("tutor-message").first()).toHaveAttribute("data-status", "final");

    // Sugerencias: un clic rellena el cuadro; al enviarla se cumple el objetivo y se celebra.
    const chip = page.getByTestId("suggestion-chip").first();
    await expect(chip).toHaveText("Bonjour !");
    await chip.click();
    await expect(page.getByTestId("composer-input")).toHaveValue("Bonjour !");
    await page.getByTestId("send-button").click();
    await expect(page.getByTestId("objective-celebration")).toContainText("Objetivo cumplido");
    await expect(page.getByTestId("scenario-progress")).toHaveAttribute("aria-valuenow", "1");
    await expect(page.getByTestId("learner-message").getByTestId("avatar")).toHaveCount(1);

    // Pista para el siguiente objetivo.
    await page.getByTestId("hint-button").click();
    await expect(page.getByTestId("hint-text")).toContainText("Pide una bebida");
    await expect(page.getByTestId("hint-text")).toContainText("voudrais");
  });

  test("Lía mueve la boca mientras habla", async ({ page }) => {
    await page.goto("/aula?lang=fr&nivel=A1");
    const first = page.getByTestId("tutor-message").first();
    await expect(first).toHaveAttribute("data-status", "final");
    await first.getByRole("button", { name: /escuchar|reproducir/i }).first().click();
    await expect(first.getByTestId("avatar")).toHaveAttribute("data-speaking", "true");
    await expect(first.locator('[data-testid="avatar-mouth"][data-open="true"]')).toHaveCount(1);
  });
});
