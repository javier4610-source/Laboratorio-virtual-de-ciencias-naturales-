import { expect, test, type Page } from "@playwright/test";

/** Siembra el mazo local con tarjetas ya desbloqueadas y vencidas (modo sin cuentas). */
async function seed(page: Page, language: string, cards: Array<{ senseId: string; type: string }>) {
  const now = Date.now();
  const memory = {
    state: "review", due: new Date(now - 3600_000).toISOString(), stability: 3, difficulty: 5,
    elapsedDays: 0, scheduledDays: 3, learningStep: 0, reps: 3, lapses: 0, lastReview: new Date(now - 3 * 86400_000).toISOString(),
  };
  const deck = {
    version: 1,
    cards: cards.map((c, i) => ({ id: `${c.senseId}:${c.type}`, senseId: c.senseId, type: c.type, memory: { ...memory, due: new Date(now - 3600_000 * (cards.length - i)).toISOString() }, createdAt: new Date(now - 86400_000).toISOString() })),
    custom: [],
    days: {},
  };
  await page.addInitScript(([key, value]) => {
    if (!sessionStorage.getItem("sembrado")) {
      localStorage.setItem(key, value);
      sessionStorage.setItem("sembrado", "1");
    }
  }, [`vocabulario:v1:${language}`, JSON.stringify(deck)] as const);
}

test.describe("Entrenador de vocabulario (modo local)", () => {
  test("significado: mostrar, calificar y persistir el progreso", async ({ page }) => {
    await page.goto("/vocabulario?lang=fr");
    await expect(page.getByTestId("trainer-overview")).toBeVisible();
    await expect(page.getByTestId("stat-Nuevas")).toHaveText("10");
    await page.getByTestId("start-session").click();

    const card = page.getByTestId("study-card");
    await expect(card).toHaveAttribute("data-card-type", "recognition");
    await expect(page.getByTestId("card-lemma")).toHaveText("bonjour");
    await expect(page.getByTestId("card-phonetic")).toHaveText("/bɔ̃.ʒuʁ/");
    await page.keyboard.press("Space");
    await expect(page.getByTestId("answer-translation")).toHaveText("hola · buenos días");
    await expect(page.getByTestId("grade-1")).toContainText("1 min");
    await expect(page.getByTestId("grade-3")).toContainText("10 min");
    await page.getByTestId("grade-4").click();

    await expect(page.getByTestId("card-lemma")).toHaveText("merci");
    await page.getByTestId("reveal").click();
    await page.keyboard.press("3"); // Bien → vuelve en 10 min
    await expect(page.getByTestId("card-lemma")).toHaveText("maison");
    await page.screenshot({ path: "test-results/vocabulario-fr.png", fullPage: true });

    // El progreso se guarda en el navegador.
    await page.reload();
    await expect(page.getByTestId("stat-Nuevas")).toHaveText("8");
    await expect(page.getByTestId("stat-Aprendiendo")).toHaveText("1");
  });

  test("escritura, en contexto y escucha con corrección tolerante", async ({ page }) => {
    await seed(page, "fr", [
      { senseId: "demo-fr-03", type: "recall" }, // maison
      { senseId: "demo-fr-07", type: "cloze" }, // manger → «mangeons»
      { senseId: "demo-fr-04", type: "listening" }, // chat
    ]);
    await page.goto("/vocabulario?lang=fr");
    await expect(page.getByTestId("stat-Para repasar")).toHaveText("3");
    await page.getByTestId("start-session").click();

    // Escritura: una errata → «Difícil» sugerido.
    await expect(page.getByTestId("study-card")).toHaveAttribute("data-card-type", "recall");
    await expect(page.getByTestId("recall-prompt")).toHaveText("casa");
    await page.getByTestId("answer-input").fill("maisn");
    await page.getByTestId("answer-input").press("Enter");
    await expect(page.getByTestId("verdict")).toHaveAttribute("data-verdict", "typo");
    await expect(page.getByTestId("grade-2")).toHaveAttribute("data-suggested", "true");
    await expect(page.getByTestId("answer-lemma")).toHaveText("maison");
    await page.keyboard.press("Enter"); // aplica la sugerida

    // En contexto: el infinitivo no basta, la forma es «mangeons».
    await expect(page.getByTestId("study-card")).toHaveAttribute("data-card-type", "cloze");
    await expect(page.getByTestId("cloze-sentence")).toContainText("Nous");
    await page.getByTestId("answer-input").fill("manger");
    await page.getByTestId("check-answer").click();
    await expect(page.getByTestId("verdict")).toContainText("mangeons");
    await expect(page.getByTestId("cloze-sentence")).toContainText("Nous mangeons à midi.");
    await page.getByTestId("grade-3").click();

    // Escucha: cuatro opciones, una correcta.
    await expect(page.getByTestId("study-card")).toHaveAttribute("data-card-type", "listening");
    await expect(page.getByTestId("listening-option")).toHaveCount(4);
    await page.getByTestId("listening-option").filter({ hasText: "gato" }).click();
    await expect(page.getByTestId("verdict")).toHaveAttribute("data-verdict", "exact");
    await page.getByTestId("grade-4").click();

    // Siguen las nuevas del día.
    await expect(page.getByTestId("study-card")).toHaveAttribute("data-card-type", "recognition");
    await page.getByRole("button", { name: "Terminar" }).click();
    await expect(page.getByTestId("session-done")).toContainText("3 tarjetas");
  });

  test("chino: tarjeta de tonos por sílaba", async ({ page }) => {
    await seed(page, "zh", [{ senseId: "demo-zh-01", type: "tone" }]); // 你好 nǐ hǎo
    await page.goto("/vocabulario?lang=zh");
    await page.getByTestId("start-session").click();
    await expect(page.getByTestId("study-card")).toHaveAttribute("data-card-type", "tone");
    await expect(page.getByTestId("check-tones")).toBeDisabled();
    await page.getByTestId("tone-0-3").click();
    await page.getByTestId("tone-1-2").click(); // sandhi oído, pero se pide el tono de citación
    await page.getByTestId("check-tones").click();
    await expect(page.getByTestId("verdict")).toHaveAttribute("data-verdict", "tones");
    await expect(page.getByTestId("answer-translation")).toHaveText("hola");
    await page.screenshot({ path: "test-results/vocabulario-zh.png", fullPage: true });
  });

  test("desde el aula: añadir una palabra destacada al repaso", async ({ page }) => {
    await page.goto("/aula?lang=fr&nivel=A1");
    await expect(page.getByTestId("tutor-message").first()).toHaveAttribute("data-status", "final");
    const panel = page.getByTestId("vocabulary-panel");
    const add = panel.getByTestId("add-to-review").first();
    await expect(add).toBeVisible();
    await add.click();
    await expect(panel.getByRole("status").first()).toContainText(/añadió|ya está/);
    await page.getByTestId("trainer-link").click();
    await expect(page).toHaveURL(/\/vocabulario\?lang=fr/);
    await expect(page.getByTestId("trainer-overview")).toBeVisible();
  });
});
