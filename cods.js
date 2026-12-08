// ==========================================
// ZENIX CONFIG
// ==========================================

const API_URL =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
        ? "http://localhost:3000"
        : "https://zenixorg-test.onrender.com";
        let ZENIX_VOICE_INPUT_ENABLED = true;
        let ZENIX_VOICE_OUTPUT_ENABLED = true;

const robot = document.getElementById("robot");
const mouth = document.querySelector(".robot-mouth");

const input = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
// ==========================================
// ZENIX CHAT ELEMENTS
// ==========================================

const newChatBtn = document.getElementById("newChatBtn");
const chatList = document.getElementById("chatList");
const chatEmptyState = document.getElementById("chatEmptyState");
const chatSearchInput = document.getElementById("chatSearchInput");
const voiceBtn = document.getElementById("voiceBtn");
const messages = document.getElementById("messages");

// ZENIX CHAT ATTACHMENTS
const attachBtn = document.getElementById("attachBtn");
const chatFileInput = document.getElementById("chatFileInput");
const chatAttachmentPreview = document.getElementById("chatAttachmentPreview");

let zenixSelectedChatFiles = [];

function isSupportedChatFile(file) {
    const extension = file.name.split(".").pop().toLowerCase();

    const allowedExtensions = new Set([
        "jpg", "jpeg", "png", "webp", "heic", "heif",
        "pdf", "txt",
        "mp4", "webm", "mov", "mpeg", "mpg", "3gp"
    ]);

    const allowedTypes = new Set([
        "image/jpeg", "image/png", "image/webp",
        "image/heic", "image/heif",
        "application/pdf", "text/plain",
        "video/mp4", "video/webm",
        "video/quicktime", "video/mpeg", "video/3gpp"
    ]);

    return allowedTypes.has(file.type.toLowerCase()) ||
        allowedExtensions.has(extension);
}

function formatChatFileSize(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) {
        return (bytes / 1024).toFixed(1) + " KB";
    }

    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function renderChatAttachmentPreview(statusMessage = "") {
    if (!chatAttachmentPreview) return;

    chatAttachmentPreview.replaceChildren();

    if (
        zenixSelectedChatFiles.length === 0 &&
        !statusMessage
    ) {
        chatAttachmentPreview.hidden = true;
        return;
    }

    chatAttachmentPreview.hidden = false;

    if (zenixSelectedChatFiles.length > 0) {
        const heading = document.createElement("div");
        heading.className = "zenix-attachment-heading";
        heading.textContent =
            "Կցված ֆայլեր (" + zenixSelectedChatFiles.length + ")";

        chatAttachmentPreview.appendChild(heading);

        const list = document.createElement("div");
        list.className = "zenix-attachment-list";

        zenixSelectedChatFiles.forEach((item, index) => {
            const file = item.file;
            const extension = file.name.split(".").pop().toLowerCase();

            const card = document.createElement("div");
            card.className = "zenix-attachment-item";

            const media = document.createElement("div");
            media.className = "zenix-attachment-media";

            if (item.url && item.kind === "image") {
                const image = document.createElement("img");
                image.src = item.url;
                image.alt = file.name;
                image.loading = "lazy";
                media.appendChild(image);

            } else if (item.url && item.kind === "video") {
                const video = document.createElement("video");
                video.src = item.url;
                video.muted = true;
                video.preload = "metadata";
                video.playsInline = true;
                media.appendChild(video);

            } else {
                const label = document.createElement("span");
                label.className = "zenix-attachment-file-icon";
                label.textContent = extension.toUpperCase();
                media.appendChild(label);
            }

            const details = document.createElement("div");
            details.className = "zenix-attachment-details";

            const name = document.createElement("span");
            name.className = "zenix-attachment-name";
            name.textContent = file.name;
            name.title = file.name;

            const size = document.createElement("small");
            size.textContent = formatChatFileSize(file.size);

            details.append(name, size);

            const remove = document.createElement("button");
            remove.type = "button";
            remove.className = "zenix-attachment-remove";
            remove.textContent = "×";
            remove.title = "Հեռացնել ֆայլը";
            remove.setAttribute("aria-label", "Հեռացնել " + file.name);

            remove.addEventListener("click", () => {
                const removed = zenixSelectedChatFiles.splice(index, 1)[0];

                if (removed?.url) {
                    URL.revokeObjectURL(removed.url);
                }

                renderChatAttachmentPreview();
            });

            card.append(media, details, remove);
            list.appendChild(card);
        });

        chatAttachmentPreview.appendChild(list);
    }

    if (statusMessage) {
        const status = document.createElement("div");
        status.className = "zenix-attachment-status";
        status.textContent = statusMessage;
        chatAttachmentPreview.appendChild(status);
    }
}

if (attachBtn && chatFileInput) {
    attachBtn.addEventListener("click", () => {
        chatFileInput.click();
    });

    chatFileInput.addEventListener("change", event => {
        const files = Array.from(event.target.files || []);
        let unsupportedCount = 0;

        files.forEach(file => {
            if (!isSupportedChatFile(file)) {
                unsupportedCount++;
                return;
            }

            const duplicate = zenixSelectedChatFiles.some(item =>
                item.file.name === file.name &&
                item.file.size === file.size &&
                item.file.lastModified === file.lastModified
            );

            if (duplicate) return;

            const extension = file.name.split(".").pop().toLowerCase();

            const imageExtensions = new Set([
                "jpg", "jpeg", "png", "webp", "heic", "heif"
            ]);

            const videoExtensions = new Set([
                "mp4", "webm", "mov", "mpeg", "mpg", "3gp"
            ]);

            let kind = "document";

            if (
                file.type.startsWith("image/") ||
                imageExtensions.has(extension)
            ) {
                kind = "image";
            } else if (
                file.type.startsWith("video/") ||
                videoExtensions.has(extension)
            ) {
                kind = "video";
            }

            let url = null;

            if (kind === "image" || kind === "video") {
                url = URL.createObjectURL(file);
            }

            zenixSelectedChatFiles.push({
                file,
                url,
                kind
            });
        });

        chatFileInput.value = "";

        renderChatAttachmentPreview(
            unsupportedCount > 0
                ? "Չաջակցվող ֆայլերի քանակը՝ " + unsupportedCount
                : ""
        );
    });

} else {
    console.error("ZENIX: CHAT ATTACHMENT ELEMENTS NOT FOUND");
}

let talking = false;
let busy = false;
let history = [];

let mediaRecorder = null;
let recordedChunks = [];
let listening = false;
let starting = false;
let micStartCancelled = false;
let cancelActiveRecording = null;
let activeVoiceAudio = null;

// Base64-ը մեծացնում է տվյալների ծավալը, ուստի սահմանափակում ենք
// ձայնագրության չափը՝ սերվերին չափազանց մեծ JSON հարցում չուղարկելու համար։
const MAX_VOICE_AUDIO_BYTES = 9 * 1024 * 1024;

// ==========================================
// SESSION ID
// ==========================================

const SESSION_ID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function makeSessionId() {
    const cryptoAPI = window.crypto;

    if (
        !cryptoAPI ||
        typeof cryptoAPI.getRandomValues !== "function"
    ) {
        throw new Error("SECURE_UUID_UNAVAILABLE");
    }

    if (typeof cryptoAPI.randomUUID === "function") {
        return cryptoAPI.randomUUID();
    }

    // Անվտանգ UUID v4 պահուստային գեներացում։
    const bytes = new Uint8Array(16);

    cryptoAPI.getRandomValues(bytes);

    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;

    const hex = Array.from(
        bytes,
        byte => byte.toString(16).padStart(2, "0")
    ).join("");

    return (
        hex.slice(0, 8) + "-" +
        hex.slice(8, 12) + "-" +
        hex.slice(12, 16) + "-" +
        hex.slice(16, 20) + "-" +
        hex.slice(20)
    );
}


let fallbackSessionId = null;

    function getSessionId() {
    try {
        const saved = localStorage.getItem("zenix_session");

        if (saved && SESSION_ID_PATTERN.test(saved)) {
            return saved;
        }

        const id = makeSessionId();
        localStorage.setItem("zenix_session", id);

        return id;

    } catch {
        if (!fallbackSessionId) {
            fallbackSessionId = makeSessionId();
        }

        return fallbackSessionId;
    }
}

let sessionId = getSessionId();

// ==========================================
// AUTHENTICATION
// ==========================================

const AUTH_TOKEN_KEY = "zenix_auth_token";

let authToken = null;

try {
    authToken = localStorage.getItem(AUTH_TOKEN_KEY);
} catch (error) {
    console.error("AUTH STORAGE ERROR:", error);
}

function getAuthToken() {
    try {
        const token =
            localStorage.getItem(AUTH_TOKEN_KEY) ||
            sessionStorage.getItem(AUTH_TOKEN_KEY);

        authToken = token;

        if (!token) {
            throw new Error("AUTH_REQUIRED");
        }

        return token;

    } catch (error) {
        if (error.message === "AUTH_REQUIRED") {
            throw error;
        }

        throw new Error("AUTH_STORAGE_ERROR");
    }
}

function saveAuthToken(token, remember = true) {
    if (typeof token !== "string" || !token.trim()) {
        throw new Error("INVALID_AUTH_TOKEN");
    }

    try {
        localStorage.removeItem(AUTH_TOKEN_KEY);
        sessionStorage.removeItem(AUTH_TOKEN_KEY);

        if (remember) {
            localStorage.setItem(AUTH_TOKEN_KEY, token);
        } else {
            sessionStorage.setItem(AUTH_TOKEN_KEY, token);
        }

        authToken = token;

    } catch (error) {
        console.error("AUTH TOKEN SAVE ERROR:", error);
        throw new Error("AUTH_STORAGE_ERROR");
    }
}

function saveAuthUser(data, remember = true) {
    if (!data || typeof data.name !== "string" || !data.name.trim()) {
        throw new Error("INVALID_AUTH_USER");
    }

    try {
        localStorage.removeItem("zenix_user_name");
        sessionStorage.removeItem("zenix_user_name");

        const storage = remember ? localStorage : sessionStorage;

        storage.setItem("zenix_user_name", data.name.trim());

    } catch (error) {
        console.error("AUTH USER SAVE ERROR:", error);
        throw new Error("AUTH_STORAGE_ERROR");
    }
}

function logoutUser() {
    try {
        localStorage.removeItem(AUTH_TOKEN_KEY);
        sessionStorage.removeItem(AUTH_TOKEN_KEY);
        localStorage.removeItem("zenix_user_name");
        sessionStorage.removeItem("zenix_user_name");

        // Մաքրում ենք նախորդ օգտատիրոջ Session ID-ն։
        localStorage.removeItem("zenix_session");

    } catch (error) {
        console.error("AUTH LOGOUT ERROR:", error);
    }

    authToken = null;
    window.location.href = "register.html";
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[char];
    });
}

