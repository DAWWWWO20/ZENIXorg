
const fs = require("fs");
const assert = require("assert");

const source = fs.readFileSync("server.js", "utf8");

function getSection(start, end) {
    const a = source.indexOf(start);
    const b = source.indexOf(end, a);

    if (a === -1 || b === -1 || b <= a) {
        throw new Error("SOURCE SECTION NOT FOUND: " + start);
    }

    return source.slice(a, b);
}

const clone = value =>
    value === undefined
        ? undefined
        : JSON.parse(JSON.stringify(value));

// REAL NORMALIZATION HELPERS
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

// REAL ONLINE LOADER
const loadCode = getSection(
    "async function loadMemoryFromStorage() {",
    "// Հիշողության պահպանում՝ ըստ միջավայրի։"
);

if (
    !loadCode.includes("projectsChanged") ||
    !loadCode.includes("ZENIX NEON MEMORY NORMALIZED AND SAVED")
) {
    throw new Error("ONLINE PROJECT FIX NOT FOUND");
}

function createMockOnlineStorage(initialData) {
    const database = new Map(
        Object.entries(initialData).map(
            ([key, value]) => [key, clone(value)]
        )
    );

    let saveCalls = 0;
    let transactions = 0;
    let lastSavedPaths = [];

    async function loadUserFileFromDatabase(
        relativePath,
        fallback = null
    ) {
        return database.has(relativePath)
            ? clone(database.get(relativePath))
            : clone(fallback);
    }

    // Isolated atomic mock transaction.
    async function saveUserFilesToDatabase(files) {
        assert(Array.isArray(files));
        assert(files.length > 0);

        const staged = new Map(database);
        const seen = new Set();

        for (const file of files) {
            assert(file && typeof file === "object");
            assert(
                typeof file.relativePath === "string"
            );

            assert(!seen.has(file.relativePath));

            seen.add(file.relativePath);

            staged.set(
                file.relativePath,
                clone(file.content)
            );
        }

        // Commit only after all files are validated.
        database.clear();

        for (const [key, value] of staged) {
            database.set(key, value);
        }

        saveCalls++;
        transactions++;

        lastSavedPaths = files.map(
            file => file.relativePath
        );

        return true;
    }

    const loadMemoryFromStorage = new Function(
        "IS_ONLINE_ENVIRONMENT",
        "normalizeMemory",
        "loadUserFileFromDatabase",
        "saveUserFilesToDatabase",
        "console",
        loadCode + "\nreturn loadMemoryFromStorage;"
    )(
        true,
        normalizeMemory,
        loadUserFileFromDatabase,
        saveUserFilesToDatabase,
        console
    );

    return {
        database,
        loadMemoryFromStorage,
        get saveCalls() {
            return saveCalls;
        },
        get transactions() {
            return transactions;
        },
        get lastSavedPaths() {
            return lastSavedPaths;
        }
    };
}

const projects = [
    "ZENIX ռոբոտի ստեղծում",
    "Ստեղծել ZENIX ռոբոտը",
    "ZENIX ռոբոտի ստեղծում և ծրագրավում",
    "ZENIX կայքի ստեղծում"
];

async function runTest() {
    // TEST 1: PRIMARY MEMORY NORMALIZATION
    const storage = createMockOnlineStorage({
        "memory.json": {
            projects,
            tasks: []
        },
        "memory.json.backup": {
            projects: ["OLD BACKUP PROJECT"],
            tasks: []
        }
    });

    console.log("\n===== ONLINE FIRST LOAD =====");

    const first = await storage.loadMemoryFromStorage();

    assert.strictEqual(first.projects.length, 3);

    const primary = storage.database.get("memory.json");
    const backup = storage.database.get("memory.json.backup");

    assert.strictEqual(primary.projects.length, 3);
    assert.strictEqual(backup.projects.length, 3);

    assert.deepStrictEqual(primary.projects, first.projects);
    assert.deepStrictEqual(backup.projects, first.projects);

    assert.strictEqual(storage.saveCalls, 1);
    assert.strictEqual(storage.transactions, 1);

    assert.deepStrictEqual(
        storage.lastSavedPaths,
        ["memory.json", "memory.json.backup"]
    );

    console.log("LOADED COUNT:", first.projects.length);
    console.log("PRIMARY COUNT:", primary.projects.length);
    console.log("BACKUP COUNT:", backup.projects.length);
    console.log("BOTH FILES SAVED: PASSED");
    console.log("SINGLE TRANSACTION: PASSED");

    // TEST 2: SECOND LOAD
    console.log("\n===== ONLINE SECOND LOAD =====");

    const second = await storage.loadMemoryFromStorage();

    assert.deepStrictEqual(
        second.projects,
        first.projects
    );

    assert.strictEqual(storage.saveCalls, 1);

    console.log("SECOND LOAD: PASSED");
    console.log("NO EXTRA SAVE: PASSED");

    // TEST 3: BACKUP RESTORATION
    console.log("\n===== ONLINE BACKUP RESTORE =====");

    const backupStorage = createMockOnlineStorage({
        "memory.json.backup": {
            projects,
            tasks: []
        }
    });

    const restored =
        await backupStorage.loadMemoryFromStorage();

    assert.strictEqual(restored.projects.length, 3);

    assert.strictEqual(
        backupStorage.database.get("memory.json").projects.length,
        3
    );

    assert.strictEqual(
        backupStorage.database.get("memory.json.backup").projects.length,
        3
    );

    assert.strictEqual(backupStorage.saveCalls, 1);

    console.log("RESTORED COUNT:", restored.projects.length);
    console.log("PRIMARY RESTORE: PASSED");
    console.log("BACKUP UPDATE: PASSED");

    console.log("\nONLINE MEMORY LOADER TEST: PASSED");
}

runTest().catch(error => {
    console.error("\nONLINE MEMORY LOADER TEST: FAILED");
    console.error(error);
    process.exitCode = 1;
});
