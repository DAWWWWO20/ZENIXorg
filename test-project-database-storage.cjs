
const fs = require("fs");
const assert = require("assert");
const { AsyncLocalStorage } = require("async_hooks");

const source = fs.readFileSync("server.js", "utf8");

const start = source.indexOf(
    "function getDatabaseStorageUserId() {"
);

const end = source.indexOf(
    "async function deleteUserFileFromDatabase(",
    start
);

if (start === -1 || end === -1 || end <= start) {
    throw new Error("DATABASE STORAGE SOURCE NOT FOUND");
}

const realCode = source.slice(start, end);

for (const required of [
    "function validateDatabaseRelativePath(",
    "async function loadUserFileFromDatabase(",
    "async function saveUserFilesToDatabase("
]) {
    if (!realCode.includes(required)) {
        throw new Error("MISSING REAL FUNCTION: " + required);
    }
}

const clone = value =>
    value === undefined
        ? undefined
        : JSON.parse(JSON.stringify(value));

const memoryStorage = new AsyncLocalStorage();

const database = new Map();

const makeKey = (userId, relativePath) =>
    userId + "::" + relativePath;

function cloneDatabase(original) {
    const result = new Map();

    for (const [key, value] of original) {
        result.set(key, clone(value));
    }

    return result;
}

let failOnPath = null;
let connectCount = 0;
let selectCount = 0;
let releaseCount = 0;

const transactionLogs = [];

// MOCK POSTGRESQL POOL
const dbPool = {
    async query(sql, params) {
        if (!/SELECT\s+content/i.test(sql)) {
            throw new Error("UNEXPECTED_POOL_QUERY");
        }

        selectCount++;

        const [userId, relativePath] = params;

        const record = database.get(
            makeKey(userId, relativePath)
        );

        if (!record) {
            return {
                rowCount: 0,
                rows: []
            };
        }

        return {
            rowCount: 1,
            rows: [
                {
                    content: clone(record.content)
                }
            ]
        };
    },

    async connect() {
        connectCount++;

        let staged = null;

        const commands = [];

        return {
            async query(sql, params = []) {
                const match = sql.match(/^\s*([A-Z]+)/i);
                const command = match
                    ? match[1].toUpperCase()
                    : "UNKNOWN";

                commands.push(command);

                if (command === "BEGIN") {
                    if (staged !== null) {
                        throw new Error("TRANSACTION_ALREADY_STARTED");
                    }

                    staged = cloneDatabase(database);

                    return { rowCount: null };
                }

                if (command === "INSERT") {
                    if (staged === null) {
                        throw new Error("TRANSACTION_NOT_STARTED");
                    }

                    const [
                        userId,
                        relativePath,
                        contentJSON
                    ] = params;

                    if (failOnPath === relativePath) {
                        failOnPath = null;

                        throw new Error(
                            "MOCK_INSERT_FAILURE"
                        );
                    }

                    staged.set(
                        makeKey(userId, relativePath),
                        {
                            userId,
                            relativePath,
                            content: JSON.parse(contentJSON)
                        }
                    );

                    return { rowCount: 1 };
                }

                if (command === "COMMIT") {
                    if (staged === null) {
                        throw new Error("TRANSACTION_NOT_STARTED");
                    }

                    database.clear();

                    for (const [key, value] of staged) {
                        database.set(key, clone(value));
                    }

                    staged = null;

                    return { rowCount: null };
                }

                if (command === "ROLLBACK") {
                    staged = null;

                    return { rowCount: null };
                }

                throw new Error(
                    "UNEXPECTED_TRANSACTION_COMMAND: " + command
                );
            },

            release() {
                releaseCount++;
                transactionLogs.push([...commands]);
            }
        };
    }
};

// REAL DATABASE FUNCTIONS FROM server.js
const real = new Function(
    "memoryStorage",
    "IS_ONLINE_ENVIRONMENT",
    "dbPool",
    "console",
    realCode +
    "\nreturn {" +
    "getDatabaseStorageUserId," +
    "validateDatabaseRelativePath," +
    "loadUserFileFromDatabase," +
    "saveUserFilesToDatabase" +
    "};"
)(
    memoryStorage,
    true,
    dbPool,
    console
);

const runAs = (userId, callback) =>
    memoryStorage.run({ userId }, callback);