function updateAuthArea() {
    const authArea = document.getElementById("authArea");

    if (!authArea) return;

    let userName = "";

    try {
        userName =
            localStorage.getItem("zenix_user_name") ||
            sessionStorage.getItem("zenix_user_name") ||
            "";
    } catch (error) {
        console.error("AUTH USER READ ERROR:", error);
    }

    if (userName) {
        authArea.innerHTML = `
            <div class="auth-user">
                <span class="user-profile">
                    <i data-lucide="user-round"></i>
                    ${escapeHTML(userName)}
                </span>

                <button
                    class="logout-button"
                    onclick="logoutUser()"
                    title="Ելք"
                    aria-label="Ելք"
                    type="button"
                >
                    ↪
                </button>
            </div>
        `;
    } else {
        authArea.innerHTML = `
            <a href="register.html" class="auth-link">
                Մուտք / Գրանցում
            </a>
        `;
    }
}

updateAuthArea();


// ==========================================
// LOGIN AND REGISTER
// ==========================================

const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");

const loginButton = document.getElementById("login-button");
const registerButton = document.getElementById("register-button");

const authMessage = document.getElementById("auth-message");

function showAuthMessage(message, isError = false) {
    if (!authMessage) {
        alert(message);
        return;
    }

    authMessage.hidden = false;
    authMessage.textContent = message;
    authMessage.style.color = isError ? "#ff7777" : "#00d5ff";
    authMessage.style.marginTop = "15px";
    authMessage.style.fontSize = "13px";
    authMessage.style.textAlign = "center";
}
function setAuthLoading(button, loading, originalText) {
    if (!button) return;

    const isLoading = Boolean(loading);

    button.disabled = isLoading;
    button.style.opacity = isLoading ? "0.6" : "1";
    button.style.cursor = isLoading ? "wait" : "pointer";

    button.setAttribute("aria-busy", String(isLoading));

    const textElement = button.querySelector(".button-text");

    if (textElement) {
        if (isLoading) {
            textElement.textContent = "Խնդրում եմ սպասիր...";
        } else if (typeof originalText === "string") {
            textElement.textContent = originalText;
        }
    }
}
async function authRequest(endpoint, payload) {
    const response = await fetch(API_URL + endpoint, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    });

    let data;

    try {
        data = await response.json();
    } catch {
        throw new Error("Սերվերը սխալ պատասխան է վերադարձրել։");
    }

    if (!response.ok || !data.success) {
        const errors = {
            ALL_FIELDS_REQUIRED: "Լրացրու բոլոր դաշտերը։",
            INVALID_NAME: "Անունը պետք է լինի 2-50 նիշ։",
            INVALID_EMAIL: "Էլեկտրոնային փոստը ճիշտ չէ։",
            INVALID_PASSWORD: "Գաղտնաբառը պետք է լինի առնվազն 8 նիշ։",
            EMAIL_ALREADY_REGISTERED: "Այս էլեկտրոնային փոստով արդեն գրանցվել ես։",
            EMAIL_AND_PASSWORD_REQUIRED: "Լրացրու էլեկտրոնային փոստն ու գաղտնաբառը։",
            INVALID_CREDENTIALS: "Էլեկտրոնային փոստը կամ գաղտնաբառը սխալ է։",
            REGISTRATION_FAILED: "Գրանցումը չհաջողվեց։",
            LOGIN_FAILED: "Մուտքը չհաջողվեց։"
        };

        throw new Error(
            errors[data.error] || data.error || "Գործողությունը չհաջողվեց։"
        );
    }

    return data;
}


// REGISTER

 
async function registerUser() {
    if (!registerForm || !registerButton) return;

    if (!registerForm.reportValidity()) return;

    const name = document.getElementById("register-name").value.trim();
    const email = document.getElementById("register-email").value.trim();
    const password = document.getElementById("register-password").value;
    const confirmPassword = document.getElementById("confirm-password").value;

    if (password !== confirmPassword) {
        showAuthMessage("Գաղտնաբառերը չեն համընկնում։", true);
        return;
    }

    const originalText = "ԳՐԱՆՑՎԵԼ <span>→</span>";

    try {
        setAuthLoading(registerButton, true, originalText);

        const data = await authRequest("/api/register", {
            name,
            email,
            password
        });

        saveAuthToken(data.token, true);
        saveAuthUser(data, true);

        showAuthMessage("Գրանցումը հաջողվեց։ Բարի գալուստ ZENIX։");

        window.location.href = "index.html";

    } catch (error) {
        console.error("ZENIX REGISTER ERROR:", error);
        showAuthMessage(error.message, true);

    } finally {
        setAuthLoading(registerButton, false, originalText);
    }
}


// LOGIN

async function loginUser() {
    if (!loginForm || !loginButton) return;

    if (!loginForm.reportValidity()) return;

    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    const remember =
        document.getElementById("remember-me")?.checked ?? false;

    const originalText = "ՄՈՒՏՔ ԳՈՐԾԵԼ <span>→</span>";

    try {
        setAuthLoading(loginButton, true, originalText);

        const data = await authRequest("/api/login", {
            email,
            password
        });

        saveAuthToken(data.token, remember);
        saveAuthUser(data, remember);

        showAuthMessage("Մուտքը հաջողվեց։ Բարի վերադարձ։");

        window.location.href = "index.html";

    } catch (error) {
        console.error("ZENIX LOGIN ERROR:", error);
        showAuthMessage(error.message, true);

    } finally {
        setAuthLoading(loginButton, false, originalText);
    }
}




if (loginForm) {
    loginForm.addEventListener("submit", event => {
        event.preventDefault();
        loginUser();
    });
}

if (registerForm) {
    registerForm.addEventListener("submit", event => {
        event.preventDefault();
        registerUser();
    });
}

if (authMessage) {
    const forgotPassword = document.getElementById("forgot-password");

    if (forgotPassword) {
        forgotPassword.addEventListener("click", event => {
            event.preventDefault();

            showAuthMessage(
                "Գաղտնաբառի վերականգնումը դեռ միացված չէ։"
            );
        });
    }
}


// ==========================================
// ROBOT ANIMATIONS
// ==========================================

function startTalking() {
    if (talking) return;

    talking = true;

    try {
        mouth?.classList?.add("talking");
        robot?.classList?.add("talking");
    } catch (error) {
        console.warn("ZENIX START TALKING ERROR:", error);
    }
}

function stopTalking() {
    talking = false;

    try {
        mouth?.classList?.remove("talking");
        robot?.classList?.remove("talking");
    } catch (error) {
        console.warn("ZENIX STOP TALKING ERROR:", error);
    }
}
function robotTalk() {
    try {
        startTalking();

        // Անվտանգ, նախապես սկզբնավորված timer՝ առանց չհայտարարված փոփոխականի։
        if (window.ZENIX_ROBOT_TALK_TIMER !== null &&
            window.ZENIX_ROBOT_TALK_TIMER !== undefined) {
            clearTimeout(window.ZENIX_ROBOT_TALK_TIMER);
        }

        window.ZENIX_ROBOT_TALK_TIMER = setTimeout(() => {
            window.ZENIX_ROBOT_TALK_TIMER = null;

            try {
                stopTalking();
            } catch (error) {
                console.warn("ZENIX STOP TALKING ERROR:", error);
            }
        }, 1800);

    } catch (error) {
        console.warn("ZENIX ROBOT TALK ERROR:", error);
    }
}
function waveRobot() {
    if (!robot) return;

    robot.classList.remove("waving");

    void robot.offsetWidth;

    robot.classList.add("waving");

    setTimeout(() => {
        robot.classList.remove("waving");
    }, 3400);
}


function checkGreeting(text) {
    if (typeof text !== "string" || !text.trim()) {
        return false;
    }

    const normalized = text
        .toLowerCase()
        .normalize("NFC")
        .replace(/[!?.,՝։՞՜]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

    const greetings = [
        "բարև",
        "բարեւ",
        "բարև ձեզ",
        "բարեւ ձեզ",
        "բարև զենիքս",
        "բարև zenix",
        "ողջույն",
        "ողջույն ձեզ",
        "hello",
        "hi",
        "hey",
        "privet",
        "привет",
        "здравствуйте"
    ];

    return greetings.some(greeting =>
        normalized === greeting ||
        normalized.startsWith(greeting + " ")
    );
}


// ==========================================
// CHAT MESSAGES
// ==========================================


function appendInlineMarkdown(container, text) {
    const source = String(text ?? "");

    const pattern = /(`[^`\n]+`|\*\*[^*\n]+?\*\*|\*[^*\n]+?\*)/g;

    let lastIndex = 0;
    let match;

    while ((match = pattern.exec(source)) !== null) {
        if (match.index > lastIndex) {
            container.appendChild(
                document.createTextNode(
                    source.slice(lastIndex, match.index)
                )
            );
        }

        const token = match[0];
        let element;
        let content;

        if (token.startsWith("`")) {
            element = document.createElement("code");
            content = token.slice(1, -1);
        } else if (token.startsWith("**")) {
            element = document.createElement("strong");
            content = token.slice(2, -2);
        } else {
            element = document.createElement("em");
            content = token.slice(1, -1);
        }

        element.textContent = content;
        container.appendChild(element);

        lastIndex = pattern.lastIndex;
    }

    if (lastIndex < source.length) {
        container.appendChild(
            document.createTextNode(source.slice(lastIndex))
        );
    }
}


