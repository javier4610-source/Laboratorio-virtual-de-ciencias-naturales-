/** Verifica que Lía elige una voz femenina con las voces reales de los sistemas más comunes. */
import assert from "node:assert/strict";
import { pitchFor, rankVoices, voiceGender } from "../src/lib/speech/voices";

const v = (name: string, lang: string) => ({ name, lang });
const top = (voices: { name: string; lang: string }[], variant: string) => rankVoices(voices, variant)[0].name;

// Windows (voces locales)
assert.match(top([v("Microsoft Pablo - Spanish (Spain)", "es-ES"), v("Microsoft Helena - Spanish (Spain)", "es-ES"), v("Microsoft Raul - Spanish (Mexico)", "es-MX")], "es-ES"), /Helena/);
assert.match(top([v("Microsoft David - English (United States)", "en-US"), v("Microsoft Mark - English (United States)", "en-US"), v("Microsoft Zira - English (United States)", "en-US")], "en-US"), /Zira/);
assert.match(top([v("Microsoft Paul - French (France)", "fr-FR"), v("Microsoft Hortense - French (France)", "fr-FR")], "fr-FR"), /Hortense/);
assert.match(top([v("Microsoft Kangkang - Chinese (Simplified, PRC)", "zh-CN"), v("Microsoft Huihui - Chinese (Simplified, PRC)", "zh-CN")], "zh-CN"), /Huihui/);
// Edge: voces naturales en línea (la natural femenina gana a la local femenina)
assert.match(top([v("Microsoft Alvaro Online (Natural) - Spanish (Spain)", "es-ES"), v("Microsoft Helena - Spanish (Spain)", "es-ES"), v("Microsoft Elvira Online (Natural) - Spanish (Spain)", "es-ES")], "es-ES"), /Elvira/);
assert.match(top([v("Microsoft Henri Online (Natural) - French (France)", "fr-FR"), v("Microsoft Denise Online (Natural) - French (France)", "fr-FR")], "fr-FR"), /Denise/);
assert.match(top([v("Microsoft Yunxi Online (Natural) - Chinese (Mainland)", "zh-CN"), v("Microsoft Xiaoxiao Online (Natural) - Chinese (Mainland)", "zh-CN")], "zh-CN"), /Xiaoxiao/);
// Chrome
assert.match(top([v("Google UK English Male", "en-GB"), v("Google UK English Female", "en-GB")], "en-GB"), /Female/);
assert.equal(voiceGender(v("Google UK English Female", "en-GB")), "female");
assert.equal(voiceGender(v("Google UK English Male", "en-GB")), "male");
// macOS / iOS
assert.match(top([v("Thomas", "fr-FR"), v("Jacques", "fr-FR"), v("Amélie", "fr-CA")], "fr-FR"), /Amélie/);
assert.match(top([v("Jorge", "es-ES"), v("Mónica", "es-ES"), v("Diego", "es-AR")], "es-ES"), /Mónica/);
assert.match(top([v("Daniel", "en-GB"), v("Samantha", "en-US"), v("Fred", "en-US")], "en-US"), /Samantha/);
// Solo hay voz masculina: se usa con el tono más agudo
assert.equal(pitchFor(v("Microsoft Pablo - Spanish (Spain)", "es-ES")), 1.35);
assert.ok(pitchFor(v("Microsoft Helena - Spanish (Spain)", "es-ES")) < 1.1);
// Otro idioma no se mezcla
assert.equal(rankVoices([v("Microsoft Zira", "en-US")], "es-ES").length, 0);

console.log("Voces verificadas: Lía elige voz femenina en Windows, Edge, Chrome y macOS.");
