

require("dotenv").config();

const { Pool } = require("pg");

const databaseUrl = String(
    process.env.DATABASE_URL || ""
).trim();

if (!databaseUrl) {
    console.error("DATABASE_URL: NOT FOUND");
    process.exit(1);
}

const pool = new Pool({
    connectionString: databaseUrl,
    max: 1,
    idleTimeoutMillis: 5000,
    connectionTimeoutMillis: 10000
});

async function runTest() {
    try {
        console.log("\n===== REAL DATABASE CONNECTION =====");

        const ping = await pool.query(
            "SELECT 1 AS ok"
        );

        if (Number(ping.rows[0]?.ok) !== 1) {
            throw new Error("DATABASE_PING_FAILED");
        }

        console.log("DATABASE CONNECTION: PASSED");
        console.log("READ-ONLY QUERY: PASSED");

        console.log("\n===== REQUIRED TABLES =====");

        const result = await pool.query(`
            SELECT
                to_regclass('public.zenix_users') IS NOT NULL
                    AS users_table,

                to_regclass('public.zenix_user_files') IS NOT NULL
                    AS user_files_table
        `);

        const usersTable =
            result.rows[0].users_table === true;

        const filesTable =
            result.rows[0].user_files_table === true;

        console.log(
            "ZENIX USERS TABLE:",
            usersTable ? "FOUND" : "NOT FOUND"
        );

        console.log(
            "ZENIX USER FILES TABLE:",
            filesTable ? "FOUND" : "NOT FOUND"
        );

        if (!usersTable || !filesTable) {
            throw new Error("REQUIRED_TABLES_NOT_FOUND");
        }

        console.log("\nNEON READ-ONLY TEST: PASSED");

    } catch (error) {
        console.error(
            "\nNEON READ-ONLY TEST: FAILED"
        );

        console.error(
            "ERROR:",
            error.code || error.message
        );

        process.exitCode = 1;

    } finally {
        await pool.end();
        console.log("DATABASE CONNECTION CLOSED");
    }
}

const neonWatchdog = setTimeout(() => {
    console.error(
        "NEON TEST TIMEOUT: 20 seconds elapsed"
    );
    process.exit(1);
}, 20000);

runTest()
    .then(() => {
        clearTimeout(neonWatchdog);
    })
    .catch(error => {
        clearTimeout(neonWatchdog);
        console.error("UNHANDLED TEST ERROR:", error);
        process.exitCode = 1;
    });