function renderMessageMarkdown(container, text) {
    const lines = String(text ?? "")
        .replace(/\r\n?/g, "\n")
        .split("\n");

    let paragraphLines = [];
    let currentList = null;
    let codeLines = null;

    function flushParagraph() {
        if (!paragraphLines.length) return;

        const paragraph = document.createElement("p");
        paragraph.className = "message-paragraph";

        paragraphLines.forEach((line, index) => {
            if (index > 0) {
                paragraph.appendChild(
                    document.createElement("br")
                );
            }

            appendInlineMarkdown(paragraph, line);
        });

        container.appendChild(paragraph);
        paragraphLines = [];
    }

    function endList() {
        currentList = null;
    }

    function addCodeBlock() {
        const pre = document.createElement("pre");
        const code = document.createElement("code");

        pre.className = "message-code-block";
        code.textContent = codeLines.join("\n");

        pre.appendChild(code);
        container.appendChild(pre);

        codeLines = null;
    }

    for (const line of lines) {

        // CODE BLOCKS

        if (codeLines !== null) {
            if (/^\s*```/.test(line)) {
                addCodeBlock();
            } else {
                codeLines.push(line);
            }

            continue;
        }

        if (/^\s*```/.test(line)) {
            flushParagraph();
            endList();
            codeLines = [];
            continue;
        }

        // EMPTY LINE

        if (!line.trim()) {
            flushParagraph();
            endList();
            continue;
        }

        // HEADINGS

        const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);

        if (headingMatch) {
            flushParagraph();
            endList();

            const level = headingMatch[1].length;
            const heading = document.createElement(`h${level}`);

            heading.className = "message-heading";

            appendInlineMarkdown(
                heading,
                headingMatch[2]
            );

            container.appendChild(heading);
            continue;
        }

        // HORIZONTAL RULE

        if (/^(\*\s*){3,}$|^(-\s*){3,}$|^_{3,}$/.test(line.trim())) {
            flushParagraph();
            endList();

            container.appendChild(
                document.createElement("hr")
            );

            continue;
        }

        // UNORDERED LIST

        const bulletMatch = line.match(/^\s*[*+-]\s+(.+)$/);

        // ORDERED LIST

        const orderedMatch = line.match(/^\s*\d+[.)]\s+(.+)$/);

        if (bulletMatch || orderedMatch) {
            flushParagraph();

            const type = bulletMatch ? "ul" : "ol";

            if (
                !currentList ||
                currentList.tagName.toLowerCase() !== type
            ) {
                endList();

                currentList = document.createElement(type);
                currentList.className = "message-list";

                container.appendChild(currentList);
            }

            const item = document.createElement("li");

            appendInlineMarkdown(
                item,
                bulletMatch
                    ? bulletMatch[1]
                    : orderedMatch[1]
            );

            currentList.appendChild(item);
            continue;
        }

        // BLOCKQUOTE

        const quoteMatch = line.match(/^\s*>\s?(.*)$/);

        if (quoteMatch) {
            flushParagraph();
            endList();

            const quote = document.createElement("blockquote");

            appendInlineMarkdown(
                quote,
                quoteMatch[1]
            );

            container.appendChild(quote);
            continue;
        }

        // NORMAL TEXT

        endList();
        paragraphLines.push(line);
    }

    flushParagraph();

    if (codeLines !== null) {
        addCodeBlock();
    }
}


function createMessageElement(text, sender = "bot") {
    const message = document.createElement("div");

    message.className = sender === "user"
        ? "message user-message"
        : "message";

    if (sender === "user") {
        message.textContent = String(text ?? "");
    } else {
        message.classList.add("message-markdown");

        renderMessageMarkdown(message, text);
    }

    return message;
}


function addMessage(text, sender = "bot") {
    if (!messages) return null;

    const message = createMessageElement(text, sender);

    messages.appendChild(message);
    messages.scrollTop = messages.scrollHeight;

    return message;
}

function showLoading() {
    if (!messages) return null;

    const loading = document.createElement("div");

    loading.className = "message loading-message";

    const currentLanguage = String(
        window.ZENIX_LANGUAGE?.getCurrentLanguage?.() || "hy"
    ).slice(0, 2).toLowerCase();

    const loadingTexts = {
        hy: "ZENIX-ը մտածում է... 💙",
        en: "ZENIX is thinking... 💙",
        ru: "ZENIX думает... 💙"
    };

    loading.textContent =
        loadingTexts[currentLanguage] || loadingTexts.hy;

    messages.appendChild(loading);
    messages.scrollTop = messages.scrollHeight;

    return loading;
}


// ==========================================
// AUDIO UTILITIES
// ==========================================

function base64ToWav(base64, sampleRate = 24000) {
    if (typeof base64 !== "string" || !base64.trim()) {
        throw new Error("INVALID_AUDIO_BASE64");
    }

    if (
        !Number.isInteger(sampleRate) ||
        sampleRate < 1 ||
        sampleRate > 384000
    ) {
        throw new Error("INVALID_AUDIO_SAMPLE_RATE");
    }

    let binary;

    try {
        binary = atob(base64.replace(/\s/g, ""));
    } catch (error) {
        throw new Error("INVALID_AUDIO_BASE64");
    }

    const length = binary.length;

    if (length === 0 || length % 2 !== 0) {
        throw new Error("INVALID_PCM_AUDIO_LENGTH");
    }

    if (length > 0xFFFFFFFF - 36) {
        throw new Error("AUDIO_FILE_TOO_LARGE");
    }

    const buffer = new ArrayBuffer(44 + length);
    const view = new DataView(buffer);

    function writeString(offset, value) {
        for (let i = 0; i < value.length; i++) {
            view.setUint8(offset + i, value.charCodeAt(i));
        }
    }

    writeString(0, "RIFF");
    view.setUint32(4, 36 + length, true);
    writeString(8, "WAVE");
    writeString(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(36, "data");
    view.setUint32(40, length, true);

    for (let i = 0; i < length; i++) {
        view.setUint8(44 + i, binary.charCodeAt(i));
    }

    return new Blob([buffer], {
        type: "audio/wav"
    });
}


// ==========================================
// BROWSER VOICE FALLBACK
// ==========================================

function speakWithBrowser(text) {
    return new Promise((resolve, reject) => {
        if (typeof text !== "string" || !text.trim()) {
            reject(new Error("INVALID_SPEECH_TEXT"));
            return;
        }

        if (
            !("speechSynthesis" in window) ||
            typeof SpeechSynthesisUtterance === "undefined"
        ) {
            reject(new Error("Browser speech is not supported."));
            return;
        }

        const synthesis = window.speechSynthesis;

        try {
            synthesis.cancel();

            const utterance = new SpeechSynthesisUtterance(text);

            const currentLanguage =
                window.ZENIX_LANGUAGE?.getCurrentLanguage() || "hy";

            const voiceLanguages = {
                hy: "hy-AM",
                en: "en-US",
                ru: "ru-RU"
            };

            const selectedLanguage =
                voiceLanguages[currentLanguage] || "hy-AM";

            utterance.lang = selectedLanguage;

            const selectVoice = () => {
                const voices = synthesis.getVoices();

                return voices.find(voice =>
                    voice.lang.toLowerCase() === selectedLanguage.toLowerCase()
                ) || voices.find(voice =>
                    voice.lang.toLowerCase().startsWith(currentLanguage)
                );
            };

            const selectedVoice = selectVoice();

// Հայերեն ձայնի բացակայության դեպքում
// չենք օգտագործում անգլերեն կամ այլ ձայն։
if (currentLanguage === "hy" && !selectedVoice) {
    throw new Error("ARMENIAN_BROWSER_VOICE_NOT_AVAILABLE");
}

if (selectedVoice) {
    utterance.voice = selectedVoice;
}

            let completed = false;

            const finish = (error = null) => {
                if (completed) return;

                completed = true;

                stopTalking();

                if (error) {
                    reject(error);
                } else {
                    resolve();
                }
            };

            utterance.onstart = () => {
                startTalking();
            };

            utterance.onend = () => {
                finish();
            };

            utterance.onerror = event => {
                finish(new Error(event.error || "Browser voice error"));
            };

            synthesis.speak(utterance);

        } catch (error) {
            stopTalking();
            reject(error);
        }
    });
}


// ==========================================
// MAIN ZENIX VOICE
// ==========================================


function stopVoiceOutput() {
    const currentAudio = activeVoiceAudio;
    activeVoiceAudio = null;

    if (currentAudio) {
        try {
            currentAudio.pause();
            currentAudio.currentTime = 0;
        } catch (error) {
            console.warn("ZENIX VOICE STOP ERROR:", error);
        }

        if (typeof currentAudio.onended === "function") {
            currentAudio.onended();
        }
    }

    try {
        if (
            "speechSynthesis" in window &&
            typeof window.speechSynthesis.cancel === "function"
        ) {
            window.speechSynthesis.cancel();
        }
    } catch (error) {
        console.warn("ZENIX BROWSER VOICE STOP ERROR:", error);
    }

    stopTalking();
}

async function speakReply(text) {
    if (!ZENIX_VOICE_OUTPUT_ENABLED) return;
    let audioUrl = null;
    let audio = null;

    try {
        if (typeof text !== "string" || !text.trim()) {
            throw new Error("INVALID_SPEECH_TEXT");
        }

        const token = getAuthToken();

const response = await fetch(API_URL + "/api/speech", {
    method: "POST",
    headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + token
    },
    body: JSON.stringify({ text })
});

if (!ZENIX_VOICE_OUTPUT_ENABLED) return;

if (response.status === 401) {
    logoutUser();
    return;
}

        const responseText = await response.text();

        if (!ZENIX_VOICE_OUTPUT_ENABLED) return;

        let data;

        try {
            data = responseText
                ? JSON.parse(responseText)
                : null;
        } catch (error) {
            throw new Error("SPEECH_INVALID_JSON");
        }

        if (!response.ok) {
            throw new Error(
                data?.error || "Speech API error"
            );
        }

        if (
            !data ||
            typeof data.audio !== "string" ||
            !data.audio.trim()
        ) {
            throw new Error("INVALID_AUDIO_DATA");
        }

        const mimeType = String(data.mimeType || "")
            .toLowerCase();

        let audioBlob;

        if (mimeType.includes("wav")) {
            const binary = atob(data.audio);
            const bytes = new Uint8Array(binary.length);

            for (let i = 0; i < binary.length; i++) {
                bytes[i] = binary.charCodeAt(i);
            }

            audioBlob = new Blob([bytes], {
                type: "audio/wav"
            });

        } else {
            const match = mimeType.match(/rate=(\d+)/i);

            const sampleRate = match
                ? Number(match[1])
                : 24000;

            audioBlob = base64ToWav(
                data.audio,
                sampleRate
            );
        }

        if (!audioBlob || !audioBlob.size) {
            throw new Error("INVALID_AUDIO_BLOB");
        }

        audioUrl = URL.createObjectURL(audioBlob);
        audio = new Audio(audioUrl);
        activeVoiceAudio = audio;

        await new Promise((resolve, reject) => {
            let completed = false;

            const finish = (error = null) => {
                if (completed) return;

                completed = true;

                if (activeVoiceAudio === audio) {
                    activeVoiceAudio = null;
                }

                audio.onended = null;
                audio.onerror = null;

                if (error) {
                    reject(error);
                } else {
                    resolve();
                }
            };

            audio.onended = () => {
                finish();
            };

            audio.onerror = () => {
                finish(new Error("Audio playback failed."));
            };

            audio.play()
                .then(() => {
                    if (
                        ZENIX_VOICE_OUTPUT_ENABLED &&
                        activeVoiceAudio === audio
                    ) {
                        startTalking();
                    }
                })
                .catch(error => {
                    finish(error);
                });
        });

    } catch (error) {
        if (!ZENIX_VOICE_OUTPUT_ENABLED) return;

        console.warn(
            "GEMINI VOICE UNAVAILABLE. USING BROWSER VOICE:",
            error.message
        );

        try {
            await speakWithBrowser(text);

        } catch (browserError) {
            console.error(
                "BROWSER VOICE ERROR:",
                browserError
            );

            if (ZENIX_VOICE_OUTPUT_ENABLED) {
                addMessage(
                    "ZENIX-ը չկարողացավ խոսել։ Փորձիր կրկին 💙"
                );
            }
        }

    } finally {
        stopTalking();

        if (audio) {
            if (activeVoiceAudio === audio) {
                activeVoiceAudio = null;
            }

            audio.onended = null;
            audio.onerror = null;

            try {
                audio.pause();
                audio.removeAttribute("src");
                audio.load();
            } catch (cleanupError) {
                console.warn("ZENIX AUDIO CLEANUP ERROR:", cleanupError);
            }
        }

        if (audioUrl) {
            URL.revokeObjectURL(audioUrl);
        }
    }
}


