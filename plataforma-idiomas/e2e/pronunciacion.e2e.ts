import { expect, test, type Page } from "@playwright/test";

/** Reconocimiento de voz simulado: devuelve lo que haya en window.__heard. */
async function fakeRecognition(page: Page) {
  await page.addInitScript(() => {
    class FakeRecognition {
      lang = ""; interimResults = false; maxAlternatives = 1;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        setTimeout(() => {
          const transcript = (window as unknown as { __heard?: string }).__heard ?? "";
          this.onresult?.({ results: [[{ transcript, confidence: 0.9 }]] });
          this.onend?.();
        }, 50);
      }
      stop() {}
    }
    const w = window as unknown as { SpeechRecognition: unknown; webkitSpeechRecognition: unknown };
    w.SpeechRecognition = FakeRecognition;
    w.webkitSpeechRecognition = FakeRecognition;
  });
}

/** Micrófono simulado: una «voz» cuya F0 sube de 180 a 300 Hz (forma del 2.º tono). */
async function fakeRisingVoice(page: Page) {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext();
      await ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const dest = ctx.createMediaStreamDestination();
      const t0 = ctx.currentTime + 0.15;
      osc.type = "triangle";
      osc.frequency.setValueAtTime(180, t0);
      osc.frequency.linearRampToValueAtTime(300, t0 + 0.6);
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.setValueAtTime(0.5, t0);
      gain.gain.setValueAtTime(0, t0 + 0.6);
      osc.connect(gain).connect(dest);
      osc.start();
      return dest.stream;
    };
  });
}

test.describe("Laboratorio de pronunciación", () => {
  test("sonidos: pares mínimos y entrenamiento del oído", async ({ page }) => {
    await page.goto("/pronunciacion?lang=fr");
    await expect(page.getByTestId("sound-tab")).toHaveCount(3);
    await expect(page.getByTestId("sound-card")).toHaveAttribute("data-sound", "fr.u_y");
    await expect(page.getByTestId("minimal-pair")).toHaveCount(3);

    await page.getByTestId("quiz-start").click();
    let correct = 0;
    for (let i = 1; i <= 6; i++) {
      await expect(page.getByTestId("quiz-progress")).toHaveText(`${i} / 6`);
      await page.getByTestId("quiz-option").first().click();
      const result = page.getByTestId("quiz-result");
      if ((await result.getAttribute("data-correct")) === "true") correct++;
      await page.getByTestId("quiz-next").click();
    }
    await expect(page.getByTestId("quiz-score")).toHaveText(`${correct} de 6 aciertos`);

    // En español «b» y «v» suenan igual: no hay prueba de oído.
    await page.getByTestId("lab-language").selectOption("es");
    await page.getByTestId("sound-tab").nth(2).click();
    await expect(page.getByTestId("ear-quiz-homophones")).toBeVisible();
  });

  test("frases: lectura puntuada palabra a palabra con los cuatro pasos", async ({ page }) => {
    await fakeRecognition(page);
    await page.goto("/pronunciacion?lang=fr");
    await page.getByRole("radio", { name: "Frases" }).click();
    await expect(page.getByTestId("sentence-card")).toHaveAttribute("data-id", "fr.s1");
    await expect(page.getByTestId("sentence-word")).toHaveCount(5);

    await page.evaluate(() => ((window as unknown as { __heard: string }).__heard = "tu as vu la roue"));
    await page.getByTestId("sentence-record").click();
    await expect(page.getByTestId("sentence-score")).toContainText("80 %");
    await expect(page.locator('[data-testid="sentence-word"][data-status="wrong"]')).toHaveText(/rue/);
    await expect(page.getByTestId("lab-pinpoint")).toContainText("«rue» sonó como «roue»");
    await expect(page.getByTestId("lab-rule")).toContainText("labios");
    await expect(page.getByTestId("lab-retry")).toContainText("0.75×");

    await page.evaluate(() => ((window as unknown as { __heard: string }).__heard = "Tu as vu la rue ?"));
    await page.getByTestId("sentence-record").click();
    await expect(page.getByTestId("sentence-score")).toContainText("100 %");
    await expect(page.getByTestId("lab-encouragement")).toContainText("corregido");
    await expect(page.getByTestId("lab-pinpoint")).toHaveCount(0);
  });

  test("tonos: la curva del micrófono se analiza y se compara con el tono esperado", async ({ page }) => {
    await fakeRisingVoice(page);
    await page.goto("/pronunciacion?lang=zh");
    await page.getByRole("radio", { name: "Tonos" }).click();

    await page.locator('[data-testid="tone-syllable"][data-id="ma2"]').click();
    await page.getByTestId("tone-record").click();
    await expect(page.getByTestId("tone-detected")).toHaveAttribute("data-tone", "2", { timeout: 6000 });
    await expect(page.getByTestId("tone-learner-curve")).toBeVisible();
    await expect(page.getByTestId("tone-feedback").getByTestId("lab-pinpoint")).toHaveCount(0);
    await page.screenshot({ path: "test-results/pronunciacion-tonos.png", fullPage: true });

    // La misma curva ascendente cuando se pide el 4.º tono: se señala el error.
    await page.locator('[data-testid="tone-syllable"][data-id="ma4"]').click();
    await page.getByTestId("tone-record").click();
    await expect(page.getByTestId("tone-feedback").getByTestId("lab-pinpoint")).toContainText("ascendente", { timeout: 6000 });
    await expect(page.getByTestId("tone-feedback").getByTestId("lab-rule")).toContainText("¡No!");
  });
});
