
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const os = require("os");
const assert = require("assert");

const source = fs.readFileSync("server.js", "utf8");

function getSection(start, end) {
    const a = source.indexOf(start);
    const b = source.indexOf(end, a);

    if (a === -1 || b === -1) {
        throw new Error("SOURCE SECTION NOT FOUND: " + start);
    }

    return source.slice(a, b);
}

// REAL NORMALIZE HELPERS
const realCode =
    getSection(
        "function armenianTransliterate(value) {",
        "function normalizePreferenceItem(item) {"
    ) +
    getSection(
        "function normalizeText(value) {",
        "function normalizePreferenceCategory(value) {"
    );

const real = new Function(
    realCode + "\nreturn {normalizeText};"
)();

const normalizeProjectKey = new Function(
    "normalizeText",
    getSection(
        "function normalizeProjectKey(value) {",
        "function addMemoryItem("
    ) + "\nreturn normalizeProjectKey;"
)(real.normalizeText);

const normalizeMemory = new Function(
    "normalizeText",
    "isSensitiveMemory",
    "normalizePreferenceItem",
    "normalizeGame",
    "normalizeTaskKey",
    "normalizeProjectKey",
    getSection(
        "function emptyMemory() {",
        "function normalizeText(value) {"
    ) + "\nreturn normalizeMemory;"
)(
    real.normalizeText,
    () => false,
    value => value,
    value => value,
    value => value,
    normalizeProjectKey
);

// REAL SAVE FUNCTION
const saveMemory = new Function(
    "getMemoryPaths",
    "fs",
    "normalizeMemory",
    "JSON",
    "path",
    "crypto",
    "console",
    getSection(
        "function saveMemory(memory) {",
        "function removeMemoryItem("
    ) + "\nreturn saveMemory;"
);

// REAL LOAD FUNCTION
const loadCode = getSection(
    "function loadMemory() {",
    "async function loadMemoryFromStorage() {"
);

if (
    !loadCode.includes("rawProjects") ||
    !loadCode.includes("projectsChanged")
) {
    throw new Error(
        "PROJECT PERSISTENCE FIX NOT FOUND IN loadMemory()"
    );
}

const loadMemoryFactory = new Function(
    "getMemoryPaths",
    "fs",
    "normalizeMemory",
    "saveMemory",
    "console",
    loadCode + "\nreturn loadMemory;"
);

// ISOLATED TEMPORARY STORAGE
const testDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), "zenix-project-test-")
);

const paths = {
    directory: testDirectory,
    file: path.join(testDirectory, "memory.json"),
    backup: path.join(testDirectory, "memory.json.backup")
};

const getMemoryPaths = () => paths;

const isolatedSaveMemory = saveMemory(
    getMemoryPaths,
    fs,
    normalizeMemory,
    JSON,
    path,
    crypto,
    console
);

const isolatedLoadMemory = loadMemoryFactory(
    getMemoryPaths,
    fs,
    normalizeMemory,
    isolatedSaveMemory,
    console
);

const projects = [
    "ZENIX ռոբոտի ստեղծում",
    "Ստեղծել ZENIX ռոբոտը",
    "ZENIX ռոբոտի ստեղծում և ծրագրավում",
    "ZENIX կայքի ստեղծում"
];

try {
    // Write original test data only to the temporary folder.
    fs.writeFileSync(
        paths.file,
        JSON.stringify({
            projects,
            tasks: []
        }, null, 4),
        "utf8"
    );

    console.log("\n===== FIRST LOAD =====");

    const loaded = isolatedLoadMemory();

    const primary = JSON.parse(
        fs.readFileSync(paths.file, "utf8")
    );

    const backup = JSON.parse(
        fs.readFileSync(paths.backup, "utf8")
    );

    assert.strictEqual(loaded.projects.length, 3);
    assert.strictEqual(primary.projects.length, 3);
    assert.strictEqual(backup.projects.length, 3);

    assert.deepStrictEqual(
        primary.projects,
        loaded.projects
    );

    assert.deepStrictEqual(
        backup.projects,
        loaded.projects
    );

    console.log("LOADED COUNT:", loaded.projects.length);
    console.log("PRIMARY FILE COUNT:", primary.projects.length);
    console.log("BACKUP FILE COUNT:", backup.projects.length);
    console.log("PRIMARY PERSISTENCE: PASSED");
    console.log("BACKUP PERSISTENCE: PASSED");

    // Verify another load produces the same data.
    const before = fs.readFileSync(paths.file, "utf8");

    console.log("\n===== SECOND LOAD =====");

    const secondLoad = isolatedLoadMemory();

    const after = fs.readFileSync(paths.file, "utf8");

    assert.deepStrictEqual(
        secondLoad.projects,
        loaded.projects
    );

    assert.strictEqual(before, after);

    console.log("SECOND LOAD: PASSED");
    console.log("NO EXTRA SAVE REQUIRED: PASSED");

    console.log("\nPROJECT PERSISTENCE TEST: PASSED");

} catch (error) {
    console.error("\nPROJECT PERSISTENCE TEST: FAILED");
    console.error(error);
    process.exitCode = 1;

} finally {
    fs.rmSync(testDirectory, {
        recursive: true,
        force: true
    });

    console.log("\nTEMPORARY TEST DATA CLEANED");
}