// ==========================================
// SEND MESSAGE
// ==========================================



async function sendMessage(source = "text") {
    if (!input || !messages || busy) return;

    const text = input.value.trim();

    if (!text) return;

    let token;

    try {
        token = getAuthToken();
    } catch (error) {
        logoutUser();
        return;
    }

    busy = true;
    let loading = null;

    if (sendBtn) {
        sendBtn.disabled = true;
    }

    try {
        try {
            if (checkGreeting(text)) {
                waveRobot();
            }
        } catch (error) {
            console.warn("ZENIX GREETING ERROR:", error);
        }

        // Պատրաստում ենք հարցման պատմությունը
        // առանց հիմնական history-ն փոխելու։
        // Սերվերին ուղարկում ենք միայն վերջին 20 հաղորդագրությունը.
        // Էկրանին ցուցադրվող հին հաղորդագրությունները չեն ջնջվում։
        const requestHistory = [
            ...history,
            {
                role: "user",
                text
            }
        ].slice(-20);

        // Հաղորդագրությունը անմիջապես ցույց ենք տալիս զրույցում,
        // որպեսզի ուղարկելուց հետո չսպասի սերվերի պատասխանին։
        addMessage(text, "user");

        // Մաքրում ենք մուտքագրման դաշտը անմիջապես ուղարկելուց հետո։
        // Եթե օգտատերը նոր տեքստ գրի հարցման ընթացքում, այն չենք ջնջի։
        if (input.value.trim() === text) {
            input.value = "";
        }

        loading = showLoading();

        const response = await fetch(API_URL + "/api/chat", {
    method: "POST",
    headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + token
    },
    body: JSON.stringify({
        sessionId,
        history: requestHistory
    })
});



        if (response.status === 401) {
            logoutUser();
            return;
        }

        const responseText = await response.text();

        let data = null;

        try {
            data = responseText
                ? JSON.parse(responseText)
                : null;
        } catch (error) {
            throw new Error("SERVER_INVALID_JSON");
        }

        if (!response.ok) {
            throw new Error(
                data?.error || "ZENIX CHAT ERROR"
            );
        }

        if (
            !data ||
            typeof data.reply !== "string" ||
            !data.reply.trim()
        ) {
            throw new Error("INVALID_CHAT_REPLY");
        }

        // Միայն հաջող պատասխանից հետո
        // պահպանում ենք հաղորդագրությունները։
        history.push({
            role: "user",
            text
        });

        history.push({
            role: "assistant",
            text: data.reply
        });

        // Պահում ենք միայն վերջին 20 գրառումը՝ հիշողության աճը սահմանափակելու համար։
        // Ամբողջ տեսանելի զրույցը մնում է messages տարրում։
        if (history.length > 20) {
            history = history.slice(-20);
        }

        // Օգտատիրոջ հաղորդագրությունն արդեն ցուցադրված է։
        // Այստեղ ավելացնում ենք միայն ZENIX-ի պատասխանը։
    addMessage(data.reply, "bot");

if (
    source === "voice" &&
    ZENIX_VOICE_OUTPUT_ENABLED
) {
    void speakReply(data.reply);
}
    } catch (error) {
        console.error("ZENIX CHAT ERROR:", error);

        addMessage(
            "Կներես, հաղորդագրությունն ուղարկելիս սխալ առաջացավ։ Փորձիր կրկին։"
        );

    } finally {
        if (loading) {
            loading.remove();
        }

        busy = false;

        if (sendBtn) {
            sendBtn.disabled = false;
        }

        if (input) {
            input.focus();
        }
    }
}




// SEND BUTTON
if (sendBtn) {
    sendBtn.addEventListener("click", sendMessage);
} else {
    console.error("ZENIX: sendBtn not found");
}

// ==========================================
// ZENIX SEND MESSAGE
// ==========================================





// ENTER KEY

if (input) {
    input.addEventListener("keydown", event => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            sendMessage();
        }
    });
}


function updateVoiceButton(isRecording) {
    if (!voiceBtn) return;

    const language = String(
        window.ZENIX_LANGUAGE?.getCurrentLanguage?.() || "hy"
    ).slice(0, 2).toLowerCase();

    const labels = {
        hy: {
            microphone: "Խոսափող",
            stop: "Դադարեցնել ձայնագրությունը",
            disabled: "Մուտքային ձայնն անջատված է"
        },
        en: {
            microphone: "Microphone",
            stop: "Stop recording",
            disabled: "Voice input is off"
        },
        ru: {
            microphone: "Микрофон",
            stop: "Остановить запись",
            disabled: "Входящий звук выключен"
        }
    };

    const currentLabels = labels[language] || labels.hy;

    const inputEnabled = Boolean(ZENIX_VOICE_INPUT_ENABLED);

    const buttonLabel = !inputEnabled
        ? currentLabels.disabled
        : isRecording
            ? currentLabels.stop
            : currentLabels.microphone;

    voiceBtn.disabled = !inputEnabled;
    voiceBtn.setAttribute("aria-disabled", String(!inputEnabled));
    voiceBtn.setAttribute("aria-label", buttonLabel);

    voiceBtn.setAttribute(
        "aria-pressed",
        String(Boolean(inputEnabled && isRecording))
    );

    voiceBtn.classList.toggle(
        "listening",
        Boolean(inputEnabled && isRecording)
    );
}


// ==========================================
// MICROPHONE
// ==========================================

async function startListening() {
    if (!ZENIX_VOICE_INPUT_ENABLED) return;

    if (starting || listening || mediaRecorder) {
        return;
    }

    if (
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia ||
        typeof MediaRecorder === "undefined"
    ) {
        addMessage("Քո դիտարկիչը չի աջակցում ձայնագրությանը։");
        return;
    }

    starting = true;
    micStartCancelled = false;

    let stream = null;

    try {
        stream = await navigator.mediaDevices.getUserMedia({
            audio: true
        });

        // Եթե օգտատերը չեղարկել է միացումը։
        if (micStartCancelled) {
            stream.getTracks().forEach(track => track.stop());
            return;
        }

        recordedChunks = [];

        const mimeTypes = [
            "audio/webm;codecs=opus",
            "audio/webm",
            "audio/mp4"
        ];

        let recorderOptions = {};

        if (typeof MediaRecorder.isTypeSupported === "function") {
            const supportedType = mimeTypes.find(type =>
                MediaRecorder.isTypeSupported(type)
            );

            if (supportedType) {
                recorderOptions.mimeType = supportedType;
            }
        }

        const recorder = new MediaRecorder(
            stream,
            recorderOptions
        );

        mediaRecorder = recorder;

        let recordingFailed = false;
        let recordingCancelled = false;

        const cancelThisRecording = () => {
            recordingCancelled = true;
        };

        cancelActiveRecording = cancelThisRecording;

        let recordedBytes = 0;
        let sizeLimitReached = false;

        recorder.ondataavailable = event => {
            const chunk = event.data;

            if (!chunk || chunk.size <= 0 || recordingFailed) {
                return;
            }

            if (recordedBytes + chunk.size > MAX_VOICE_AUDIO_BYTES) {
                recordingFailed = true;

                if (!sizeLimitReached) {
                    sizeLimitReached = true;
                    addMessage(
                        "Ձայնագրությունը չափազանց մեծ է։ Խնդրում եմ ուղարկիր ավելի կարճ ձայնային հաղորդագրություն։"
                    );
                }

                if (recorder.state !== "inactive") {
                    try {
                        recorder.stop();
                    } catch (stopError) {
                        console.warn("ZENIX AUDIO LIMIT STOP ERROR:", stopError);
                    }
                }

                return;
            }

            recordedBytes += chunk.size;
            recordedChunks.push(chunk);
        };

        recorder.onerror = event => {
            recordingFailed = true;

            console.error(
                "MEDIA RECORDER ERROR:",
                event.error || event
            );

            addMessage(
                "Ձայնագրության ընթացքում սխալ առաջացավ։ Խնդրում եմ կրկին փորձիր։"
            );
        };

        recorder.onstop = async () => {
            // Սահմանաչափի/սխալի դեպքում չենք ստեղծում լրացուցիչ մեծ Blob։
            const audioBlob = (recordingFailed || recordingCancelled)
                ? null
                : new Blob(recordedChunks, {
                    type: recorder.mimeType || "audio/webm"
                });

            recordedChunks = [];

            stream.getTracks().forEach(track => track.stop());

            if (mediaRecorder === recorder) {
                mediaRecorder = null;
            }

            if (cancelActiveRecording === cancelThisRecording) {
                cancelActiveRecording = null;
            }

            listening = false;

        updateVoiceButton(false);

            if (
                !recordingFailed &&
                !recordingCancelled &&
                audioBlob &&
                audioBlob.size > 0
            ) {
                await sendAudioForTranscription(
                    audioBlob,
                    audioBlob.type
                );
            }
        };

        // Պարբերական փոքր կտորները թույլ են տալիս վերահսկել հիշողության օգտագործումը։
        recorder.start(1000);

        listening = true;
updateVoiceButton(true);

    } catch (error) {
        console.error("START RECORDING ERROR:", error);

        if (stream) {
            stream.getTracks().forEach(track => track.stop());
        }

        if (mediaRecorder) {
            mediaRecorder = null;
        }

        recordedChunks = [];
        listening = false;

        updateVoiceButton(false);

        if (error.name === "NotAllowedError") {
            addMessage(
                "Խոսափողի օգտագործման թույլտվությունը մերժված է։ Խնդրում եմ թույլատրի՛ր այն։"
            );
        } else if (error.name === "NotFoundError") {
            addMessage(
                "Խոսափող չի հայտնաբերվել։"
            );
        } else if (error.name === "NotReadableError") {
            addMessage(
                "Խոսափողը հասանելի չէ։ Հնարավոր է՝ այն օգտագործվում է մեկ այլ ծրագրի կողմից։"
            );
        } else {
            addMessage(
                "Չհաջողվեց միացնել խոսափողը։ Խնդրում եմ կրկին փորձիր։"
            );
        }

    } finally {
        starting = false;
        micStartCancelled = false;
    }
}


// STOP LISTENING

