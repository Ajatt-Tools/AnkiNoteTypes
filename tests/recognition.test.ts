// Copyright: Ajatt-Tools and contributors; https://github.com/Ajatt-Tools
// License: GNU AGPL, version 3 or later; http://www.gnu.org/licenses/agpl.html

import { readFileSync } from "node:fs";
import { JSDOM, VirtualConsole } from "jsdom";
import { describe, expect, onTestFinished, test } from "vitest";

const directory = new URL("../templates/Japanese sentences/Recognition/", import.meta.url);
const front = readFileSync(new URL("front.html", directory), "utf8");
const back = readFileSync(new URL("back.html", directory), "utf8").replace("{{FrontSide}}", front);

/** Supply the rendered sentence fragments and pitch fields used by the card script. */
function fillFields(template: string, pitch: string): string {
    return template
        .replace("{{VocabPitchNum}}", pitch)
        .replace("{{kana:VocabFurigana}}", "わしつ")
        .replace("{{VocabKanji}}", "和室")
        .replace("{{edit:furigana:SentKanji}}", "私は<b>和室</b>が好きです。")
        .replace(
            "{{edit:furigana:SentFurigana}}",
            '<b><span class="ajt__word_info" style="color: purple">従う</span></b>' +
                '<span class="ajt__word_info" style="color: blue"><b>脆弱性</b></span>' +
                "<strong><ruby>和室<rt>わしつ</rt></ruby></strong>",
        );
}

/** Run the template's own script in an isolated window. */
async function renderCard(side: "front" | "back", pitch: string): Promise<Document> {
    const html = fillFields(side === "front" ? front : back, pitch);
    // https://github.com/jsdom/jsdom/blob/9ee247c02ae693a29eff4ecd1f610b313d62790b/README.md#L99-L112
    const { window } = new JSDOM(html, { runScripts: "outside-only", virtualConsole: new VirtualConsole() });
    onTestFinished(() => window.close());
    await new Promise<void>(resolve => window.addEventListener("load", () => resolve()));
    // JSDOM doesn't compute innerText. The back's audio check expects an empty string for silent cards.
    if (side === "back") {
        window.document.getElementById("vocab-audio")!.innerText = "";
    }
    window.eval(window.document.scripts[0]!.textContent);
    return window.document;
}

describe("Recognition pitch coloring", () => {
    test.each([
        ["[0]", "rgb(51, 102, 204)"],
        ["1, 0", "red"],
        ["2", "rgb(235, 133, 0)"],
        ["3", "green"],
        ["", ""],
        ["?", ""],
    ])("colors a plain front target for pitch '%s'", async (pitch, expected) => {
        const document = await renderCard("front", pitch);
        expect(document.querySelector<HTMLElement>("#tsc b")?.style.color).toBe(expected);
    });

    test("skips both AJT nesting orders while coloring adjacent plain ruby on the back", async () => {
        const document = await renderCard("back", "1");
        const overlay = document.querySelector(".jpsentence .overlay")!;
        // Check inline styles so the template's default bold color doesn't mask a skipped target.
        expect(Array.from(overlay.querySelectorAll("b"), word => word.style.color)).toEqual(["", ""]);
        expect(Array.from(overlay.querySelectorAll<HTMLElement>(".ajt__word_info"), span => span.style.color)).toEqual([
            "purple",
            "blue",
        ]);
        expect(overlay.querySelector("strong")?.style.color).toBe("red");
    });
});
