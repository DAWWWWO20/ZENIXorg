"use strict";

const crypto = require("node:crypto");

const {
    DEFAULT_PLAN_CODE,
    getPlanDefinition
} = require("./plan-config");

const {
    getPlanPeriod,
    createDefaultPlanState,
    ensureLocalPlanStorage
} = require("./plan-storage");

const USER_ID_PATTERN = /^USER_\d{3,}$/;

const METRIC_MAP = Object.freeze({
    image_analysis: "imageAnalysis",
    image_generation: "imageGeneration",
    image_editing: "imageEditing",
    document_analysis: "documentAnalysis",
    video_analysis: "videoAnalysis"
});

const VALID_STATUSES = new Set([
    "ACTIVE",
    "PAST_DUE",
    "CANCELLED",
    "EXPIRED"
]);

function validateUserId(userId) {
    if (
        typeof userId !== "string" ||
        !USER_ID_PATTERN.test(userId)
    ) {
        throw new Error("INVALID_USER_ID");
    }
}

function getPlanEntitlements(planCode) {
    const definition = getPlanDefinition(planCode);

    if (!definition) {
        throw new Error("INVALID_PLAN_CODE");
    }

    return JSON.parse(JSON.stringify(definition));
}

function getMetricLimit(planCode, metric) {
    const definition = getPlanDefinition(planCode);

    if (!definition) {
        throw new Error("INVALID_PLAN_CODE");
    }

    if (metric === "video_duration_seconds") {
        const limit =
            definition.attachments.monthlyVideoDurationSeconds;

        return {
            limit,
            configured: Number.isSafeInteger(limit) && limit >= 0
        };
    }

    const quotaKey = METRIC_MAP[metric];

    if (!quotaKey) {
        throw new Error("INVALID_USAGE_METRIC");
    }

    return {
        limit: definition.quotas[quotaKey],
        configured: Number.isSafeInteger(definition.quotas[quotaKey])
    };
}

function getPlanSnapshot(planState, usageState = null, now = new Date()) {
    if (
        !planState ||
        typeof planState !== "object" ||
        !getPlanDefinition(planState.planCode) ||
        !VALID_STATUSES.has(planState.status)
    ) {
        throw new Error("INVALID_PLAN_STATE");
    }

    const storedPlanCode = planState.planCode;

    let effectivePlanCode = storedPlanCode;

    if (storedPlanCode !== DEFAULT_PLAN_CODE) {
        const expiresAt = planState.expiresAt
            ? Date.parse(planState.expiresAt)
            : NaN;

        const cancelledButValid =
            planState.status === "CANCELLED" &&
            Number.isFinite(expiresAt) &&
            expiresAt > now.getTime();

        const activeAndValid =
            planState.status === "ACTIVE" &&
            Number.isFinite(expiresAt) &&
            expiresAt > now.getTime();

        if (!cancelledButValid && !activeAndValid) {
            effectivePlanCode = DEFAULT_PLAN_CODE;
        }
    }

    const definition = getPlanEntitlements(effectivePlanCode);

    return {
        planCode: effectivePlanCode,
        storedPlanCode,
        status: planState.status,
        startedAt: planState.startedAt,
        expiresAt: planState.expiresAt,
        quotaResetPolicy: definition.quotaResetPolicy,
        quotaPeriodStart: planState.quotaPeriodStart,
        quotaPeriodEnd: planState.quotaPeriodEnd,
        quotas: definition.quotas,
        attachments: definition.attachments,
        usage: usageState
    };
}

function ensureLocalPlanForUser(
    usersDirectory,
    userId,
    now = new Date()
) {
    validateUserId(userId);

    const storage = ensureLocalPlanStorage(
        usersDirectory,
        userId,
        now
    );

    return getPlanSnapshot(
        storage.plan,
        storage.usage,
        now
    );
}

