
"use strict";

// ==========================================
// ZENIX SPEECH SERVICE
// Gemini PRIMARY + Azure FALLBACK
// ==========================================

const {
    synthesizeGeminiSpeech
} = require("./gemini-tts");

const {
    synthesizeAzureSpeech
} = require("./azure-tts");

function createSpeechError(code, message, details = {}) {
    const error = new Error(message || code);

    error.code = code;
    error.status = 503;

    Object.assign(error, details);

    return error;
}

async function synthesizeSpeech(text) {
    const cleanText = String(text ?? "").trim();

    if (!cleanText || cleanText.length > 3000) {
        const error = new Error("Invalid speech text.");

        error.code = "SPEECH_INVALID_TEXT";
        error.status = 400;

        throw error;
    }

    let geminiError = null;

    // 1. Փորձում ենք Gemini TTS-ը։
    try {
        const result =
            await synthesizeGeminiSpeech(cleanText);

        console.log("ZENIX SPEECH PROVIDER: GEMINI");

        return result;

    } catch (error) {
        geminiError = error;

        console.warn(
            "ZENIX GEMINI TTS FAILED:",
            error.code || error.message
        );
    }

    // 2. Azure-ը լռելյայն անջատված է։
    // Միանում է միայն բացահայտ թույլտվությամբ։
    const azureEnabled =
        String(process.env.AZURE_TTS_ENABLED || "")
            .toLowerCase() === "true";

    if (!azureEnabled) {
        throw createSpeechError(
            geminiError?.code ||
                "SPEECH_PROVIDER_UNAVAILABLE",
            "Gemini TTS unavailable. Azure fallback is disabled.",
            {
                provider: "gemini",
                providerError: geminiError?.code || null
            }
        );
    }

    // 3. Gemini-ի ձախողման դեպքում փորձում ենք Azure-ը։
    try {
        const result =
            await synthesizeAzureSpeech(cleanText);

        console.log("ZENIX SPEECH PROVIDER: AZURE");

        return result;

    } catch (azureError) {
        console.error(
            "ZENIX AZURE TTS FAILED:",
            azureError.code || azureError.message
        );

        throw createSpeechError(
            "SPEECH_ALL_PROVIDERS_FAILED",
            "Both speech providers are unavailable.",
            {
                geminiError:
                    geminiError?.code || null,

                azureError:
                    azureError?.code || null
            }
        );
    }
}

module.exports = {
    synthesizeSpeech
};
