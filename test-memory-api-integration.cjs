
const fs = require("fs");
const assert = require("assert");
const crypto = require("crypto");
const { AsyncLocalStorage } = require("async_hooks");

const source = fs.readFileSync("server.js", "utf8")
    .replace(/\r\n/g, "\n");
function getSection(start, end) {
    const a = source.indexOf(start);
    const b = source.indexOf(end, a);

    if (a === -1 || b === -1 || b <= a) {
        throw new Error("SOURCE SECTION NOT FOUND: " + start);
    }

    return source.slice(a, b);
}

const clone = value => JSON.parse(JSON.stringify(value));

// ==================================================
// 1. REAL AUTH FUNCTIONS
// ==================================================

const authCode = getSection(
    "function createAuthToken(userId) {",
    "// ZENIX ENSURE USER STORAGE"
);

const TEST_SECRET =
    "ZENIX-ISOLATED-TEST-SECRET-NOT-PRODUCTION-123456";

const auth = new Function(
    "crypto",
    "Buffer",
    "Date",
    "AUTH_SECRET",
    "AUTH_TOKEN_LIFETIME",
    authCode + `
        return {
            createAuthToken,
            verifyAuthToken,
            requireAuth
        };
    `
)(
    crypto,
    Buffer,
    Date,
    TEST_SECRET,
    60 * 60 * 1000
);

// ==================================================
// 2. REAL USER MEMORY CONTEXT
// ==================================================

const contextCode = getSection(
    "async function userMemoryContext(req, res, next) {",
    "/* =====================================================\n    AUTOMATIC USER REGISTRATION"
);

const memoryStorage = new AsyncLocalStorage();

const registeredUsers = new Set([
    "USER_001",
    "USER_002"
]);

let registrationChecks = 0;

const dbPool = {
    async query(sql, params) {
        if (!/FROM public\.zenix_users/i.test(sql)) {
            throw new Error("UNEXPECTED DATABASE QUERY");
        }

        registrationChecks++;

        const userId = params[0];

        return {
            rowCount: registeredUsers.has(userId) ? 1 : 0,
            rows: registeredUsers.has(userId)
                ? [{ id: userId }]
                : []
        };
    }
};

const userMemoryContextFactory = new Function(
    "memoryStorage",
    "IS_ONLINE_ENVIRONMENT",
    "dbPool",
    "loadUsers",
    "console",
    contextCode + "\nreturn userMemoryContext;"
);

const userMemoryContext = userMemoryContextFactory(
    memoryStorage,
    true,
    dbPool,
    () => [],
    console
);

// ==================================================
// 3. ISOLATED MEMORY DATA
// ==================================================

const testMemories = {
    USER_001: {
        projects: ["USER 001 PROJECT"],
        marker: "PRIVATE_USER_001"
    },

    USER_002: {
        projects: ["USER 002 PROJECT"],
        marker: "PRIVATE_USER_002"
    }
};

async function loadMemoryFromStorage() {
    const userId = memoryStorage.getStore()?.userId;

    if (!userId) {
        throw new Error("MEMORY_CONTEXT_MISSING");
    }

    if (!testMemories[userId]) {
        throw new Error("TEST_MEMORY_NOT_FOUND");
    }

    return clone(testMemories[userId]);
}

function getMemorySummary(memory) {
    return {
        projectCount: memory.projects.length
    };
}

// ==================================================
// 4. REAL /api/memory ROUTE
// ==================================================

const routeCode = getSection(
    'app.get(\n    "/api/memory",',
    "// GET USER CHAT HISTORY"
);

let capturedRoute = null;

const fakeApp = {
    get(route, ...handlers) {
        capturedRoute = {
            route,
            handlers
        };
    }
};

new Function(
    "app",
    "requireAuth",
    "userMemoryContext",
    "loadMemoryFromStorage",
    "getMemorySummary",
    "console",
    routeCode
)(
    fakeApp,
    auth.requireAuth,
    userMemoryContext,
    loadMemoryFromStorage,
    getMemorySummary,
    console
);

assert(capturedRoute);
assert.strictEqual(capturedRoute.route, "/api/memory");
assert.strictEqual(capturedRoute.handlers.length, 3);

// ==================================================
// 5. MINI EXPRESS REQUEST RUNNER
// ==================================================