function stopListening(discardRecording = false) {
    if (discardRecording && cancelActiveRecording) {
        cancelActiveRecording();
    }

    if (starting) {
        micStartCancelled = true;
    }

    listening = false;

    try {
        if (
            mediaRecorder &&
            mediaRecorder.state !== "inactive"
        ) {
            mediaRecorder.stop();
        }
    } catch (error) {
        console.error("STOP RECORDING ERROR:", error);
    }

    if (voiceBtn) {
      updateVoiceButton(false);
    }
}


// ==========================================
// MICROPHONE BUTTON
// ==========================================

if (voiceBtn) {
    voiceBtn.type = "button";

    voiceBtn.addEventListener("click", () => {
        if (listening) {
            stopListening();
        } else {
            startListening();
        }
    });
}

// ==========================================


// TRANSCRIPTION


// ==========================================
// CONVERT RECORDED AUDIO TO WAV
// ==========================================

async function convertRecordedAudioToWav(blob) {
    if (!blob || !blob.size) {
        throw new Error("EMPTY_AUDIO");
    }

    if (blob.size > MAX_VOICE_AUDIO_BYTES) {
        throw new Error("AUDIO_TOO_LARGE");
    }

    const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) {
        throw new Error("AUDIO_CONTEXT_UNAVAILABLE");
    }

    const audioContext = new AudioContextClass();

    let decodedAudio;

    try {
        const audioData = await blob.arrayBuffer();

        decodedAudio = await audioContext.decodeAudioData(
            audioData.slice(0)
        );

    } finally {
        try {
            await audioContext.close();
        } catch (error) {
            console.warn("AUDIO CONTEXT CLOSE ERROR:", error);
        }
    }

    const sampleRate = decodedAudio.sampleRate;
    const frameCount = decodedAudio.length;
    const channelCount = decodedAudio.numberOfChannels;

    const dataSize = frameCount * 2;

    if (44 + dataSize > MAX_VOICE_AUDIO_BYTES) {
        throw new Error("AUDIO_TOO_LARGE");
    }

    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    function writeString(offset, value) {
        for (let i = 0; i < value.length; i++) {
            view.setUint8(offset + i, value.charCodeAt(i));
        }
    }

    // WAV HEADER

    writeString(0, "RIFF");
    view.setUint32(4, 36 + dataSize, true);
    writeString(8, "WAVE");
    writeString(12, "fmt ");

    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);

    writeString(36, "data");
    view.setUint32(40, dataSize, true);

    // CONVERT TO MONO PCM 16-BIT

    const channels = [];

    for (let channel = 0; channel < channelCount; channel++) {
        channels.push(decodedAudio.getChannelData(channel));
    }

    for (let i = 0; i < frameCount; i++) {
        let sample = 0;

        for (let channel = 0; channel < channelCount; channel++) {
            sample += channels[channel][i];
        }

        sample /= channelCount;
        sample = Math.max(-1, Math.min(1, sample));

        const pcmValue = sample < 0
            ? sample * 0x8000
            : sample * 0x7FFF;

        view.setInt16(44 + i * 2, pcmValue, true);
    }

    return new Blob([buffer], {
        type: "audio/wav"
    });
}


// ==========================================
// TRANSCRIPTION
// ==========================================

async function sendAudioForTranscription(blob, mimeType) {
    if (!ZENIX_VOICE_INPUT_ENABLED) return;
    try {
        if (!blob || !blob.size) {
            throw new Error("EMPTY_AUDIO");
        }

        addMessage(
            "ZENIX-ը մշակում է քո ձայնային հաղորդագրությունը... 🎧"
        );

        // WEBM / MP4 -> WAV

        const wavBlob = await convertRecordedAudioToWav(blob);

        if (!ZENIX_VOICE_INPUT_ENABLED) return;

        // WAV -> BASE64

        const base64 = await new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = () => {
                if (typeof reader.result !== "string") {
                    reject(new Error("AUDIO_READ_FAILED"));
                    return;
                }

                const separator = reader.result.indexOf(",");

                if (separator === -1) {
                    reject(new Error("INVALID_AUDIO_DATA"));
                    return;
                }

                resolve(reader.result.slice(separator + 1));
            };

            reader.onerror = () => {
                reject(new Error("AUDIO_READ_FAILED"));
            };

            reader.readAsDataURL(wavBlob);
        });

        if (!ZENIX_VOICE_INPUT_ENABLED) return;

        // GET AUTH TOKEN

        const token = getAuthToken();

        // SEND TO SERVER

        const response = await fetch(
            API_URL + "/api/transcribe",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " + token
                },
                body: JSON.stringify({
                    audio: base64,
                    mimeType: "audio/wav"
                })
            }
        );

        let data;

        try {
            data = await response.json();
        } catch {
            throw new Error("SERVER_INVALID_JSON");
        }

        if (response.status === 401) {
            logoutUser();
            return;
        }

        if (!ZENIX_VOICE_INPUT_ENABLED) return;

        if (!response.ok || !data?.success) {
            throw new Error(
                data?.error || "TRANSCRIPTION_FAILED"
            );
        }

        if (
            typeof data.text !== "string" ||
            !data.text.trim()
        ) {
            throw new Error("NO_SPEECH_RECOGNIZED");
        }

        if (!input) {
            throw new Error("INPUT_NOT_FOUND");
        }

        // PUT RECOGNIZED TEXT INTO CHAT

        input.value = data.text.trim();

        // SEND THE RECOGNIZED TEXT TO ZENIX

        if (!ZENIX_VOICE_INPUT_ENABLED) return;

        await sendMessage("voice");

    } catch (error) {
        console.error("TRANSCRIPTION ERROR:", error);

        const message = String(error.message || "").toLowerCase();

        if (
            message.includes("quota") ||
            message.includes("429") ||
            message.includes("resource_exhausted")
        ) {
            addMessage(
                "ZENIX-ի ձայնային ծառայության սահմանաչափը սպառվել է։ Փորձիր ավելի ուշ։ 💙"
            );
        } else {
            addMessage(
                "Ձայնի մշակման ժամանակ սխալ առաջացավ։ Փորձիր կրկին։ 💙"
            );
        }
    }
}





// MICROPHONE BUTTON

// Խոսափողի կրկնվող listener-ը հեռացված է։

// Duplicate voice listener removed; the single listener is registered above.
// ==========================================
// START ZENIX
// ==========================================

console.log("ZENIX CHAT CONNECTED! рџ’™");

waveRobot();


// ==========================================
// ZENIX PAGE NAVIGATION
// ==========================================

(function initZenixNavigation() {
    "use strict";



const pages = {
    home: document.getElementById("homePage"),
    chats: document.getElementById("chatsPage"),
    favorites: document.getElementById("favoritesPage"),
    settings: document.getElementById("settingsPanel"),
    about: document.getElementById("aboutPage"),
    buy: document.getElementById("buyPage"),
    pricing: document.getElementById("pricingPage"),
    privacy: document.getElementById("privacyPage"),
    contact: document.getElementById("contactPage"),
    help: document.getElementById("helpPage"),
    terms: document.getElementById("termsPage")
};




const titleKeys = {
    home: "interface.title",
    chats: "navigation.chats",
    favorites: "navigation.favorites",
    settings: "interface.settings",
    about: "navigation.about",
    buy: "buy.title",
    pricing: "pricing.title",
    privacy: "privacy.title",
    contact: "contact.title",
    help: "help.title",
    terms: "terms.title"
};


const fallbackTitles = {
    home: "Բարի գալուստ ZENIX",
    chats: "Զրույցներ",
    favorites: "Սիրվածներ",
    settings: "Կարգավորումներ",
    about: "Մեր մասին",
    buy: "Առնել",
    pricing: "Գներ",
    privacy: "Գաղտնիության քաղաքականություն",
    contact: "Կապ մեզ հետ",
    help: "Օգնության կենտրոն",
    terms: "Օգտագործման պայմաններ"
};

    const title = document.getElementById("pageTitle");

    const buttons = document.querySelectorAll(
        ".sidebar nav button[data-page]"
    );

    let currentPage = "home";

    function updatePageTitle() {
        if (!title) return;

        const key = titleKeys[currentPage];

        const translated = window.ZENIX_T
            ? window.ZENIX_T(key, "")
            : "";

        title.textContent =
            translated || fallbackTitles[currentPage];
    }

    function openPage(name) {
        if (!pages[name]) return;

        currentPage = name;

        Object.entries(pages).forEach(([key, page]) => {
            if (!page) return;

            page.hidden = key !== name;
            page.classList.toggle("active", key === name);
        });

        buttons.forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.page === name
            );
        });

        updatePageTitle();

        try {
            sessionStorage.setItem("zenix_current_page", name);
        } catch (error) {
            console.warn("PAGE STORAGE ERROR:", error);
        }
    }

    buttons.forEach(button => {
        button.addEventListener("click", () => {
            openPage(button.dataset.page);
        });
    });

    document.querySelectorAll(".back-home").forEach(button => {
        button.addEventListener("click", () => {
            openPage("home");
        });
    });

    openPage("home");

    window.ZENIX_NAVIGATION = {
        openPage,
        getCurrentPage: () => currentPage,
        updatePageTitle
    };

    console.log("ZENIX NAVIGATION CONNECTED рџ’™");
})();


// ==========================================
// ZENIX LANGUAGE SYSTEM
// ==========================================

