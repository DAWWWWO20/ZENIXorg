'use strict';

// ZENIX staging-only live PostgreSQL Backup Recovery + Transaction Rollback test.
// This script creates one temporary high-range test user in the VERIFIED staging
// Neon endpoint, exercises the real server.js storage functions, then deletes
// only that user. It does not use USER_001 / USER_002, does not advance the
// normal USER ID sequence, and refuses any other database host.

require('dotenv').config();

const fs = require('fs');
const crypto = require('crypto');
const assert = require('assert');
const { AsyncLocalStorage } = require('async_hooks');
const { Pool } = require('pg');

const EXPECTED_STAGING_HOST =
    'ep-super-paper-bb8k75bq-pooler.c-15.us-east-1.aws.neon.tech';
const EXPECTED_DATABASE = 'neondb';
const SOURCE_FILE = 'server.js';

const databaseUrl = String(process.env.DATABASE_URL || '').trim();
if (!databaseUrl) {
    console.error('DATABASE_URL: NOT FOUND');
    process.exit(1);
}

let parsedUrl;
try {
    parsedUrl = new URL(databaseUrl);
} catch {
    console.error('DATABASE_URL: INVALID');
    process.exit(1);
}

// Fail closed: do not run writes unless the connection exactly matches
// the staging endpoint the user verified in Neon Console.
if (
    parsedUrl.hostname !== EXPECTED_STAGING_HOST ||
    parsedUrl.pathname.replace(/^\//, '') !== EXPECTED_DATABASE
) {
    console.error('SAFETY STOP: DATABASE_URL DOES NOT MATCH VERIFIED STAGING.');
    console.error('Observed host:', parsedUrl.hostname);
    console.error('Observed database:', parsedUrl.pathname.replace(/^\//, ''));
    process.exit(1);
}

const pool = new Pool({
    connectionString: databaseUrl,
    max: 3,
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 5000
});

function getSection(source, start, end) {
    const a = source.indexOf(start);
    const b = source.indexOf(end, a);
    if (a === -1 || b === -1 || b <= a) {
        throw new Error('SOURCE SECTION NOT FOUND: ' + start);
    }
    return source.slice(a, b);
}

function makeDbAdapter(realPool) {
    let injectSecondInsertFailure = false;
    let lastTransactionCommands = [];
    let committedTransactions = 0;
    let rolledBackTransactions = 0;

    const adapter = {
        query: (...args) => realPool.query(...args),

        async connect() {
            const client = await realPool.connect();
            const commands = [];
            let insertCount = 0;

            return {
                async query(sql, params = []) {
                    const match = String(sql).match(/^\s*([A-Z]+)/i);
                    const command = match ? match[1].toUpperCase() : 'UNKNOWN';
                    commands.push(command);

                    if (injectSecondInsertFailure && command === 'INSERT') {
                        insertCount += 1;
                        if (insertCount === 2) {
                            throw new Error('ZENIX_TEST_INJECTED_SECOND_INSERT_FAILURE');
                        }
                    }

                    const result = await client.query(sql, params);
                    if (command === 'COMMIT') committedTransactions += 1;
                    if (command === 'ROLLBACK') rolledBackTransactions += 1;
                    return result;
                },

                release() {
                    lastTransactionCommands = commands.slice();
                    client.release();
                }
            };
        }
    };

    return {
        adapter,
        armSecondInsertFailure() {
            injectSecondInsertFailure = true;
        },
        disarmFailure() {
            injectSecondInsertFailure = false;
        },
        getLastTransactionCommands() {
            return lastTransactionCommands;
        },
        get committedTransactions() {
            return committedTransactions;
        },
        get rolledBackTransactions() {
            return rolledBackTransactions;
        }
    };
}

async function main() {
    let temporaryUserId = null;
    let temporaryEmail = null;
    let temporaryName = 'ZENIX STAGING RECOVERY TEST';
    let createdAndCommitted = false;
    let cleanupSucceeded = false;

    const tag = `${Date.now()}-${crypto.randomBytes(5).toString('hex')}`;
    temporaryEmail = `zenix-staging-recovery-${tag}@example.invalid`;
    const marker = `ZENIX_STAGING_BACKUP_RECOVERY_${tag}`;

    try {
        const source = fs.readFileSync(SOURCE_FILE, 'utf8').replace(/\r\n/g, '\n');

        // Use the real Armenian transliteration and text normalizer from server.js.
        const textCode =
            getSection(source,
                'function armenianTransliterate(value) {',
                'function normalizePreferenceItem(item) {') +
            getSection(source,
                'function normalizeText(value) {',
                'function normalizePreferenceCategory(value) {');
        const normalizeText = new Function(textCode + '\nreturn normalizeText;')();

        // Use the real project-key normalizer from server.js.
        const projectCode = getSection(source,
            'function normalizeProjectKey(value) {',
            'function addMemoryItem(');
        const normalizeProjectKey = new Function(
            'normalizeText',
            projectCode + '\nreturn normalizeProjectKey;'
        )(normalizeText);

        // Use the real sensitive-memory filter from server.js.
        const sensitiveCode = getSection(source,
            'const SENSITIVE_PATTERN =',
            '/* =====================================================\n    MEMORY ITEM');
        const isSensitiveMemory = new Function(
            sensitiveCode + '\nreturn isSensitiveMemory;'
        )();

        // Use the real emptyMemory/normalizeMemory implementation.
        // This test payload has no preferences, games, tasks, or pending items;
        // the unused category helpers are inert placeholders for those empty arrays.
        const memoryCode = getSection(source,
            'function emptyMemory() {',
            'function normalizeText(value) {');
        const normalizeMemory = new Function(
            'normalizeText',
            'isSensitiveMemory',
            'normalizePreferenceItem',
            'normalizeGame',
            'normalizeTaskKey',
            'normalizeProjectKey',
            'normalizePreferenceCategory',
            memoryCode + '\nreturn normalizeMemory;'
        )(
            normalizeText,
            isSensitiveMemory,
            value => value,
            value => value,
            value => value,
            normalizeProjectKey,
            value => normalizeText(value)
        );

        const memoryStorage = new AsyncLocalStorage();
        const dbAdapter = makeDbAdapter(pool);

        // Pull the real path validation, user-context lookup, SELECT and
        // transaction-based save implementations from server.js.
        const storageCode = getSection(source,
            'function getDatabaseStorageUserId() {',
            'async function deleteUserFileFromDatabase(');
        const storageFunctions = new Function(
            'memoryStorage',
            'IS_ONLINE_ENVIRONMENT',
            'dbPool',
            'console',
            storageCode + `\nreturn {
                getDatabaseStorageUserId,
                validateDatabaseRelativePath,
                loadUserFileFromDatabase,
                saveUserFilesToDatabase
            };`
        )(
            memoryStorage,
            true,
            dbAdapter.adapter,
            console
        );

        // Pull the real online memory loader from server.js.
        const loadMemoryCode = getSection(source,
            'async function loadMemoryFromStorage() {',
            '// ==========================================\n// ZENIX — UNIFIED CHATS VALIDATION');
        const loadMemoryFromStorage = new Function(
            'IS_ONLINE_ENVIRONMENT',
            'normalizeMemory',
            'loadMemory',
            'loadUserFileFromDatabase',
            'saveUserFilesToDatabase',
            'console',
            loadMemoryCode + '\nreturn loadMemoryFromStorage;'
        )(
            true,
            normalizeMemory,
            () => { throw new Error('LOCAL_LOAD_MUST_NOT_RUN'); },
            storageFunctions.loadUserFileFromDatabase,
            storageFunctions.saveUserFilesToDatabase,
            console
        );

        const runAsUser = (userId, callback) =>
            memoryStorage.run({ userId }, callback);

        console.log('\n===== STAGING TARGET VERIFICATION =====');
        const identity = await pool.query('SELECT current_database() AS database_name');
        assert.strictEqual(identity.rows[0].database_name, EXPECTED_DATABASE);
        console.log('DATABASE HOST: VERIFIED STAGING ENDPOINT');
        console.log('DATABASE NAME:', identity.rows[0].database_name);
        console.log('ZENIX_ENVIRONMENT:', process.env.ZENIX_ENVIRONMENT || 'UNSET (standalone test uses explicit staging URL)');

        console.log('\n===== CREATE ISOLATED TEMPORARY USER =====');
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            // Use a unique high-range numeric ID accepted by the schema regex.
            // This avoids consuming the normal zenix_user_id_seq value.
            temporaryUserId = 'USER_9' + Date.now().toString() +
                String(crypto.randomInt(100000, 1000000));
            const idCheck = await client.query(
                'SELECT 1 FROM public.zenix_users WHERE id = $1 LIMIT 1',
                [temporaryUserId]
            );
            if (idCheck.rowCount !== 0) {
                throw new Error('SAFETY STOP: TEMPORARY USER ID COLLISION');
            }

            const salt = crypto.randomBytes(16).toString('hex');
            const passwordHash = crypto.randomBytes(64).toString('hex');
            await client.query(
                `INSERT INTO public.zenix_users
                    (id, name, email, password_salt, password_hash, created_at)
                 VALUES ($1, $2, $3, $4, $5, NOW())`,
                [temporaryUserId, temporaryName, temporaryEmail, salt, passwordHash]
            );

            const backupMemory = {
                projects: [marker],
                tasks: [],
                preferences: [],
                games: [],
                pending_memories: []
            };

            // Deliberately create BACKUP only. Primary memory.json is absent.
            await client.query(
                `INSERT INTO public.zenix_user_files
                    (user_id, relative_path, content, updated_at)
                 VALUES ($1, $2, $3::jsonb, NOW())`,
                [temporaryUserId, 'memory.json.backup', JSON.stringify(backupMemory)]
            );

            await client.query('COMMIT');
            createdAndCommitted = true;
            console.log('TEMPORARY USER CREATED:', temporaryUserId);
            console.log('TEMPORARY EMAIL:', temporaryEmail);
            console.log('NORMAL USER ID SEQUENCE: NOT ADVANCED');
            console.log('PRIMARY MEMORY ABSENT; BACKUP PRESENT: PASSED');
        } catch (error) {
            try { await client.query('ROLLBACK'); } catch {}
            throw error;
        } finally {
            client.release();
        }

        console.log('\n===== REAL NEON BACKUP RECOVERY =====');
        const recovered = await runAsUser(
            temporaryUserId,
            () => loadMemoryFromStorage()
        );
        assert(recovered.projects.includes(marker));

        let rows = await pool.query(
            `SELECT relative_path, content, updated_at
             FROM public.zenix_user_files
             WHERE user_id = $1
               AND relative_path IN ('memory.json', 'memory.json.backup')
             ORDER BY relative_path`,
            [temporaryUserId]
        );
        assert.strictEqual(rows.rowCount, 2);
        const primaryRow = rows.rows.find(row => row.relative_path === 'memory.json');
        const backupRow = rows.rows.find(row => row.relative_path === 'memory.json.backup');
        assert(primaryRow && backupRow);
        assert.deepStrictEqual(primaryRow.content, recovered);
        assert.deepStrictEqual(backupRow.content, recovered);
        console.log('BACKUP READ FROM REAL NEON: PASSED');
        console.log('PRIMARY MEMORY RESTORED: PASSED');
        console.log('BACKUP SYNCHRONIZED: PASSED');

        // A second load should not write again when data is already normalized.
        const transactionCountBeforeSecondLoad = dbAdapter.committedTransactions;
        const secondLoad = await runAsUser(
            temporaryUserId,
            () => loadMemoryFromStorage()
        );
        assert.deepStrictEqual(secondLoad, recovered);
        assert.strictEqual(dbAdapter.committedTransactions, transactionCountBeforeSecondLoad);
        console.log('SECOND LOAD WITHOUT EXTRA WRITE: PASSED');

        console.log('\n===== REAL NEON TRANSACTION ROLLBACK =====');
        const beforeRows = await pool.query(
            `SELECT relative_path, content
             FROM public.zenix_user_files
             WHERE user_id = $1
               AND relative_path IN ('memory.json', 'memory.json.backup')
             ORDER BY relative_path`,
            [temporaryUserId]
        );
        assert.strictEqual(beforeRows.rowCount, 2);

        dbAdapter.armSecondInsertFailure();
        let injectedErrorSeen = false;
        try {
            await runAsUser(temporaryUserId, () =>
                storageFunctions.saveUserFilesToDatabase([
                    {
                        relativePath: 'memory.json',
                        content: { projects: ['SHOULD_NOT_COMMIT_PRIMARY'] }
                    },
                    {
                        relativePath: 'memory.json.backup',
                        content: { projects: ['SHOULD_NOT_COMMIT_BACKUP'] }
                    }
                ])
            );
        } catch (error) {
            injectedErrorSeen = error.message === 'ZENIX_TEST_INJECTED_SECOND_INSERT_FAILURE';
            if (!injectedErrorSeen) throw error;
        } finally {
            dbAdapter.disarmFailure();
        }
        assert.strictEqual(injectedErrorSeen, true);
        assert.deepStrictEqual(
            dbAdapter.getLastTransactionCommands(),
            ['BEGIN', 'INSERT', 'INSERT', 'ROLLBACK']
        );
        assert.strictEqual(dbAdapter.rolledBackTransactions, 1);

        const afterRows = await pool.query(
            `SELECT relative_path, content
             FROM public.zenix_user_files
             WHERE user_id = $1
               AND relative_path IN ('memory.json', 'memory.json.backup')
             ORDER BY relative_path`,
            [temporaryUserId]
        );
        assert.strictEqual(afterRows.rowCount, 2);
        assert.deepStrictEqual(afterRows.rows, beforeRows.rows);
        console.log('REAL POSTGRESQL ROLLBACK EXECUTED: PASSED');
        console.log('PRIMARY AND BACKUP UNCHANGED AFTER FAILURE: PASSED');
        console.log('TRANSACTION COMMANDS:', dbAdapter.getLastTransactionCommands().join(' -> '));

        console.log('\nLIVE STAGING BACKUP + ROLLBACK TESTS: PASSED');

    } finally {
        if (temporaryUserId && temporaryEmail) {
            console.log('\n===== CLEANUP TEMPORARY USER =====');
            try {
                const deletion = await pool.query(
                    `DELETE FROM public.zenix_users
                     WHERE id = $1 AND email = $2 AND name = $3
                     RETURNING id`,
                    [temporaryUserId, temporaryEmail, temporaryName]
                );
                assert(deletion.rowCount === 0 || deletion.rowCount === 1, 'UNEXPECTED CLEANUP DELETE COUNT');

                const remaining = await pool.query(
                    `SELECT COUNT(*)::int AS count
                     FROM public.zenix_user_files
                     WHERE user_id = $1`,
                    [temporaryUserId]
                );
                assert.strictEqual(remaining.rows[0].count, 0);

                const userCheck = await pool.query(
                    'SELECT COUNT(*)::int AS count FROM public.zenix_users WHERE id = $1',
                    [temporaryUserId]
                );
                assert.strictEqual(userCheck.rows[0].count, 0);
                cleanupSucceeded = true;
                console.log('TEMPORARY USER DELETED:', temporaryUserId);
                console.log('CASCADE FILE CLEANUP: PASSED');
            } catch (cleanupError) {
                console.error('CLEANUP FAILED:', cleanupError.code || cleanupError.message);
                console.error('MANUAL CLEANUP IDENTIFIERS (no password):', {
                    userId: temporaryUserId,
                    email: temporaryEmail
                });
                process.exitCode = 1;
            }
        }

        try {
            await pool.end();
            console.log('DATABASE CONNECTION CLOSED');
        } catch (closeError) {
            console.error('DATABASE POOL CLOSE FAILED:', closeError.message);
            process.exitCode = 1;
        }

        if (createdAndCommitted && !cleanupSucceeded) {
            console.error('WARNING: TEMPORARY STAGING USER MAY STILL EXIST:', temporaryUserId);
            process.exitCode = 1;
        }
    }
}

main().catch(error => {
    console.error('\nSTAGING BACKUP / ROLLBACK TEST: FAILED');
    console.error(error.code || error.message);
    process.exitCode = 1;
});
