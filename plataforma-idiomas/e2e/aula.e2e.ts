import { expect, test } from "@playwright/test";

test.describe("Aula interactiva (modo demostración)", () => {
  test("saludo, error con pista, reintento correcto y traducción", async ({ page }) => {
    await page.goto("/aula?lang=fr&nivel=A1");
    await expect(page.getByTestId("engine-badge")).toContainText("demostración");

    // Saludo inicial de la tutora con AFI.
    const first = page.getByTestId("tutor-message").first();
    await expect(first).toHaveAttribute("data-status", "final");
    await expect(first.getByTestId("tutor-utterance").first()).toBeVisible();
    await expect(first.getByTestId("utterance-phonetic").first()).toBeVisible();

    // Traducción conmutable.
    await first.getByTestId("toggle-translation").first().click();
    await expect(first.getByTestId("utterance-translation").first()).toBeVisible();

    // Frase con error → pista, sin revelar la corrección.
    const input = page.getByTestId("composer-input");
    await input.fill("Je vais à le boulangerie pour acheter du pain.");
    await page.getByTestId("send-button").click();
    const card = page.getByTestId("feedback-card").last();
    await expect(card).toBeVisible();
    await expect(card.getByTestId("feedback-encouragement")).not.toBeEmpty();
    await expect(card.getByTestId("feedback-fragment")).toContainText("à le boulangerie");
    await expect(card.getByTestId("feedback-explanation")).not.toBeEmpty();
    await expect(card.getByTestId("feedback-retry")).not.toBeEmpty();
    await expect(card.getByTestId("feedback-correction")).toHaveCount(0);
    await expect(page.getByTestId("learner-error").last()).toContainText("à le boulangerie");

    // Reintento correcto.
    await card.getByTestId("retry-button").click();
    // «Corregir mi frase» recarga la frase original en el compositor.
    await expect(input).toHaveValue("Je vais à le boulangerie pour acheter du pain.");
    await expect(input).toBeFocused();
    await input.fill("Je vais à la boulangerie pour acheter du pain.");
    await page.getByTestId("send-button").click();
    await expect(page.getByTestId("tutor-message")).toHaveCount(3);
    const last = page.getByTestId("tutor-message").last();
    await expect(last).toHaveAttribute("data-status", "final");
    // Éxito: solo valida el esfuerzo, sin errores pendientes.
    await expect(last.getByTestId("feedback-encouragement")).toContainText("Ahora sí");
    await expect(last.getByTestId("feedback-error")).toHaveCount(0);

    await page.screenshot({ path: "test-results/aula-fr.png", fullPage: true });
  });

  test("pedir la respuesta revela la forma correcta", async ({ page }) => {
    await page.goto("/aula?lang=zh&nivel=A1");
    await expect(page.getByTestId("tutor-message").first()).toHaveAttribute("data-status", "final");
    await page.getByTestId("composer-input").fill("我想喝两咖啡。");
    await page.getByTestId("send-button").click();
    const card = page.getByTestId("feedback-card").last();
    await expect(card.getByTestId("feedback-fragment")).toContainText("两咖啡");
    await card.getByTestId("reveal-button").click();
    await expect(page.getByTestId("feedback-correction").last()).toContainText("两杯咖啡");
  });

  test("karaoke: la palabra activa avanza al reproducir", async ({ page }) => {
    await page.goto("/aula?lang=en&nivel=A1");
    const first = page.getByTestId("tutor-message").first();
    await expect(first).toHaveAttribute("data-status", "final");
    await first.getByTestId("play-utterance").first().click();
    await expect(first.locator("[data-active='true']").first()).toBeVisible({ timeout: 5000 });
  });
});