(function initZenixLanguage() {
    "use strict";

    const languageSelect = document.getElementById("languageSelect");

    const LANGUAGE_STORAGE_KEY = "zenix_language";

    if (!languageSelect) {
        console.error("ZENIX LANGUAGE: languageSelect not found");
        return;
    }

    if (
        !window.ZENIX_LANGUAGE ||
        !window.ZENIX_TRANSLATIONS ||
        typeof window.ZENIX_T !== "function"
    ) {
        console.error("ZENIX LANGUAGE SYSTEM NOT LOADED");
        return;
    }

    function getSavedLanguage() {
        try {
            const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);

            return window.ZENIX_LANGUAGE.isSupportedLanguage(saved)
                ? saved
                : "hy";

        } catch (error) {
            console.warn("LANGUAGE STORAGE ERROR:", error);
            return "hy";
        }
    }

function applyPageTranslations() {
    const translate = window.ZENIX_T;

    if (typeof translate !== "function") return;

    document.querySelectorAll("[data-i18n]").forEach(element => {
        const key = element.getAttribute("data-i18n");
        const translated = translate(key, "");

        if (!translated) return;

        // Պահպանում ենք ուղարկելու և խոսափողի կոճակների պատկերակները։
        if (
            element.id === "sendBtn" ||
            element.id === "voiceBtn"
        ) {
            element.setAttribute("aria-label", translated);
            return;
        }

        if (element.classList.contains("button-label")) {
            const button = element.closest("button");

            if (button) {
                button.setAttribute("aria-label", translated);
            }

            return;
        }

        // Թարմացնում ենք տեսանելի տեքստը։
        element.textContent = translated;
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach(element => {
        const key = element.getAttribute("data-i18n-placeholder");
        const translated = translate(key, "");

        if (translated) {
            element.placeholder = translated;
        }
    });

    document.querySelectorAll("[data-i18n-title]").forEach(element => {
        const key = element.getAttribute("data-i18n-title");
        const translated = translate(key, "");

        if (translated) {
            element.title = translated;
        }
    });

    document.documentElement.lang =
        window.ZENIX_LANGUAGE.getCurrentLanguage();

    const language = window.ZENIX_LANGUAGE.getLanguage();

    document.documentElement.dir =
        language?.direction || "ltr";

    window.ZENIX_NAVIGATION?.updatePageTitle();
}


    function changeLanguage(code) {
        try {
            const language = window.ZENIX_LANGUAGE.setLanguage(code);

            languageSelect.value = code;

            try {
                localStorage.setItem(LANGUAGE_STORAGE_KEY, code);
            } catch (error) {
                console.warn("LANGUAGE SAVE ERROR:", error);
            }

            applyPageTranslations();

            console.log("ZENIX LANGUAGE CHANGED:", language.name);

        } catch (error) {
            console.error("ZENIX LANGUAGE ERROR:", error);

            languageSelect.value =
                window.ZENIX_LANGUAGE.getCurrentLanguage();
        }
    }

    // RESTORE SAVED LANGUAGE

    const savedLanguage = getSavedLanguage();

    changeLanguage(savedLanguage);

    // LANGUAGE SELECTOR

    languageSelect.addEventListener("change", event => {
        changeLanguage(event.target.value);
    });

    // LANGUAGE CHANGE EVENT

    window.addEventListener(
        "zenix:languageChanged",
        applyPageTranslations
    );

    console.log("ZENIX LANGUAGE CONNECTED рџ’™");

})();
// ==========================================
// ZENIX MOBILE PANEL CONTROL
// Ф±ХѕХҐХ¬ХЎЦЃХ¶ХҐХ¬ cods.js-Х« ХЎХґХҐХ¶ХЎХѕХҐЦЂХ»ХёЦ‚Хґ
// ==========================================

(function initZenixMobilePanels() {
    "use strict";

    function initializeMobilePanels() {
        const menuBtn = document.getElementById("mobileMenuBtn");
        const statusBtn = document.getElementById("mobileStatusBtn");
        const overlay = document.getElementById("mobileOverlay");

        const sidebar = document.querySelector(".sidebar");
        const rightbar = document.querySelector(".rightbar");

        // Ձախ մենյուն այլևս կախված չէ աջ վահանակից։
        if (!menuBtn || !sidebar) {
            console.error("ZENIX: Mobile menu elements not found");
            return;
        }

        function closePanels() {
            document.body.classList.remove(
                "zenix-left-open",
                "zenix-right-open"
            );

            menuBtn.setAttribute("aria-expanded", "false");

            statusBtn?.setAttribute("aria-expanded", "false");
            overlay?.setAttribute("aria-hidden", "true");
        }

        function openLeftPanel() {
            closePanels();

            document.body.classList.add("zenix-left-open");

            menuBtn.setAttribute("aria-expanded", "true");
            overlay?.setAttribute("aria-hidden", "false");
        }

        menuBtn.addEventListener("click", function(event) {
            event.preventDefault();

            const isOpen = document.body.classList.contains(
                "zenix-left-open"
            );

            if (isOpen) {
                closePanels();
            } else {
                openLeftPanel();
            }
        });

        // Աջ վահանակը միացվում է անկախ։
        if (statusBtn && rightbar) {
            statusBtn.addEventListener("click", function(event) {
                event.preventDefault();

                const isOpen = document.body.classList.contains(
                    "zenix-right-open"
                );

                if (isOpen) {
                    closePanels();
                } else {
                    closePanels();

                    document.body.classList.add("zenix-right-open");

                    statusBtn.setAttribute("aria-expanded", "true");
                    overlay?.setAttribute("aria-hidden", "false");
                }
            });
        }

        overlay?.addEventListener("click", closePanels);

        sidebar.addEventListener("click", function(event) {
            const pageButton = event.target.closest(
                "nav button[data-page]"
            );

            if (pageButton) {
                closePanels();
            }
        });

        document.addEventListener("keydown", function(event) {
            if (event.key === "Escape") {
                closePanels();
            }
        });

        window.addEventListener("resize", function() {
            if (window.innerWidth > 750) {
                closePanels();
            }
        });

        console.log("ZENIX MOBILE PANELS CONNECTED");
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initializeMobilePanels,
            { once: true }
        );
    } else {
        initializeMobilePanels();
    }

})();



/* ==========================================
   ZENIX CHAT MANAGEMENT SYSTEM
========================================== */

(function initZenixChatManager() {
    "use strict";

    if (!newChatBtn || !chatList || !chatEmptyState) {
        console.error("ZENIX CHAT MANAGER: Required elements missing");
        return;
    }

    let userChats = [];
const favoritesListContainer = document.querySelector(
    "#favoritesPage .favorites-list-container"
);

const favoritesEmptyState = favoritesListContainer
    ? favoritesListContainer.querySelector(".favorite-empty-state")
    : null;

const favoritesSearchInput = document.querySelector(
    '#favoritesPage input[type="search"]'
);
    // Զրույցների ցուցակի առանձին կոնտեյներ։
    const chatItemsContainer = document.createElement("div");
    chatItemsContainer.className = "zenix-chat-items";
    chatItemsContainer.style.width = "100%";

    chatList.appendChild(chatItemsContainer);

    async function readApiResponse(response) {
        const responseText = await response.text();

        try {
            return responseText
                ? JSON.parse(responseText)
                : null;
        } catch {
            throw new Error("SERVER_INVALID_JSON");
        }
    }

    function saveSessionId(id) {
        if (
            typeof id !== "string" ||
            !SESSION_ID_PATTERN.test(id)
        ) {
            throw new Error("INVALID_SESSION_ID");
        }

        sessionId = id;

        try {
            localStorage.setItem("zenix_session", id);
        } catch (error) {
            console.warn("SESSION STORAGE ERROR:", error);
        }
    }

    function formatChatDate(value) {
        const timestamp = Date.parse(value);

        if (!Number.isFinite(timestamp)) {
            return "";
        }

        return new Date(timestamp).toLocaleString();
    }

    // ==========================================
    // RENDER USER CHATS
    // ==========================================

   // ==========================================
// ZENIX CHAT ITEM
// ==========================================


function createChatListItem(chat) {
    const item = document.createElement("div");

    item.className = "zenix-chat-item";
    item.dataset.chatId = chat.id;

    item.classList.toggle(
        "active",
        chat.id === sessionId
    );

    const openButton = document.createElement("button");

    openButton.type = "button";
    openButton.className = "zenix-chat-open";
    openButton.dataset.chatAction = "open";
    openButton.setAttribute(
        "aria-label",
        "Բացել զրույցը " + chat.title
    );

    const title = document.createElement("span");

    title.className = "zenix-chat-item-title";
    title.textContent = chat.title;

    const date = document.createElement("small");

    date.className = "zenix-chat-item-date";
    date.textContent = formatChatDate(chat.updatedAt);

    openButton.appendChild(title);
    openButton.appendChild(date);

    const actions = document.createElement("div");
    actions.className = "zenix-chat-actions";

    // FAVORITE BUTTON

    const favoriteButton = document.createElement("button");

    favoriteButton.type = "button";
    favoriteButton.className =
        "zenix-chat-action zenix-chat-favorite";
    favoriteButton.dataset.chatAction = "favorite";

    favoriteButton.textContent =
        chat.favorite === true ? "★" : "☆";

    favoriteButton.title =
        chat.favorite === true
            ? "Հեռացնել սիրվածներից"
            : "Ավելացնել սիրվածների մեջ";

    favoriteButton.setAttribute(
        "aria-label",
        favoriteButton.title
    );

    favoriteButton.classList.toggle(
        "is-favorite",
        chat.favorite === true
    );

    // RENAME BUTTON

    const renameButton = document.createElement("button");

    renameButton.type = "button";
    renameButton.className =
        "zenix-chat-action zenix-chat-rename";
    renameButton.dataset.chatAction = "rename";

    renameButton.textContent = "✎";
    renameButton.title = "Փոխել զրույցի անունը";

    renameButton.setAttribute(
        "aria-label",
        "Փոխել զրույցի անունը"
    );

    // DELETE BUTTON

    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.className =
        "zenix-chat-action zenix-chat-delete";
    deleteButton.dataset.chatAction = "delete";

    deleteButton.textContent = "🗑️";
    deleteButton.title = "Ջնջել զրույցը";

    deleteButton.setAttribute(
        "aria-label",
        "Ջնջել զրույցը"
    );

    actions.appendChild(favoriteButton);
    actions.appendChild(renameButton);
    actions.appendChild(deleteButton);

    item.appendChild(openButton);
    item.appendChild(actions);

    return item;
}

// ==========================================
// RENDER USER CHATS
// ==========================================

function renderUserChats() {
    chatItemsContainer.replaceChildren();

    const searchText = chatSearchInput
        ? chatSearchInput.value.trim().toLocaleLowerCase()
        : "";

    const filteredChats = userChats.filter(chat =>
        chat.title.toLocaleLowerCase().includes(searchText)
    );

    if (userChats.length === 0) {
        chatEmptyState.hidden = false;
        chatItemsContainer.hidden = true;
        return;
    }

    chatEmptyState.hidden = true;
    chatItemsContainer.hidden = false;

    if (filteredChats.length === 0) {
        const emptySearch = document.createElement("p");

        emptySearch.className = "zenix-chat-no-results";
        emptySearch.textContent = "Համապատասխան զրույց չի գտնվել։";

        chatItemsContainer.appendChild(emptySearch);
        return;
    }

    const fragment = document.createDocumentFragment();

    filteredChats.forEach(chat => {
        fragment.appendChild(createChatListItem(chat));
    });

    chatItemsContainer.appendChild(fragment);
}


// ==========================================
// RENDER FAVORITE CHATS
// ==========================================

function renderFavorites() {
    if (!favoritesListContainer) return;

    favoritesListContainer.replaceChildren();

    const favorites = userChats.filter(
        chat => chat.favorite === true
    );

    if (favorites.length === 0) {
        favoritesListContainer.classList.remove(
            "zenix-favorites-has-items"
        );

        if (favoritesEmptyState) {
            favoritesListContainer.appendChild(
                favoritesEmptyState
            );
        }

        return;
    }

    favoritesListContainer.classList.add(
        "zenix-favorites-has-items"
    );

    const searchText = favoritesSearchInput
        ? favoritesSearchInput.value.trim().toLocaleLowerCase()
        : "";

    const filteredFavorites = favorites.filter(chat =>
        chat.title.toLocaleLowerCase().includes(searchText)
    );

    if (filteredFavorites.length === 0) {
        const emptySearch = document.createElement("p");

        emptySearch.className = "zenix-chat-no-results";
        emptySearch.textContent = "Սիրվածներում համապատասխան զրույց չի գտնվել։";

        favoritesListContainer.appendChild(emptySearch);
        return;
    }

    const favoriteItems = document.createElement("div");

    favoriteItems.className = "zenix-favorite-items";

    const fragment = document.createDocumentFragment();

    filteredFavorites.forEach(chat => {
        fragment.appendChild(createChatListItem(chat));
    });

    favoriteItems.appendChild(fragment);
    favoritesListContainer.appendChild(favoriteItems);
}


// ==========================================
// UPDATE CHAT FAVORITE
// ==========================================

async function updateChatFavorite(chatId, favorite, button) {
    if (button) button.disabled = true;

    try {
        const token = getAuthToken();

        const response = await fetch(
            API_URL + "/api/chats/" +
            encodeURIComponent(chatId) +
            "/favorite",
            {
                method: "PATCH",
                headers: {
                    "Authorization": "Bearer " + token,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ favorite })
            }
        );

        if (response.status === 401) {
            logoutUser();
            return;
        }

        const data = await readApiResponse(response);

        if (!response.ok || !data?.success) {
            throw new Error(
                data?.error || "FAVORITE_UPDATE_FAILED"
            );
        }

        await loadUserChats();

    } catch (error) {
        console.error(
            "ZENIX UPDATE FAVORITE ERROR:",
            error
        );

        window.alert("Չհաջողվեց փոխել սիրվածների կարգավիճակը։");

    } finally {
        if (button) button.disabled = false;
    }
}
// ==========================================
// ZENIX — RENAME USER CHAT
// ==========================================

async function renameUserChat(chatId, button) {
    if (busy) return;

    const chat = userChats.find(
        item => item.id === chatId
    );

    if (!chat) {
        window.alert("Զրույցը չի գտնվել։");
        return;
    }

    const enteredTitle = window.prompt(
        "Մուտքագրիր զրույցի նոր անունը։",
        chat.title
    );

    if (enteredTitle === null) return;

    const title = enteredTitle
        .trim()
        .replace(/\s+/g, " ");

    if (!title) {
        window.alert("Զրույցի անունը չի կարող դատարկ լինել։");
        return;
    }

    if (title.length > 100) {
        window.alert("Զրույցի անունը կարող է պարունակել առավելագույնը 100 նիշ։");
        return;
    }

    if (title === chat.title) return;

    if (button) button.disabled = true;

    try {
        const token = getAuthToken();

        const response = await fetch(
            API_URL + "/api/chats/" +
            encodeURIComponent(chatId) +
            "/title",
            {
                method: "PATCH",
                headers: {
                    "Authorization": "Bearer " + token,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    title
                })
            }
        );

        if (response.status === 401) {
            logoutUser();
            return;
        }

        const data = await readApiResponse(response);

        if (!response.ok || !data?.success) {
            throw new Error(
                data?.error || "CHAT_TITLE_UPDATE_FAILED"
            );
        }

        await loadUserChats();

    } catch (error) {
        console.error(
            "ZENIX RENAME CHAT ERROR:",
            error
        );

        window.alert("Չհաջողվեց փոխել զրույցի անունը։");

    } finally {
        if (button) button.disabled = false;
    }
}