async function executeHandlers(handlers, req, res) {
    async function execute(index) {
        if (index >= handlers.length) return;

        return new Promise((resolve, reject) => {
            let nextCalled = false;

            const next = error => {
                if (error) {
                    reject(error);
                    return;
                }

                nextCalled = true;

                Promise.resolve(execute(index + 1))
                    .then(resolve)
                    .catch(reject);
            };

            try {
                const result = handlers[index](
                    req,
                    res,
                    next
                );

                Promise.resolve(result)
                    .then(value => {
                        if (!nextCalled) {
                            resolve(value);
                        }
                    })
                    .catch(reject);

            } catch (error) {
                reject(error);
            }
        });
    }

    return execute(0);
}

async function requestMemory(token = null) {
    const req = {
        method: "GET",
        headers: {
            authorization: token
                ? "Bearer " + token
                : ""
        }
    };

    const res = {
        statusCode: 200,
        body: null,

        status(code) {
            this.statusCode = code;
            return this;
        },

        json(data) {
            this.body = data;
            return this;
        }
    };

    await executeHandlers(
        capturedRoute.handlers,
        req,
        res
    );

    return res;
}

// ==================================================
// 6. TESTS
// ==================================================

async function runTests() {

    console.log("\n===== MISSING AUTH =====");

    let response = await requestMemory();

    assert.strictEqual(response.statusCode, 401);
    assert.strictEqual(response.body.error, "AUTH_REQUIRED");

    console.log("MISSING TOKEN BLOCKED: PASSED");


    console.log("\n===== INVALID AUTH =====");

    response = await requestMemory("invalid.token");

    assert.strictEqual(response.statusCode, 401);
    assert.strictEqual(
        response.body.error,
        "INVALID_AUTH_TOKEN"
    );

    console.log("INVALID TOKEN BLOCKED: PASSED");


    console.log("\n===== TAMPERED SIGNATURE =====");

    const validToken = auth.createAuthToken("USER_001");
    const [encoded, signature] = validToken.split(".");

    const changedSignature =
        (signature[0] === "A" ? "B" : "A") +
        signature.slice(1);

    response = await requestMemory(
        encoded + "." + changedSignature
    );

    assert.strictEqual(response.statusCode, 401);

    console.log("TAMPERED TOKEN BLOCKED: PASSED");


    console.log("\n===== UNREGISTERED USER =====");

    const unknownToken = auth.createAuthToken("USER_999");

    response = await requestMemory(unknownToken);

    assert.strictEqual(response.statusCode, 403);
    assert.strictEqual(
        response.body.error,
        "USER_NOT_REGISTERED"
    );

    console.log("UNREGISTERED USER BLOCKED: PASSED");


    console.log("\n===== USER 001 API =====");

    const user1Token = auth.createAuthToken("USER_001");

    response = await requestMemory(user1Token);

    assert.strictEqual(response.statusCode, 200);
    assert.strictEqual(response.body.userId, "USER_001");

    assert.strictEqual(
        response.body.memory.marker,
        "PRIVATE_USER_001"
    );

    console.log("USER 001 AUTHENTICATION: PASSED");
    console.log("USER 001 MEMORY LOAD: PASSED");


    console.log("\n===== USER 002 API =====");

    const user2Token = auth.createAuthToken("USER_002");

    response = await requestMemory(user2Token);

    assert.strictEqual(response.statusCode, 200);
    assert.strictEqual(response.body.userId, "USER_002");

    assert.strictEqual(
        response.body.memory.marker,
        "PRIVATE_USER_002"
    );

    console.log("USER 002 AUTHENTICATION: PASSED");
    console.log("USER 002 MEMORY LOAD: PASSED");


    console.log("\n===== CROSS USER ISOLATION =====");

    const user1Again = await requestMemory(user1Token);

    assert.strictEqual(
        user1Again.body.memory.marker,
        "PRIVATE_USER_001"
    );

    assert.notStrictEqual(
        user1Again.body.memory.marker,
        response.body.memory.marker
    );

    assert.strictEqual(memoryStorage.getStore(), undefined);

    console.log("USER MEMORY ISOLATION: PASSED");
    console.log("NO CROSS-USER MEMORY LEAK: PASSED");
    console.log("ASYNC CONTEXT CLEANUP: PASSED");


    console.log("\n===== SUMMARY =====");

    console.log("REGISTERED USER CHECKS:", registrationChecks);

    console.log("\nMEMORY API INTEGRATION TEST: PASSED");
}

runTests().catch(error => {
    console.error("\nMEMORY API INTEGRATION TEST: FAILED");
    console.error(error);

    process.exitCode = 1;
});
