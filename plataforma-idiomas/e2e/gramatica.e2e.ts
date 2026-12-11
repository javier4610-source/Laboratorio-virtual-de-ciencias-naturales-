import { expect, test } from "@playwright/test";

test.describe("Práctica de gramática", () => {
  test("sesión completa: cuatro pasos, pista, revelación y progreso guardado", async ({ page }) => {
    await page.goto("/gramatica?lang=fr");
    await expect(page.getByTestId("grammar-overview")).toBeVisible();
    await expect(page.getByTestId("grammar-point-item")).toHaveCount(10);
    await page.locator('[data-code="fr.articles.contraction_a"]').click();

    await expect(page.getByTestId("grammar-title")).toContainText("à + le = au");
    await expect(page).toHaveURL(/punto=fr\.articles\.contraction_a/);
    await expect(page.getByTestId("grammar-example")).toHaveCount(3);
    await expect(page.getByTestId("example-translation").first()).toHaveText("Voy al cine.");
    await page.getByTestId("toggle-translation").click();
    await expect(page.getByTestId("example-translation")).toHaveCount(0);
    await page.getByTestId("grammar-start").click();

    // 1 · Elegir: error típico → los cuatro pasos con la nota específica.
    const ex = page.getByTestId("grammar-exercise");
    await expect(ex).toHaveAttribute("data-kind", "choice");
    await ex.getByTestId("choice-option").filter({ hasText: /^à le$/ }).click();
    const fb = page.getByTestId("grammar-feedback");
    await expect(fb.getByTestId("feedback-encouragement")).not.toBeEmpty();
    await expect(fb.getByTestId("feedback-pinpoint")).toContainText("«à le»");
    await expect(fb.getByTestId("feedback-rule")).toContainText("siempre se contrae en «au»");
    await expect(fb.getByTestId("feedback-retry")).toContainText("Inténtalo otra vez");
    await ex.getByTestId("choice-option").filter({ hasText: /^au$/ }).click();
    await expect(page.getByTestId("exercise-correct")).toBeVisible();
    await page.getByTestId("exercise-next").click();

    // 2 · Completar, a la primera.
    await expect(page.getByTestId("grammar-progress")).toHaveText("2 / 6");
    await page.getByTestId("exercise-input").fill("aux");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("exercise-correct")).toBeVisible();
    await page.getByTestId("exercise-next").click();

    // 3 · Tres fallos: pista en el segundo, revelación en el tercero.
    const input = page.getByTestId("exercise-input");
    await input.fill("au");
    await page.getByTestId("exercise-check").click();
    await expect(page.getByTestId("feedback-rule")).toContainText("femenino");
    await input.fill("a le");
    await page.getByTestId("exercise-check").click();
    await expect(page.getByTestId("grammar-feedback")).toHaveAttribute("data-attempt", "2");
    await expect(page.getByTestId("feedback-retry")).toContainText("Pista: empieza por");
    await input.fill("dans");
    await page.getByTestId("exercise-check").click();
    await expect(page.getByTestId("feedback-reveal")).toContainText("Elle est à la boulangerie.");
    await expect(page.getByTestId("feedback-retry")).toHaveCount(0);
    await page.getByTestId("exercise-next").click();

    // 4 · Corregir la frase (viene precargada).
    await expect(input).toHaveValue("On se retrouve à le café ?");
    await input.fill("On se retrouve au café ?");
    await page.getByTestId("exercise-check").click();
    await expect(page.getByTestId("exercise-correct")).toBeVisible();
    await page.getByTestId("exercise-next").click();

    // 5 · Ordenar las palabras.
    for (const w of ["Il", "va", "au", "marché", "demain"]) {
      await page.getByTestId("order-chip").filter({ hasText: new RegExp(`^${w}$`) }).click();
    }
    await page.getByTestId("exercise-check").click();
    await expect(page.getByTestId("exercise-correct")).toContainText("Il va au marché demain");
    await page.getByTestId("exercise-next").click();

    // 6 · Elegir, a la primera.
    await page.getByTestId("choice-option").filter({ hasText: /^aux$/ }).click();
    await page.getByTestId("exercise-next").click();

    await expect(page.getByTestId("grammar-score")).toContainText("4 / 6");
    await page.getByRole("button", { name: "Todos los puntos" }).click();
    const item = page.locator('[data-code="fr.articles.contraction_a"]');
    await expect(item.getByRole("meter")).toHaveAttribute("aria-valuenow", "67");

    await page.reload();
    await expect(page.locator('[data-code="fr.articles.contraction_a"]').getByRole("meter")).toHaveAttribute("aria-valuenow", "67");
  });

  test("enlace directo a un punto de chino y explicaciones en inglés", async ({ page }) => {
    await page.goto("/gramatica?punto=zh.measure_words.bei");
    await expect(page.getByTestId("grammar-point")).toHaveAttribute("data-code", "zh.measure_words.bei");
    await expect(page.getByTestId("grammar-language")).toHaveValue("zh");
    await page.getByTestId("grammar-explain").selectOption("en");
    await expect(page.getByTestId("grammar-summary")).toContainText("measure word");
    await page.getByTestId("grammar-start").click();
    await expect(page.getByTestId("exercise-instruction")).not.toBeEmpty();
  });

  test("desde una corrección del aula se llega a la práctica de la regla", async ({ page }) => {
    await page.goto("/aula?lang=zh&nivel=A1");
    await expect(page.getByTestId("tutor-message").first()).toHaveAttribute("data-status", "final");
    await page.getByTestId("composer-input").fill("我想喝两咖啡。");
    await page.getByTestId("send-button").click();
    await page.getByTestId("feedback-card").last().getByTestId("reveal-button").click();
    const link = page.getByTestId("practice-rule-link").last();
    await expect(link).toHaveAttribute("href", "/gramatica?lang=zh&punto=zh.measure_words.bei");
    await link.click();
    await expect(page.getByTestId("grammar-point")).toHaveAttribute("data-code", "zh.measure_words.bei");
  });
});