function normalizeDatabasePlan(row) {
    if (!row) {
        throw new Error("USER_PLAN_NOT_FOUND");
    }

    if (!getPlanDefinition(row.plan_code)) {
        throw new Error("INVALID_DATABASE_PLAN_CODE");
    }

    if (!VALID_STATUSES.has(row.status)) {
        throw new Error("INVALID_DATABASE_PLAN_STATUS");
    }

    const definition = getPlanDefinition(row.plan_code);

    if (row.quota_reset_policy !== definition.quotaResetPolicy) {
        throw new Error("DATABASE_PLAN_POLICY_MISMATCH");
    }

    function iso(value) {
        if (value === null || value === undefined) {
            return null;
        }

        const date = new Date(value);

        if (!Number.isFinite(date.getTime())) {
            throw new Error("INVALID_DATABASE_PLAN_DATE");
        }

        return date.toISOString();
    }

    return {
        userId: row.user_id,
        planCode: row.plan_code,
        status: row.status,
        quotaResetPolicy: row.quota_reset_policy,
        startedAt: iso(row.started_at),
        expiresAt: iso(row.expires_at),
        quotaPeriodStart: iso(row.quota_period_start),
        quotaPeriodEnd: iso(row.quota_period_end),
        cancelAtPeriodEnd: row.cancel_at_period_end === true,
        billingProvider: row.billing_provider || null,
        externalSubscriptionId:
            row.external_subscription_id || null
    };
}