// ==========================================
// DELETE USER CHAT
// ==========================================

async function deleteUserChat(chatId, button) {
    if (busy) return;

    const confirmed = window.confirm(
        "Վստա՞հ ես, որ ցանկանում ես ջնջել այս զրույցը։"
    );

    if (!confirmed) return;

    if (button) button.disabled = true;

    try {
        const token = getAuthToken();

        const wasActiveChat = sessionId === chatId;

        const response = await fetch(
            API_URL + "/api/chats/" + encodeURIComponent(chatId),
            {
                method: "DELETE",
                headers: {
                    "Authorization": "Bearer " + token
                }
            }
        );

        if (response.status === 401) {
            logoutUser();
            return;
        }

        const data = await readApiResponse(response);

        if (!response.ok || !data?.success) {
            throw new Error(
                data?.error || "CHAT_DELETE_FAILED"
            );
        }

        // Եթե ջնջվել է բաց զրույցը,
        // ստեղծում ենք նոր ժամանակավոր Session ID։

        if (wasActiveChat) {
            saveSessionId(makeSessionId());

            history = [];

            if (messages) {
                messages.replaceChildren();
            }

            window.ZENIX_NAVIGATION?.openPage("home");
        }

        await loadUserChats();

    } catch (error) {
        console.error(
            "ZENIX DELETE CHAT ERROR:",
            error
        );

        window.alert("Չհաջողվեց ջնջել զրույցը։");

    } finally {
        if (button) button.disabled = false;
    }
}

    // ==========================================
    // LOAD USER CHATS
    // ==========================================

    async function loadUserChats() {
        let token;

        try {
            token = getAuthToken();
        } catch (error) {
            logoutUser();
            return;
        }

        const response = await fetch(
            API_URL + "/api/chats",
            {
                method: "GET",
                headers: {
                    "Authorization": "Bearer " + token
                }
            }
        );

        if (response.status === 401) {
            logoutUser();
            return;
        }

        const data = await readApiResponse(response);

        if (
            !response.ok ||
            !data?.success ||
            !Array.isArray(data.chats)
        ) {
            throw new Error(
                data?.error || "CHATS_LOAD_FAILED"
            );
        }

        userChats = data.chats.filter(chat =>
            chat &&
            typeof chat === "object" &&
            typeof chat.id === "string" &&
            SESSION_ID_PATTERN.test(chat.id) &&
            typeof chat.title === "string"
        );
        renderUserChats();
        renderFavorites();
    }

    // ==========================================
    // OPEN EXISTING CHAT
    // ==========================================

    async function openUserChat(chatId) {
        if (busy) return;

        try {
            if (
                typeof chatId !== "string" ||
                !SESSION_ID_PATTERN.test(chatId)
            ) {
                throw new Error("INVALID_CHAT_ID");
            }

            const token = getAuthToken();

            const response = await fetch(
                API_URL + "/api/chats/" + encodeURIComponent(chatId),
                {
                    method: "GET",
                    headers: {
                        "Authorization": "Bearer " + token
                    }
                }
            );
if (response.status === 404) {
    return;
}
            if (response.status === 401) {
                logoutUser();
                return;
            }

            const data = await readApiResponse(response);

            if (
                !response.ok ||
                !data?.success ||
                !Array.isArray(data.history)
            ) {
                throw new Error(
                    data?.error || "CHAT_LOAD_FAILED"
                );
            }

            saveSessionId(chatId);

            // Ամբողջ պատմությունը պահում ենք ցուցադրման համար,
            // իսկ հարցումների համատեքստում օգտագործում ենք վերջին 20 գրառումը։
            const validHistory = data.history.filter(item =>
                item &&
                typeof item === "object" &&
                !Array.isArray(item) &&
                ["user", "assistant"].includes(item.role) &&
                typeof item.text === "string" &&
                item.text.trim()
            );

            history = validHistory.slice(-20);

            if (messages) {
                const fragment = document.createDocumentFragment();

                validHistory.forEach(item => {
                    fragment.appendChild(
                        createMessageElement(
                            item.text,
                            item.role === "user" ? "user" : "bot"
                        )
                    );
                });

                messages.replaceChildren(fragment);
                messages.scrollTop = messages.scrollHeight;
            }

            renderUserChats();

            window.ZENIX_NAVIGATION?.openPage("home");

        } catch (error) {
            console.error("ZENIX OPEN CHAT ERROR:", error);
        }
    }

    // ==========================================
    // CREATE NEW CHAT
    // ==========================================

    async function createNewChat() {
        if (busy) return;

        newChatBtn.disabled = true;

        try {
            const token = getAuthToken();

            const response = await fetch(
                API_URL + "/api/chats",
                {
                    method: "POST",
                    headers: {
                        "Authorization": "Bearer " + token
                    }
                }
            );

            if (response.status === 401) {
                logoutUser();
                return;
            }

            const data = await readApiResponse(response);

            if (
                !response.ok ||
                !data?.success ||
                !data.chat?.id ||
                !SESSION_ID_PATTERN.test(data.chat.id)
            ) {
                throw new Error(
                    data?.error || "CHAT_CREATE_FAILED"
                );
            }

            saveSessionId(data.chat.id);

            history = [];

            if (messages) {
                messages.replaceChildren();
            }

            // Թարմացնում ենք ցանկը։
            // Նոր դատարկ զրույցը կարող է դեռ պահպանված չլինել։
            try {
                await loadUserChats();
            } catch (error) {
                console.warn(
                    "ZENIX CHAT LIST REFRESH ERROR:",
                    error.message
                );
            }

            window.ZENIX_NAVIGATION?.openPage("home");

        } catch (error) {
            console.error("ZENIX NEW CHAT ERROR:", error);

        } finally {
            newChatBtn.disabled = false;
        }
    }

    // ==========================================
    // EVENT CONNECTIONS
    // ==========================================

    // Մեկ listener-ը սպասարկում է ցուցակի բոլոր զրույցների գործողությունները։
    function handleChatItemAction(event) {
        const actionButton = event.target?.closest?.("button[data-chat-action]");
        if (!actionButton) return;

        const item = actionButton.closest(".zenix-chat-item");
        if (!item) return;

        const chatId = item.dataset.chatId;
        if (!chatId || !SESSION_ID_PATTERN.test(chatId)) return;

        switch (actionButton.dataset.chatAction) {
            case "open":
                openUserChat(chatId);
                break;

            case "favorite": {
                const chat = userChats.find(entry => entry.id === chatId);
                if (chat) {
                    updateChatFavorite(
                        chatId,
                        chat.favorite !== true,
                        actionButton
                    );
                }
                break;
            }

            case "rename":
                renameUserChat(chatId, actionButton);
                break;

            case "delete":
                deleteUserChat(chatId, actionButton);
                break;
        }
    }

    chatItemsContainer.addEventListener("click", handleChatItemAction);
    favoritesListContainer?.addEventListener("click", handleChatItemAction);

    newChatBtn.addEventListener("click", createNewChat);
if (favoritesSearchInput) {
    favoritesSearchInput.addEventListener(
        "input",
        renderFavorites
    );
}

document.querySelectorAll(
    '.sidebar nav button[data-page="favorites"]'
).forEach(button => {
    button.addEventListener("click", () => {
        loadUserChats().catch(error => {
            console.error(
                "ZENIX FAVORITES LOAD ERROR:",
                error
            );
        });
    });
});
    if (chatSearchInput) {
        chatSearchInput.addEventListener(
            "input",
            renderUserChats
        );
    }

    document.querySelectorAll(
        '.sidebar nav button[data-page="chats"]'
    ).forEach(button => {
        button.addEventListener("click", () => {
            loadUserChats().catch(error => {
                console.error(
                    "ZENIX CHAT LIST ERROR:",
                    error
                );
            });
        });
    });
