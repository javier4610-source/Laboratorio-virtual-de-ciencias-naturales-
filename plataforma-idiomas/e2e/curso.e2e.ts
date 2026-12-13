import { expect, test } from "@playwright/test";

test.describe("Curso guiado por módulos", () => {
  test("cada nivel se divide en 6 módulos y se avanza paso a paso y de módulo en módulo", async ({ page }) => {
    await page.goto("/curso?lang=fr");
    await expect(page.getByTestId("course-hero")).toBeVisible();
    for (const l of ["A1", "A2", "B1", "B2", "C1", "C2"]) await expect(page.getByTestId(`course-level-${l}`)).toBeVisible();
    await expect(page.getByTestId("course-module-card")).toHaveCount(6);

    // Abrir el módulo 1 de A1 y recorrer los seis pasos.
    await page.locator('[data-testid="course-module-card"][data-module="A1-1"]').click();
    await expect(page.getByTestId("course-module")).toHaveAttribute("data-module", "A1-1");
    await expect(page).toHaveURL(/m=A1-1/);
    await expect(page.getByTestId("module-prev")).toHaveCount(0);

    // Paso 1: clases tipo Assimil (dos diálogos + repaso con segunda ola).
    await expect(page.getByTestId("module-lessons")).toBeVisible();
    await expect(page.getByTestId("lesson-tab")).toHaveCount(6);
    await expect(page.getByTestId("lesson-number")).toContainText("Lección 1");
    await expect(page.getByTestId("dialogue-line").first()).toBeVisible();
    expect(await page.getByTestId("dialogue-line").count()).toBeGreaterThanOrEqual(6);
    await expect(page.getByTestId("dialogue-play")).toBeVisible();
    await expect(page.getByTestId("line-translation").first()).toBeVisible();
    await page.getByTestId("dialogue-translation").click();
    await expect(page.getByTestId("line-translation")).toHaveCount(0);
    await page.getByTestId("dialogue-translation").click();
    // Pronunciación (AFI) bajo cada línea, que también se puede ocultar.
    await expect(page.getByTestId("line-ipa")).toHaveCount(await page.getByTestId("dialogue-line").count());
    await expect(page.getByTestId("line-ipa").first()).toContainText("/");
    await page.getByTestId("dialogue-pron").click();
    await expect(page.getByTestId("line-ipa")).toHaveCount(0);
    await page.getByTestId("dialogue-pron").click();
    await expect(page.getByTestId("exercise-ipa").first()).toBeVisible();
    await expect(page.getByTestId("lesson-notes")).toBeVisible();
    // Expresiones y jerga nuevas de la clase (mínimo 3).
    expect(await page.getByTestId("lesson-expression").count()).toBeGreaterThanOrEqual(3);
    await page.getByTestId("exercise-reveal").first().click();
    await expect(page.getByTestId("exercise-answer").first()).toBeVisible();
    await page.getByTestId("gap-reveal").click();
    const firstGap = page.getByTestId("gap-input").first();
    expect((await firstGap.inputValue()).length).toBeGreaterThan(0);
    await expect(page.getByTestId("lesson-prev")).toBeDisabled();

    // Clase siguiente / anterior, también cruzando de módulo.
    await page.getByTestId("lesson-next").click();
    await expect(page.getByTestId("lesson-number")).toContainText("Lección 2");
    await expect(page).toHaveURL(/clase=2/);
    await page.getByTestId("lesson-next").click();
    await expect(page.getByTestId("lesson-review")).toBeVisible();
    await expect(page.getByTestId("wave-item").first()).toBeVisible();
    expect(await page.getByTestId("wave-item").count()).toBeGreaterThanOrEqual(3);
    await page.getByTestId("lesson-next").click();
    await expect(page.getByTestId("lesson-number")).toContainText("Lección 4");
    await expect(page).toHaveURL(/clase=4/);
    await page.getByTestId("lesson-tab").nth(5).click();
    await expect(page.getByTestId("lesson-review")).toBeVisible();
    await page.getByTestId("lesson-next").click();
    await expect(page.getByTestId("course-module")).toHaveAttribute("data-module", "A1-2");
    await expect(page.getByTestId("lesson-number")).toContainText("Lección 7");
    await page.getByTestId("lesson-prev").click();
    await expect(page.getByTestId("course-module")).toHaveAttribute("data-module", "A1-1");
    await expect(page.getByTestId("lesson-review")).toBeVisible();

    // Paso 2: vocabulario.
    await page.getByTestId("step-next").click();
    await expect(page.getByTestId("module-word").first()).toBeVisible();
    expect(await page.getByTestId("module-word").count()).toBeGreaterThanOrEqual(10);
    // Expresiones coloquiales y jerga, en su propia sección.
    const coll = page.getByTestId("module-colloquial");
    await expect(coll).toBeVisible();
    await expect(coll.locator('[data-colloquial="true"]').first()).toBeVisible();

    // Frases completas del nivel, con el vocabulario enlazado y traducciones plegables.
    await page.getByTestId("step-next").click();
    await expect(page.getByTestId("module-sentences")).toBeVisible();
    await expect(page.getByTestId("module-sentence")).toHaveCount(8);
    await expect(page.getByTestId("sentence-word").first()).toBeVisible();
    await expect(page.getByTestId("sentence-translation").first()).toBeVisible();
    await page.getByTestId("sentences-toggle").click();
    await expect(page.getByTestId("sentence-translation")).toHaveCount(0);
    await page.getByTestId("sentences-toggle").click();

    await page.getByTestId("step-next").click();
    await expect(page.getByTestId("grammar-explanation")).toBeVisible();
    await expect(page.getByTestId("grammar-example")).toHaveCount(3);

    await page.getByTestId("step-next").click();
    await expect(page.getByTestId("listening")).toBeVisible();
    await page.getByTestId("listening-option").first().click();
    await expect(page.getByTestId("listening-next")).toBeVisible();
    await expect(page.locator('[data-testid="listening-option"][data-correct="true"]')).toHaveCount(1);

    await page.getByTestId("step-next").click();
    const item = page.getByTestId("speak-item").first();
    await item.getByText("Ver la respuesta").click();
    const model = (await item.getByTestId("speak-model").locator("span[lang]").textContent())!.trim();
    await item.getByTestId("speak-input").fill(model);
    await item.getByTestId("speak-check").click();
    await expect(item.getByTestId("speak-verdict")).toHaveAttribute("data-verdict", "correct");
    await expect(page.getByTestId("module-done")).toBeVisible();

    // Siguiente / anterior entre módulos.
    await page.getByTestId("module-next").click();
    await expect(page.getByTestId("course-module")).toHaveAttribute("data-module", "A1-2");
    await page.getByTestId("module-prev").click();
    await expect(page.getByTestId("course-module")).toHaveAttribute("data-module", "A1-1");

    // Al final de A1 el botón siguiente cruza al nivel A2.
    await page.goto("/curso?lang=fr&m=A1-6");
    await expect(page.getByTestId("module-next")).toContainText("nuevo nivel");
    await page.getByTestId("module-next").click();
    await expect(page.getByTestId("course-module")).toHaveAttribute("data-module", "A2-1");
    await page.getByTestId("module-prev").click();
    await expect(page.getByTestId("course-module")).toHaveAttribute("data-module", "A1-6");

    // El progreso se conserva.
    await page.getByTestId("course-overview").click();
    await page.getByTestId("course-level-A1").click();
    await expect(page.locator('[data-testid="course-module-card"][data-module="A1-1"]')).toHaveAttribute("data-done", "true");
    await expect(page.getByTestId("course-level-progress")).toContainText("1 de 6");
  });

  test("todos los idiomas tienen sus módulos, también el chino con pinyin", async ({ page }) => {
    for (const lang of ["en", "es", "zh"]) {
      await page.goto(`/curso?lang=${lang}&m=C2-6`);
      await expect(page.getByTestId("course-module")).toHaveAttribute("data-module", "C2-6");
      await expect(page.getByText("final del curso")).toBeVisible();
    }
    await page.goto("/curso?lang=zh&m=B1-2");
    await page.getByTestId("course-step-gramatica").click();
    await expect(page.getByTestId("grammar-example")).toHaveCount(3);
    await page.getByTestId("course-step-frases").click();
    await expect(page.getByTestId("module-sentence")).toHaveCount(8);
    await expect(page.getByTestId("sentence-word").first()).toBeVisible();
  });

  test("las clases de chino muestran pinyin y las de español traducen al inglés", async ({ page }) => {
    await page.goto("/curso?lang=zh&m=A1-1");
    await expect(page.getByTestId("module-lessons")).toBeVisible();
    await expect(page.getByTestId("line-pinyin").first()).toBeVisible();
    await page.getByTestId("dialogue-pinyin").click();
    await expect(page.getByTestId("line-pinyin")).toHaveCount(0);
    await page.goto("/curso?lang=zh&m=C2-6&clase=6");
    await expect(page.getByTestId("lesson-number")).toContainText("Lección 216");
    await expect(page.getByTestId("lesson-next")).toBeDisabled();
    await page.goto("/curso?lang=es&m=B2-3");
    await expect(page.getByTestId("dialogue-line").first()).toBeVisible();
    expect(await page.getByTestId("dialogue-line").count()).toBeGreaterThanOrEqual(8);
    await expect(page.getByTestId("line-translation").first()).toBeVisible();
    await expect(page.getByTestId("line-ipa").first()).toBeVisible();
    await page.goto("/curso?lang=en&m=A1-1");
    await expect(page.getByTestId("line-ipa").first()).toBeVisible();
  });
});