async function insertPlanEvent(
    client,
    userId,
    previousPlanCode,
    newPlanCode,
    eventType,
    source,
    referenceId = null
) {
    await client.query(
        `INSERT INTO public.zenix_user_plan_events (
            event_id,
            user_id,
            previous_plan_code,
            new_plan_code,
            event_type,
            source,
            reference_id
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
            crypto.randomUUID(),
            userId,
            previousPlanCode,
            newPlanCode,
            eventType,
            source,
            referenceId
        ]
    );
}

async function createNeonFreePlanInTransaction(
    client,
    userId,
    now = new Date()
) {
    validateUserId(userId);

    if (!client || typeof client.query !== "function") {
        throw new Error("INVALID_DATABASE_CLIENT");
    }

    const plan = createDefaultPlanState(
        DEFAULT_PLAN_CODE,
        now
    );

    const result = await client.query(
        `INSERT INTO public.zenix_user_plans (
            user_id,
            plan_code,
            status,
            quota_reset_policy,
            started_at,
            expires_at,
            quota_period_start,
            quota_period_end
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (user_id) DO NOTHING`,
        [
            userId,
            plan.planCode,
            plan.status,
            plan.quotaResetPolicy,
            plan.startedAt,
            plan.expiresAt,
            plan.quotaPeriodStart,
            plan.quotaPeriodEnd
        ]
    );

    if (result.rowCount !== 1) {
        throw new Error("USER_PLAN_ALREADY_EXISTS");
    }

    await insertPlanEvent(
        client,
        userId,
        null,
        DEFAULT_PLAN_CODE,
        "REGISTERED_FREE",
        "REGISTRATION"
    );

    return plan;
}

async function ensureNeonPlanForUser(
    dbPool,
    userId,
    now = new Date()
) {
    validateUserId(userId);

    if (!dbPool || typeof dbPool.connect !== "function") {
        throw new Error("DATABASE_NOT_AVAILABLE");
    }

    const client = await dbPool.connect();

    try {
        await client.query("BEGIN");

        let result = await client.query(
            `SELECT
                user_id,
                plan_code,
                status,
                quota_reset_policy,
                started_at,
                expires_at,
                quota_period_start,
                quota_period_end,
                cancel_at_period_end,
                billing_provider,
                external_subscription_id
             FROM public.zenix_user_plans
             WHERE user_id = $1
             FOR UPDATE`,
            [userId]
        );

        let row = result.rows[0];

        // Հին Neon հաշիվը դեռ փաթեթ չունի։
        if (!row) {
            const plan = createDefaultPlanState(
                DEFAULT_PLAN_CODE,
                now
            );

            const inserted = await client.query(
                `INSERT INTO public.zenix_user_plans (
                    user_id,
                    plan_code,
                    status,
                    quota_reset_policy,
                    started_at,
                    expires_at,
                    quota_period_start,
                    quota_period_end
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                ON CONFLICT (user_id) DO NOTHING`,
                [
                    userId,
                    plan.planCode,
                    plan.status,
                    plan.quotaResetPolicy,
                    plan.startedAt,
                    plan.expiresAt,
                    plan.quotaPeriodStart,
                    plan.quotaPeriodEnd
                ]
            );

            if (inserted.rowCount === 1) {
                await insertPlanEvent(
                    client,
                    userId,
                    null,
                    DEFAULT_PLAN_CODE,
                    "MIGRATED_TO_FREE",
                    "MIGRATION"
                );
            }

            // Կրկին կարդում ենք՝ զուգահեռ գրանցման դեպքում
            // արդեն ստեղծված փաթեթը ճիշտ ստանալու համար։
            result = await client.query(
                `SELECT
                    user_id,
                    plan_code,
                    status,
                    quota_reset_policy,
                    started_at,
                    expires_at,
                    quota_period_start,
                    quota_period_end,
                    cancel_at_period_end,
                    billing_provider,
                    external_subscription_id
                 FROM public.zenix_user_plans
                 WHERE user_id = $1
                 FOR UPDATE`,
                [userId]
            );

            row = result.rows[0];
        }

        if (!row) {
            throw new Error("USER_PLAN_NOT_FOUND");
        }

        let plan = normalizeDatabasePlan(row);

        const paidPlanExpired =
            plan.planCode !== DEFAULT_PLAN_CODE &&
            (
                plan.status === "EXPIRED" ||
                (
                    plan.expiresAt &&
                    Date.parse(plan.expiresAt) <= now.getTime()
                )
            );

        // Ժամկետանց վճարովի փաթեթը վերադարձնում ենք FREE-ի։
        if (paidPlanExpired) {
            const freePlan = createDefaultPlanState(
                DEFAULT_PLAN_CODE,
                now
            );

            const previousPlanCode = plan.planCode;
            const referenceId = plan.externalSubscriptionId;

            const updated = await client.query(
                `UPDATE public.zenix_user_plans
                 SET
                    plan_code = 'FREE',
                    status = 'ACTIVE',
                    quota_reset_policy = 'CALENDAR_MONTH',
                    started_at = $2,
                    expires_at = NULL,
                    quota_period_start = $3,
                    quota_period_end = $4,
                    cancel_at_period_end = FALSE,
                    billing_provider = NULL,
                    external_subscription_id = NULL,
                    updated_at = NOW()
                 WHERE user_id = $1
                 RETURNING
                    user_id,
                    plan_code,
                    status,
                    quota_reset_policy,
                    started_at,
                    expires_at,
                    quota_period_start,
                    quota_period_end,
                    cancel_at_period_end,
                    billing_provider,
                    external_subscription_id`,
                [
                    userId,
                    freePlan.startedAt,
                    freePlan.quotaPeriodStart,
                    freePlan.quotaPeriodEnd
                ]
            );

            await insertPlanEvent(
                client,
                userId,
                previousPlanCode,
                DEFAULT_PLAN_CODE,
                "EXPIRED",
                "SYSTEM",
                referenceId
            );

            plan = normalizeDatabasePlan(updated.rows[0]);

        } else if (
            plan.planCode === DEFAULT_PLAN_CODE &&
            Date.parse(plan.quotaPeriodEnd) <= now.getTime()
        ) {
            // FREE-ի քվոտաները վերականգնում ենք նոր ամսվա համար։
            const period = getPlanPeriod(
                DEFAULT_PLAN_CODE,
                now
            );

            const updated = await client.query(
                `UPDATE public.zenix_user_plans
                 SET
                    quota_period_start = $2,
                    quota_period_end = $3,
                    updated_at = NOW()
                 WHERE user_id = $1
                 RETURNING
                    user_id,
                    plan_code,
                    status,
                    quota_reset_policy,
                    started_at,
                    expires_at,
                    quota_period_start,
                    quota_period_end,
                    cancel_at_period_end,
                    billing_provider,
                    external_subscription_id`,
                [
                    userId,
                    period.periodStart,
                    period.periodEnd
                ]
            );

            plan = normalizeDatabasePlan(updated.rows[0]);
        }

        await client.query("COMMIT");

        return plan;

    } catch (error) {
        try {
            await client.query("ROLLBACK");
        } catch (rollbackError) {
            console.error(
                "PLAN SERVICE ROLLBACK ERROR:",
                rollbackError.message
            );
        }

        throw error;

    } finally {
        client.release();
    }
}

module.exports = {
    getPlanEntitlements,
    getMetricLimit,
    getPlanSnapshot,
    ensureLocalPlanForUser,
    createNeonFreePlanInTransaction,
    ensureNeonPlanForUser
};