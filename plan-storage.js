"use strict";

const fs = require("node:fs");
const path = require("node:path");

const {
    DEFAULT_PLAN_CODE,
    getPlanDefinition
} = require("./plan-config");

const USER_ID_PATTERN = /^USER_\d{3,}$/;

const PLAN_METRICS = Object.freeze([
    "image_analysis",
    "image_generation",
    "image_editing",
    "document_analysis",
    "video_analysis",
    "video_duration_seconds"
]);

function addUtcMonthsClamped(date, months) {
    const targetMonth =
        date.getUTCMonth() + months;

    const firstDay = new Date(Date.UTC(
        date.getUTCFullYear(),
        targetMonth,
        1
    ));

    const lastDay = new Date(Date.UTC(
        firstDay.getUTCFullYear(),
        firstDay.getUTCMonth() + 1,
        0
    )).getUTCDate();

    return new Date(Date.UTC(
        firstDay.getUTCFullYear(),
        firstDay.getUTCMonth(),
        Math.min(date.getUTCDate(), lastDay),
        date.getUTCHours(),
        date.getUTCMinutes(),
        date.getUTCSeconds(),
        date.getUTCMilliseconds()
    ));
}

function getPlanPeriod(planCode, now = new Date()) {
    const definition = getPlanDefinition(planCode);

    if (!definition) {
        throw new Error("INVALID_PLAN_CODE");
    }

    if (!(now instanceof Date) || !Number.isFinite(now.getTime())) {
        throw new Error("INVALID_PLAN_DATE");
    }

    let start;
    let end;

    switch (definition.quotaResetPolicy) {
        case "CALENDAR_MONTH":
            start = new Date(Date.UTC(
                now.getUTCFullYear(),
                now.getUTCMonth(),
                1
            ));

            end = new Date(Date.UTC(
                now.getUTCFullYear(),
                now.getUTCMonth() + 1,
                1
            ));
            break;

        case "BILLING_PERIOD":
            start = new Date(now.getTime());
            end = addUtcMonthsClamped(start, 1);
            break;

        case "ROLLING_30_DAYS":
            start = new Date(now.getTime());
            end = new Date(
                start.getTime() + 30 * 24 * 60 * 60 * 1000
            );
            break;

        default:
            throw new Error("UNSUPPORTED_QUOTA_RESET_POLICY");
    }

    return {
        periodStart: start.toISOString(),
        periodEnd: end.toISOString()
    };
}

function createDefaultPlanState(
    planCode = DEFAULT_PLAN_CODE,
    now = new Date()
) {
    const definition = getPlanDefinition(planCode);

    if (!definition) {
        throw new Error("INVALID_PLAN_CODE");
    }

    const period = getPlanPeriod(planCode, now);

    return {
        schemaVersion: 1,
        planCode,
        status: "ACTIVE",
        quotaResetPolicy: definition.quotaResetPolicy,
        startedAt: now.toISOString(),
        expiresAt: planCode === "FREE"
            ? null
            : period.periodEnd,
        quotaPeriodStart: period.periodStart,
        quotaPeriodEnd: period.periodEnd,
        cancelAtPeriodEnd: false
    };
}

function createEmptyUsageState(planState) {
    if (!isValidPlanState(planState)) {
        throw new Error("INVALID_PLAN_STATE");
    }

    const metrics = {};

    for (const metric of PLAN_METRICS) {
        metrics[metric] = {
            usedUnits: 0,
            reservedUnits: 0
        };
    }

    return {
        schemaVersion: 1,
        periodStart: planState.quotaPeriodStart,
        periodEnd: planState.quotaPeriodEnd,
        metrics
    };
}

