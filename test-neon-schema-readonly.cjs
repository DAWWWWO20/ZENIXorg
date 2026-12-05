
require("dotenv").config();

const { Pool } = require("pg");

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 1,
    connectionTimeoutMillis: 10000
});

async function runTest() {
    try {
        const tables = [
            "zenix_users",
            "zenix_user_files"
        ];

        console.log("\n===== TABLE COLUMNS =====");

        const columns = await pool.query(
            `
            SELECT
                table_name,
                column_name,
                data_type,
                is_nullable
            FROM information_schema.columns
            WHERE table_schema = 'public'
            AND table_name = ANY($1::text[])
            ORDER BY table_name, ordinal_position
            `,
            [tables]
        );

        console.table(columns.rows);

        console.log("\n===== TABLE CONSTRAINTS =====");

        const constraints = await pool.query(
            `
            SELECT
                tc.table_name,
                tc.constraint_name,
                tc.constraint_type,
                string_agg(
                    kcu.column_name,
                    ', ' ORDER BY kcu.ordinal_position
                ) AS columns
            FROM information_schema.table_constraints tc
            LEFT JOIN information_schema.key_column_usage kcu
                ON tc.constraint_catalog = kcu.constraint_catalog
                AND tc.constraint_schema = kcu.constraint_schema
                AND tc.table_name = kcu.table_name
                AND tc.constraint_name = kcu.constraint_name
            WHERE tc.table_schema = 'public'
            AND tc.table_name = ANY($1::text[])
            GROUP BY
                tc.table_name,
                tc.constraint_name,
                tc.constraint_type
            ORDER BY tc.table_name
            `,
            [tables]
        );

        console.table(constraints.rows);

        console.log("\nNEON SCHEMA INSPECTION: PASSED");

    } catch (error) {
        console.error(
            "NEON SCHEMA INSPECTION: FAILED",
            error.code || error.message
        );

        process.exitCode = 1;

    } finally {
        await pool.end();
    }
}

runTest();