// Վերականգնում ենք պահպանված զրույցները։
(async () => {
    try {
        await loadUserChats();

        // Բացում ենք միայն այն զրույցը,
        // որն արդեն պահպանված է սերվերում։
        const activeChatExists = userChats.some(
            chat => chat.id === sessionId
        );

        if (activeChatExists) {
            await openUserChat(sessionId);
        }

    } catch (error) {
        console.error(
            "ZENIX CHAT RESTORE ERROR:",
            error
        );
    }
})();
    console.log("ZENIX CHAT MANAGEMENT CONNECTED");

})();
// ==========================================
// ZENIX APPEARANCE SETTINGS
// DARK MODE + NEON EFFECTS
// ==========================================

(function initZenixAppearanceSettings() {
    "use strict";

    const darkModeToggle =
        document.getElementById("darkModeToggle");

    const neonEffectsToggle =
        document.getElementById("neonEffectsToggle");

    const darkModeStatus =
        document.getElementById("darkModeStatus");

    const neonEffectsStatus =
        document.getElementById("neonEffectsStatus");

    if (
        !darkModeToggle ||
        !neonEffectsToggle ||
        !darkModeStatus ||
        !neonEffectsStatus
    ) {
        console.error(
            "ZENIX APPEARANCE SETTINGS: Elements missing"
        );
        return;
    }

    const STORAGE_KEYS = {
        darkMode: "zenix_dark_mode",
        neonEffects: "zenix_neon_effects"
    };

    function readSetting(key, defaultValue) {
        try {
            const value = localStorage.getItem(key);

            if (value === "true") return true;
            if (value === "false") return false;

            return defaultValue;

        } catch (error) {
            console.warn(
                "ZENIX SETTINGS READ ERROR:",
                error
            );

            return defaultValue;
        }
    }

    function saveSetting(key, value) {
        try {
            localStorage.setItem(
                key,
                value ? "true" : "false"
            );

        } catch (error) {
            console.warn(
                "ZENIX SETTINGS SAVE ERROR:",
                error
            );
        }
    }

    const settings = {
        darkMode: readSetting(
            STORAGE_KEYS.darkMode,
            true
        ),

        neonEffects: readSetting(
            STORAGE_KEYS.neonEffects,
            true
        )
    };

    const translations = {
        hy: {
            active: "Ակտիվ",
            inactive: "Անջատված",
            darkMode: "Մուգ թեմա",
            neon: "Նեոնային էֆեկտներ"
        },

        en: {
            active: "Active",
            inactive: "Off",
            darkMode: "Dark mode",
            neon: "Neon effects"
        },

        ru: {
            active: "Активно",
            inactive: "Выключено",
            darkMode: "Тёмная тема",
            neon: "Неоновые эффекты"
        }
    };

    function getLabels() {
        const language =
            window.ZENIX_LANGUAGE?.getCurrentLanguage?.() ||
            document.documentElement.lang ||
            "hy";

        return translations[language] || translations.hy;
    }

    function updateToggle(
        button,
        status,
        enabled,
        label,
        labels
    ) {
        button.setAttribute(
            "aria-checked",
            String(enabled)
        );

        button.setAttribute(
            "aria-label",
            label
        );

        button.title =
            label + ": " +
            (enabled ? labels.active : labels.inactive);

        button.classList.toggle(
            "is-on",
            enabled
        );

        status.textContent = enabled
            ? labels.active
            : labels.inactive;

        status.classList.toggle(
            "is-inactive",
            !enabled
        );
    }

    function applyAppearanceSettings() {
        const root = document.documentElement;

        // DARK MODE

        root.dataset.theme =
            settings.darkMode ? "dark" : "light";

        // NEON EFFECTS

        root.classList.toggle(
            "zenix-no-neon",
            !settings.neonEffects
        );

        const labels = getLabels();

        updateToggle(
            darkModeToggle,
            darkModeStatus,
            settings.darkMode,
            labels.darkMode,
            labels
        );

        updateToggle(
            neonEffectsToggle,
            neonEffectsStatus,
            settings.neonEffects,
            labels.neon,
            labels
        );
    }

    // DARK MODE EVENT

    darkModeToggle.addEventListener("click", () => {
        settings.darkMode = !settings.darkMode;

        saveSetting(
            STORAGE_KEYS.darkMode,
            settings.darkMode
        );

        applyAppearanceSettings();
    });

    // NEON EFFECTS EVENT

    neonEffectsToggle.addEventListener("click", () => {
        settings.neonEffects = !settings.neonEffects;

        saveSetting(
            STORAGE_KEYS.neonEffects,
            settings.neonEffects
        );

        applyAppearanceSettings();
    });

    // LANGUAGE CHANGE

    const languageSelect =
        document.getElementById("languageSelect");

    if (languageSelect) {
        languageSelect.addEventListener(
            "change",
            applyAppearanceSettings
        );
    }

    // INITIAL SETTINGS

    applyAppearanceSettings();

    console.log(
        "ZENIX APPEARANCE SETTINGS CONNECTED"
    );

})();


// ==========================================
// ZENIX VOICE SETTINGS
// INPUT + OUTPUT
// ==========================================

(function initZenixVoiceSettings() {
    "use strict";

    const inputToggle =
        document.getElementById("voiceInputToggle");

    const outputToggle =
        document.getElementById("voiceOutputToggle");

    const inputStatus =
        document.getElementById("voiceInputStatus");

    const outputStatus =
        document.getElementById("voiceOutputStatus");

    const title =
        document.getElementById("voiceSettingsTitle");

    const description =
        document.getElementById("voiceSettingsDescription");

    const inputTitle =
        document.getElementById("voiceInputTitle");

    const inputDescription =
        document.getElementById("voiceInputDescription");

    const outputTitle =
        document.getElementById("voiceOutputTitle");

    const outputDescription =
        document.getElementById("voiceOutputDescription");

    if (
        !inputToggle ||
        !outputToggle ||
        !inputStatus ||
        !outputStatus ||
        !title ||
        !description ||
        !inputTitle ||
        !inputDescription ||
        !outputTitle ||
        !outputDescription
    ) {
        console.error("ZENIX VOICE SETTINGS: Required elements missing");
        return;
    }

    const STORAGE_KEYS = {
        input: "zenix_voice_input",
        output: "zenix_voice_output"
    };

    function readSetting(key) {
        try {
            const value = localStorage.getItem(key);

            if (value === "true") return true;
            if (value === "false") return false;

            return true;
        } catch (error) {
            console.warn("ZENIX VOICE SETTINGS READ ERROR:", error);
            return true;
        }
    }

    function saveSetting(key, value) {
        try {
            localStorage.setItem(
                key,
                value ? "true" : "false"
            );
        } catch (error) {
            console.warn("ZENIX VOICE SETTINGS SAVE ERROR:", error);
        }
    }

    ZENIX_VOICE_INPUT_ENABLED =
        readSetting(STORAGE_KEYS.input);

    ZENIX_VOICE_OUTPUT_ENABLED =
        readSetting(STORAGE_KEYS.output);

    const translations = {
        hy: {
            title: "Ձայնային կարգավորումներ",
            description: "Կառավարիր ZENIX-ի մուտքային և ելքային ձայնը",
            inputTitle: "Մուտքային ձայն",
            inputDescription: "Կառավարիր խոսափողի օգտագործումը",
            outputTitle: "Ելքային ձայն",
            outputDescription: "Կառավարիր ZENIX-ի պատասխանների հնչեցումը",
            active: "Ակտիվ",
            inactive: "Անջատված"
        },

        en: {
            title: "Voice settings",
            description: "Manage ZENIX input and output audio",
            inputTitle: "Voice input",
            inputDescription: "Control microphone access",
            outputTitle: "Voice output",
            outputDescription: "Control spoken ZENIX replies",
            active: "Active",
            inactive: "Off"
        },

        ru: {
            title: "Голосовые настройки",
            description: "Управляй входящим и исходящим звуком ZENIX",
            inputTitle: "Входящий звук",
            inputDescription: "Управление использованием микрофона",
            outputTitle: "Исходящий звук",
            outputDescription: "Управление озвучиванием ответов ZENIX",
            active: "Включено",
            inactive: "Выключено"
        }
    };

    function getLabels() {
        const language = String(
            window.ZENIX_LANGUAGE?.getCurrentLanguage?.() ||
            document.documentElement.lang ||
            "hy"
        ).slice(0, 2).toLowerCase();

        return translations[language] || translations.hy;
    }

    function updateToggle(button, status, enabled, label, labels) {
        button.setAttribute("aria-checked", String(enabled));
        button.setAttribute("aria-label", label);

        button.title =
            label + ": " +
            (enabled ? labels.active : labels.inactive);

        button.classList.toggle("is-on", enabled);

        status.textContent =
            enabled ? labels.active : labels.inactive;

        status.classList.toggle("is-inactive", !enabled);
    }

    function applyVoiceSettings() {
        const labels = getLabels();

        title.textContent = labels.title;
        description.textContent = labels.description;

        inputTitle.textContent = labels.inputTitle;
        inputDescription.textContent = labels.inputDescription;

        outputTitle.textContent = labels.outputTitle;
        outputDescription.textContent = labels.outputDescription;

        updateToggle(
            inputToggle,
            inputStatus,
            ZENIX_VOICE_INPUT_ENABLED,
            labels.inputTitle,
            labels
        );

        updateToggle(
            outputToggle,
            outputStatus,
            ZENIX_VOICE_OUTPUT_ENABLED,
            labels.outputTitle,
            labels
        );

        if (
            !ZENIX_VOICE_INPUT_ENABLED &&
            (starting || listening || mediaRecorder)
        ) {
            stopListening(true);
        }

        updateVoiceButton(Boolean(listening));

        if (!ZENIX_VOICE_OUTPUT_ENABLED) {
            stopVoiceOutput();
        }
    }

    inputToggle.addEventListener("click", () => {
        ZENIX_VOICE_INPUT_ENABLED =
            !ZENIX_VOICE_INPUT_ENABLED;

        saveSetting(
            STORAGE_KEYS.input,
            ZENIX_VOICE_INPUT_ENABLED
        );

        applyVoiceSettings();
    });

    outputToggle.addEventListener("click", () => {
        ZENIX_VOICE_OUTPUT_ENABLED =
            !ZENIX_VOICE_OUTPUT_ENABLED;

        saveSetting(
            STORAGE_KEYS.output,
            ZENIX_VOICE_OUTPUT_ENABLED
        );

        applyVoiceSettings();
    });

    const languageSelect =
        document.getElementById("languageSelect");

    if (languageSelect) {
        languageSelect.addEventListener(
            "change",
            applyVoiceSettings
        );
    }

    applyVoiceSettings();

    console.log("ZENIX VOICE SETTINGS CONNECTED");
})();
