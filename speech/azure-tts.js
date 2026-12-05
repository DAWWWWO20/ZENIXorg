
"use strict";

// ==========================================
// ZENIX AZURE ARMENIAN TEXT TO SPEECH
// ==========================================

const ALLOWED_VOICES = new Set([
    "hy-AM-AnahitNeural",
    "hy-AM-HaykNeural"
]);

function createAzureError(code, message, status = null) {
    const error = new Error(message || code);
    error.code = code;
    error.status = status;
    return error;
}

function escapeXml(text) {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

async function synthesizeAzureSpeech(text) {
    const cleanText = String(text ?? "").trim();

    if (!cleanText || cleanText.length > 3000) {
        throw createAzureError(
            "AZURE_TTS_INVALID_TEXT",
            "Invalid speech text."
        );
    }

    const apiKey = process.env.AZURE_SPEECH_KEY;
    const region = process.env.AZURE_SPEECH_REGION;

    if (!apiKey || !region) {
        throw createAzureError(
            "AZURE_TTS_CONFIG_MISSING",
            "Azure Speech credentials are missing."
        );
    }

    if (!/^[a-z0-9]+$/i.test(region)) {
        throw createAzureError(
            "AZURE_TTS_INVALID_REGION",
            "Invalid Azure Speech region."
        );
    }

    const voice =
        process.env.AZURE_TTS_VOICE ||
        "hy-AM-AnahitNeural";

    if (!ALLOWED_VOICES.has(voice)) {
        throw createAzureError(
            "AZURE_TTS_INVALID_VOICE",
            "Unsupported Armenian voice."
        );
    }

    const endpoint =
        `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`;

    const ssml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<speak version="1.0" xml:lang="hy-AM">',
        `<voice name="${voice}">`,
        escapeXml(cleanText),
        '</voice>',
        '</speak>'
    ].join("");

    let response;

    try {
        response = await fetch(endpoint, {
            method: "POST",
            headers: {
                "Ocp-Apim-Subscription-Key": apiKey,
                "Content-Type": "application/ssml+xml",
                "X-Microsoft-OutputFormat":
                    "riff-24khz-16bit-mono-pcm",
                "User-Agent": "ZENIX-AI/1.0"
            },
            body: ssml,
            signal: AbortSignal.timeout(60000)
        });
    } catch (cause) {
        throw createAzureError(
            "AZURE_TTS_NETWORK_ERROR",
            cause?.message || "Azure network error."
        );
    }

    if (!response.ok) {
        const errorText = await response.text();

        if (response.status === 429) {
            throw createAzureError(
                "AZURE_TTS_QUOTA_EXCEEDED",
                errorText || "Azure quota exceeded.",
                429
            );
        }

        if ([401, 403].includes(response.status)) {
            throw createAzureError(
                "AZURE_TTS_AUTH_ERROR",
                errorText || "Azure authorization failed.",
                response.status
            );
        }

        throw createAzureError(
            "AZURE_TTS_PROVIDER_ERROR",
            errorText || "Azure Speech provider error.",
            response.status
        );
    }

    const audioBuffer = Buffer.from(
        await response.arrayBuffer()
    );

    if (
        audioBuffer.length < 44 ||
        audioBuffer.toString("ascii", 0, 4) !== "RIFF" ||
        audioBuffer.toString("ascii", 8, 12) !== "WAVE"
    ) {
        throw createAzureError(
            "AZURE_TTS_INVALID_AUDIO",
            "Azure returned invalid WAV audio."
        );
    }

    return {
        audio: audioBuffer.toString("base64"),
        mimeType: "audio/wav",
        provider: "azure"
    };
}

module.exports = {
    synthesizeAzureSpeech
};