async function runTests() {

    // 1. USER CONTEXT PROTECTION
    console.log("\n===== USER CONTEXT =====");

    const connectsBefore = connectCount;

    await assert.rejects(
        real.loadUserFileFromDatabase("memory.json"),
        /USER_STORAGE_CONTEXT_REQUIRED/
    );

    await assert.rejects(
        real.saveUserFilesToDatabase([
            {
                relativePath: "memory.json",
                content: {}
            }
        ]),
        /USER_STORAGE_CONTEXT_REQUIRED/
    );

    assert.strictEqual(connectCount, connectsBefore);

    console.log("MISSING USER CONTEXT: BLOCKED");
    console.log("USER CONTEXT PROTECTION: PASSED");


    // 2. USER 001 SAVE
    console.log("\n===== USER 001 SAVE =====");

    const user1Memory = {
        projects: [
            "ZENIX ռոբոտի ստեղծում",
            "ZENIX կայքի ստեղծում"
        ],
        marker: "USER_001"
    };

    await runAs("USER_001", () =>
        real.saveUserFilesToDatabase([
            {
                relativePath: "memory.json",
                content: user1Memory
            },
            {
                relativePath: "memory.json.backup",
                content: user1Memory
            }
        ])
    );

    assert.deepStrictEqual(
        transactionLogs.at(-1),
        ["BEGIN", "INSERT", "INSERT", "COMMIT"]
    );

    assert.strictEqual(releaseCount, 1);

    console.log("TWO FILES SAVED: PASSED");
    console.log("TRANSACTION COMMIT: PASSED");
    console.log("CONNECTION RELEASE: PASSED");


    // 3. USER 001 LOAD
    console.log("\n===== USER 001 LOAD =====");

    const loaded = await runAs(
        "USER_001",
        () => real.loadUserFileFromDatabase("memory.json")
    );

    assert.deepStrictEqual(loaded, user1Memory);

    console.log("USER 001 LOAD: PASSED");


    // 4. USER 002 ISOLATION
    console.log("\n===== USER ISOLATION =====");

    const user2Before = await runAs(
        "USER_002",
        () => real.loadUserFileFromDatabase("memory.json", null)
    );

    assert.strictEqual(user2Before, null);

    const user2Memory = {
        projects: ["USER 002 PROJECT"],
        marker: "USER_002"
    };

    await runAs("USER_002", () =>
        real.saveUserFilesToDatabase([
            {
                relativePath: "memory.json",
                content: user2Memory
            }
        ])
    );

    const user2After = await runAs(
        "USER_002",
        () => real.loadUserFileFromDatabase("memory.json")
    );

    const user1After = await runAs(
        "USER_001",
        () => real.loadUserFileFromDatabase("memory.json")
    );

    assert.deepStrictEqual(user2After, user2Memory);
    assert.deepStrictEqual(user1After, user1Memory);

    assert.strictEqual(
        database.get(
            makeKey("USER_001", "memory.json")
        ).userId,
        "USER_001"
    );

    assert.strictEqual(
        database.get(
            makeKey("USER_002", "memory.json")
        ).userId,
        "USER_002"
    );

    console.log("USER 001 ISOLATION: PASSED");
    console.log("USER 002 ISOLATION: PASSED");
    console.log("CROSS-USER DATA LEAK: NONE");


    // 5. ROLLBACK TEST
    console.log("\n===== TRANSACTION ROLLBACK =====");

    const oldPrimary = await runAs(
        "USER_001",
        () => real.loadUserFileFromDatabase("memory.json")
    );

    const oldBackup = await runAs(
        "USER_001",
        () => real.loadUserFileFromDatabase("memory.json.backup")
    );

    failOnPath = "memory.json.backup";

    await assert.rejects(
        runAs("USER_001", () =>
            real.saveUserFilesToDatabase([
                {
                    relativePath: "memory.json",
                    content: {
                        marker: "SHOULD_NOT_BE_SAVED"
                    }
                },
                {
                    relativePath: "memory.json.backup",
                    content: {
                        marker: "SHOULD_FAIL"
                    }
                }
            ])
        ),
        /MOCK_INSERT_FAILURE/
    );

    assert.deepStrictEqual(
        await runAs(
            "USER_001",
            () => real.loadUserFileFromDatabase("memory.json")
        ),
        oldPrimary
    );

    assert.deepStrictEqual(
        await runAs(
            "USER_001",
            () => real.loadUserFileFromDatabase("memory.json.backup")
        ),
        oldBackup
    );

    assert.deepStrictEqual(
        transactionLogs.at(-1),
        ["BEGIN", "INSERT", "INSERT", "ROLLBACK"]
    );

    assert.strictEqual(releaseCount, 3);

    console.log("ROLLBACK EXECUTED: PASSED");
    console.log("PRIMARY DATA UNCHANGED: PASSED");
    console.log("BACKUP DATA UNCHANGED: PASSED");
    console.log("CONNECTION RELEASE AFTER ERROR: PASSED");


    // 6. DUPLICATE PATH PROTECTION
    console.log("\n===== PATH VALIDATION =====");

    const previousConnectCount = connectCount;

    await assert.rejects(
        runAs("USER_001", () =>
            real.saveUserFilesToDatabase([
                {
                    relativePath: "memory.json",
                    content: {}
                },
                {
                    relativePath: "memory.json",
                    content: {}
                }
            ])
        ),
        /DUPLICATE_USER_FILE_PATH/
    );

    assert.strictEqual(connectCount, previousConnectCount);

    console.log("DUPLICATE PATH BLOCKED: PASSED");


    // 7. TRAVERSAL PROTECTION
    await assert.rejects(
        runAs("USER_001", () =>
            real.loadUserFileFromDatabase("../users.json")
        ),
        /INVALID_USER_FILE_PATH/
    );

    console.log("PATH TRAVERSAL BLOCKED: PASSED");


    // 8. FALLBACK CLONING
    console.log("\n===== FALLBACK =====");

    const fallback = {
        projects: []
    };

    const firstFallback = await runAs(
        "USER_002",
        () => real.loadUserFileFromDatabase(
            "missing-test.json",
            fallback
        )
    );

    firstFallback.projects.push("TEMPORARY CHANGE");

    const secondFallback = await runAs(
        "USER_002",
        () => real.loadUserFileFromDatabase(
            "missing-test.json",
            fallback
        )
    );

    assert.deepStrictEqual(secondFallback, {
        projects: []
    });

    console.log("FALLBACK DEEP COPY: PASSED");

    console.log("\nDATABASE STORAGE MOCK TEST: PASSED");

    console.log("SELECT QUERIES:", selectCount);
    console.log("CONNECTIONS:", connectCount);
    console.log("RELEASED CONNECTIONS:", releaseCount);
    console.log("TEMPORARY DATABASE ROWS:", database.size);
}

runTests().catch(error => {
    console.error("\nDATABASE STORAGE MOCK TEST: FAILED");
    console.error(error);

    process.exitCode = 1;
});