function isValidPlanState(plan) {
    if (!plan || typeof plan !== "object" || Array.isArray(plan)) {
        return false;
    }

    const definition = getPlanDefinition(plan.planCode);

    return Boolean(
        plan.schemaVersion === 1 &&
        definition &&
        plan.status === "ACTIVE" &&
        plan.quotaResetPolicy === definition.quotaResetPolicy &&
        typeof plan.startedAt === "string" &&
        Number.isFinite(Date.parse(plan.startedAt)) &&
        typeof plan.quotaPeriodStart === "string" &&
        Number.isFinite(Date.parse(plan.quotaPeriodStart)) &&
        typeof plan.quotaPeriodEnd === "string" &&
        Number.isFinite(Date.parse(plan.quotaPeriodEnd)) &&
        Date.parse(plan.quotaPeriodEnd) > Date.parse(plan.quotaPeriodStart) &&
        (plan.expiresAt === null ||
            (
                typeof plan.expiresAt === "string" &&
                Number.isFinite(Date.parse(plan.expiresAt))
            )) &&
        typeof plan.cancelAtPeriodEnd === "boolean"
    );
}

function isValidUsageState(usage, planState) {
    if (
        !usage ||
        typeof usage !== "object" ||
        Array.isArray(usage) ||
        usage.schemaVersion !== 1 ||
        usage.periodStart !== planState.quotaPeriodStart ||
        usage.periodEnd !== planState.quotaPeriodEnd ||
        !usage.metrics ||
        typeof usage.metrics !== "object" ||
        Array.isArray(usage.metrics)
    ) {
        return false;
    }

    return PLAN_METRICS.every(metric => {
        const value = usage.metrics[metric];

        return Boolean(
            value &&
            typeof value === "object" &&
            Number.isSafeInteger(value.usedUnits) &&
            value.usedUnits >= 0 &&
            Number.isSafeInteger(value.reservedUnits) &&
            value.reservedUnits >= 0
        );
    });
}

function readJson(filePath) {
    try {
        return JSON.parse(
            fs.readFileSync(filePath, "utf8")
        );
    } catch {
        throw new Error("LOCAL_PLAN_STORAGE_READ_FAILED");
    }
}

function writeJsonIfMissing(filePath, value) {
    try {
        fs.writeFileSync(
            filePath,
            JSON.stringify(value, null, 4),
            {
                encoding: "utf8",
                flag: "wx"
            }
        );
    } catch (error) {
        if (error.code !== "EEXIST") {
            throw error;
        }
    }
}

function ensureLocalPlanStorage(
    usersDirectory,
    userId,
    now = new Date()
) {
    if (
        typeof userId !== "string" ||
        !USER_ID_PATTERN.test(userId)
    ) {
        throw new Error("INVALID_USER_ID");
    }

    if (typeof usersDirectory !== "string" || !usersDirectory.trim()) {
        throw new Error("INVALID_USERS_DIRECTORY");
    }

    const absoluteUsersDirectory = path.resolve(usersDirectory);
    const userDirectory = path.join(
        absoluteUsersDirectory,
        userId
    );

    if (path.dirname(userDirectory) !== absoluteUsersDirectory) {
        throw new Error("INVALID_USER_DIRECTORY");
    }

    fs.mkdirSync(userDirectory, {
        recursive: true
    });

    const planPath = path.join(
        userDirectory,
        "plan.json"
    );

    const usagePath = path.join(
        userDirectory,
        "usage.json"
    );

    writeJsonIfMissing(
        planPath,
        createDefaultPlanState(DEFAULT_PLAN_CODE, now)
    );

    const plan = readJson(planPath);

    if (!isValidPlanState(plan)) {
        throw new Error("INVALID_LOCAL_PLAN_FILE");
    }

    writeJsonIfMissing(
        usagePath,
        createEmptyUsageState(plan)
    );

    const usage = readJson(usagePath);

    if (!isValidUsageState(usage, plan)) {
        throw new Error("INVALID_LOCAL_USAGE_FILE");
    }

    return {
        planPath,
        usagePath,
        plan,
        usage
    };
}

module.exports = {
    PLAN_METRICS,
    getPlanPeriod,
    createDefaultPlanState,
    createEmptyUsageState,
    isValidPlanState,
    isValidUsageState,
    ensureLocalPlanStorage
};