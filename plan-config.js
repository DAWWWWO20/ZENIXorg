"use strict";

const MB = 1024 * 1024;

const PLAN_DEFINITIONS = Object.freeze({

    FREE: Object.freeze({
        code: "FREE",
        title: "FREE",
        subtitle: "Սկսիր քո AI ճանապարհորդությունը։",
        billing: Object.freeze({
            type: "FREE",
            priceAmd: 0,
            duration: "PERMANENT"
        }),
        aiLevel: "BASIC",
        quotas: Object.freeze({
            imageAnalysis: 30,
            imageGeneration: 2,
            imageEditing: 2,
            documentAnalysis: 10,
            videoAnalysis: 2
        }),
        attachments: Object.freeze({
            perMessage: 5,
            maxFileBytes: 15 * MB,
            maxVideoBytes: 100 * MB,
            maxVideoDurationSeconds: 120,
            monthlyVideoDurationSeconds: 300
        }),
        quotaResetPolicy: "CALENDAR_MONTH"
    }),

    PRO: Object.freeze({
        code: "PRO",
        title: "PRO",
        subtitle: "Ավելի շատ հնարավորություններ։ Ավելի մեծ ազատություն։",
        billing: Object.freeze({
            type: "MONTHLY",
            priceAmd: null,
            duration: "MONTH"
        }),
        aiLevel: "ADVANCED",
        quotas: Object.freeze({
            imageAnalysis: 300,
            imageGeneration: 30,
            imageEditing: 30,
            documentAnalysis: 50,
            videoAnalysis: 10
        }),
        attachments: Object.freeze({
            perMessage: 10,
            maxFileBytes: 25 * MB,
            maxVideoBytes: 250 * MB,
            maxVideoDurationSeconds: 600,
            monthlyVideoDurationSeconds: 3600
        }),
        quotaResetPolicy: "BILLING_PERIOD"
    }),

    ULTRA: Object.freeze({
        code: "ULTRA",
        title: "ULTRA",
        subtitle: "Բացահայտիր ZENIX AI-ի առավելագույն հնարավորությունները։",
        billing: Object.freeze({
            type: "FIXED_30_DAYS",
            priceAmd: null,
            duration: "30_DAYS"
        }),
        aiLevel: "MAXIMUM",
        quotas: Object.freeze({
            imageAnalysis: 1000,
            imageGeneration: 100,
            imageEditing: 100,
            documentAnalysis: 200,
            videoAnalysis: 30
        }),
        attachments: Object.freeze({
            perMessage: 20,
            maxFileBytes: 50 * MB,
            maxVideoBytes: 500 * MB,
            maxVideoDurationSeconds: 1200,
            monthlyVideoDurationSeconds: 240 * 60
        }),
        quotaResetPolicy: "ROLLING_30_DAYS"
    })

});

const DEFAULT_PLAN_CODE = "FREE";

function getPlanDefinition(planCode) {
    if (typeof planCode !== "string") {
        return null;
    }

    if (!Object.prototype.hasOwnProperty.call(
        PLAN_DEFINITIONS,
        planCode
    )) {
        return null;
    }

    return PLAN_DEFINITIONS[planCode];
}

module.exports = {
    PLAN_DEFINITIONS,
    DEFAULT_PLAN_CODE,
    getPlanDefinition
};