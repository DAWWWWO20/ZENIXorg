"use strict";

// ==========================================
// ZENIX GEMINI TEXT TO SPEECH
// ==========================================

function createGeminiError(code, message, status = null) {
    const error = new Error(message || code);

    error.code = code;
    error.status = status;

    return error;
}

async function synthesizeGeminiSpeech(text) {
    const cleanText = String(text ?? "").trim();

    if (!cleanText || cleanText.length > 3000) {
        throw createGeminiError(
            "GEMINI_TTS_INVALID_TEXT",
            "Invalid speech text."
        );
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        throw createGeminiError(
            "GEMINI_API_KEY_MISSING",
            "Gemini API key is missing."
        );
    }

    const model =
        process.env.GEMINI_TTS_MODEL ||
        "gemini-3.8-flash-lite-tts";

    const url =
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    let response;

    try {
        response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                contents: [
                    {
                        role: "user",
                        parts: [{ text: cleanText }]
                    }
                ],
                generationConfig: {
                    responseModalities: ["AUDIO"],
                    speechConfig: {
                        voiceConfig: {
                            prebuiltVoiceConfig: {
                                voiceName: "Kore"
                            }
                        }
                    }
                }
            }),
            signal: AbortSignal.timeout(60000)
        });
    } catch (cause) {
        throw createGeminiError(
            "GEMINI_TTS_NETWORK_ERROR",
            cause?.message || "Gemini network error."
        );
    }

    const responseText = await response.text();

    let data;

    try {
        data = JSON.parse(responseText);
    } catch {
        throw createGeminiError(
            "GEMINI_TTS_INVALID_JSON",
            "Gemini returned invalid JSON.",
            response.status
        );
    }

    if (!response.ok) {
        throw createGeminiError(
            response.status === 429
                ? "GEMINI_TTS_QUOTA_EXCEEDED"
                : "GEMINI_TTS_PROVIDER_ERROR",
            data?.error?.message || "Unknown Gemini error.",
            response.status
        );
    }

    const audioPart = (
        data?.candidates?.[0]?.content?.parts || []
    ).find(part =>
        typeof part?.inlineData?.data === "string" &&
        String(part.inlineData.mimeType || "")
            .toLowerCase()
            .startsWith("audio/")
    );

    if (!audioPart) {
        throw createGeminiError(
            "GEMINI_TTS_AUDIO_EMPTY",
            "Gemini returned no audio."
        );
    }

    return {
        audio: audioPart.inlineData.data,
        mimeType: audioPart.inlineData.mimeType || "audio/wav",
        provider: "gemini"
    };
}

module.exports = {
    synthesizeGeminiSpeech
};
