const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

async function main() {
    const { Hunspell } = await import("hunspell-native");
    const module = await import("dictionary-hy");
    const dictionary = module.default || module;

    const dir = fs.mkdtempSync(
        path.join(os.tmpdir(), "zenix-test-")
    );

    const aff = path.join(dir, "hy.aff");
    const dic = path.join(dir, "hy.dic");

    fs.writeFileSync(aff, dictionary.aff);
    fs.writeFileSync(dic, dictionary.dic);

    const spell = new Hunspell({ aff, dic });

    const words = [
        "Բարև",
        "Բարեւ",
        "Բարե՛ւ",
        "Բարև՛",
        "Շնորհակալություն",
        "Կհասկանա"
    ];

    function normalizeForTest(word) {
        return word.replace(/և/g, "եւ");
    }

    console.log("ARMENIAN SPELLING TEST");

    for (const word of words) {
        const normalized = normalizeForTest(word);

        console.log("\nWORD:", word);
        console.log("ORIGINAL:", spell.spellSync(word));
        console.log("NORMALIZED:", normalized);
        console.log("NORMALIZED RESULT:", spell.spellSync(normalized));
    }
}

main().catch(error => {
    console.error("TEST ERROR:", error);
    process.exitCode = 1;
});
