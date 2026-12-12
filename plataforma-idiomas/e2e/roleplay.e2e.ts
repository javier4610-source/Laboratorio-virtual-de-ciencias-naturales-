import { expect, test } from "@playwright/test";

test.describe("Simulador de roleplay (modo demostración)", () => {
  test("cafetería en francés: objetivos, corrección dentro de la escena y cierre", async ({ page }) => {
    await page.goto("/roleplay?lang=fr");
    await expect(page.getByTestId("scenario-card")).toHaveCount(11);
    await page.locator('[data-slug="cafeteria"]').getByTestId("scenario-start").click();

    await expect(page).toHaveURL(/escena=cafeteria/);
    const brief = page.getByTestId("scenario-brief");
    await expect(brief).toContainText("En la cafetería");
    const objectives = page.getByTestId("scenario-objective");
    await expect(objectives).toHaveCount(3);
    await expect(page.getByTestId("tutor-message").first()).toHaveAttribute("data-status", "final");
    await expect(page.getByTestId("tutor-message").first()).toContainText("bienvenue");
    await expect(page.locator('[data-testid="scenario-objective"][data-met="true"]')).toHaveCount(0);

    const input = page.getByTestId("composer-input");
    const say = async (text: string, tutorMessages: number) => {
      await input.fill(text);
      await page.getByTestId("send-button").click();
      await expect(page.getByTestId("tutor-message")).toHaveCount(tutorMessages);
      await expect(page.getByTestId("tutor-message").last()).toHaveAttribute("data-status", "final");
    };

    await say("Bonjour !", 2);
    await expect(objectives.nth(0)).toHaveAttribute("data-met", "true");
    await expect(page.getByTestId("tutor-message").last()).toContainText("désirez");

    // Un error: Lía corrige en cuatro pasos y el objetivo espera al reintento.
    await say("Je voudrais aller à le café.", 3);
    await expect(page.getByTestId("feedback-card").last().getByTestId("feedback-fragment")).toContainText("à le café");
    await expect(objectives.nth(1)).toHaveAttribute("data-met", "false");
    await say("Je voudrais un café, s'il vous plaît.", 4);
    await expect(objectives.nth(1)).toHaveAttribute("data-met", "true");

    // Frase útil desde el panel lateral.
    await page.getByTestId("phrases-panel").getByText("C'est combien ?").click();
    await expect(input).toHaveValue("C'est combien ?");
    await page.getByTestId("send-button").click();
    await expect(page.getByTestId("scene-end")).toBeVisible();
    await expect(page.getByTestId("scene-score")).toContainText("3 de 3 objetivos");
    await expect(page.getByTestId("tutor-message").last()).toContainText("journée");
    await expect(page.getByTestId("scene-closed")).toBeVisible();
    await expect(input).toHaveCount(0);

    await page.getByTestId("scene-again").click();
    await expect(page.getByTestId("scene-end")).toHaveCount(0);
    await expect(page.locator('[data-testid="scenario-objective"][data-met="true"]')).toHaveCount(0);
    await expect(input).toBeVisible();
    await page.screenshot({ path: "test-results/roleplay-fr.png", fullPage: true });
  });

  test("entrevista en chino: se cierra al cumplir los objetivos", async ({ page }) => {
    await page.goto("/roleplay?lang=zh&escena=entrevista");
    await expect(page.getByTestId("tutor-message").first()).toHaveAttribute("data-status", "final");
    const input = page.getByTestId("composer-input");
    const lines = ["我叫安娜，现在在银行工作。", "我在银行工作了三年。", "这个工作的时间是怎么样的？"];
    for (const [i, text] of lines.entries()) {
      await input.fill(text);
      await page.getByTestId("send-button").click();
      await expect(page.getByTestId("tutor-message")).toHaveCount(i + 2);
      await expect(page.getByTestId("tutor-message").last()).toHaveAttribute("data-status", "final");
    }
    await expect(page.getByTestId("scene-score")).toContainText("3 de 3 objetivos");
  });

  test("debate en español (C1–C2): filtro por nivel y cierre al cumplir los objetivos", async ({ page }) => {
    await page.goto("/roleplay?lang=es");
    await page.getByTestId("scenario-filter-C").click();
    await expect(page.getByTestId("scenario-card")).toHaveCount(3);
    await page.locator('[data-slug="debate"]').getByTestId("scenario-start").click();
    await expect(page.getByTestId("scenario-brief")).toContainText("Panel debate");
    await expect(page.getByTestId("tutor-message").first()).toHaveAttribute("data-status", "final");
    const input = page.getByTestId("composer-input");
    const lines = [
      "Estoy a favor de la semana de cuatro días, porque reduce el estrés.",
      "Es cierto que algunos sectores tendrían dificultades, pero varios estudios demuestran lo contrario.",
      "En definitiva, es una reforma que merece la pena probar.",
    ];
    for (const [i, text] of lines.entries()) {
      await input.fill(text);
      await page.getByTestId("send-button").click();
      await expect(page.getByTestId("tutor-message")).toHaveCount(i + 2);
      await expect(page.getByTestId("tutor-message").last()).toHaveAttribute("data-status", "final");
    }
    await expect(page.getByTestId("scene-score")).toContainText("3 de 3 objetivos");
  });

  test("el aula enlaza con el simulador", async ({ page }) => {
    await page.goto("/aula?lang=en");
    await page.getByTestId("roleplay-link").click();
    await expect(page).toHaveURL(/\/roleplay\?lang=en/);
    await expect(page.getByTestId("roleplay-language")).toHaveValue("en");
  });
});
