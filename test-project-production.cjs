const fs = require("fs");
const source = fs.readFileSync("server.js", "utf8");

function extract(a, b) {
    const start = source.indexOf(a);
    const end = source.indexOf(b, start);

    if (start < 0 || end < 0) throw Error("Function not found");

    return source.slice(start, end);
}

const realCode =
    extract("function armenianTransliterate(value) {",
            "function normalizePreferenceItem(item) {") +
    extract("function normalizeText(value) {",
            "function normalizePreferenceCategory(value) {");

const real = new Function(
    realCode + "\nreturn {normalizeText};"
)();

const start = source.indexOf("function normalizeTaskKey(value) {");
const addStart = source.indexOf("function addMemoryItem(", start);
const end = source.indexOf("/* =====================================================", addStart);

const helpers = new Function(
    "normalizeText",
    "isSensitiveMemory",
    "normalizePreferenceItem",
    source.slice(start, end) +
    "\nreturn {normalizeProjectKey, addMemoryItem};"
)(real.normalizeText, () => false, value => value);

const projects = [
    "ZENIX \u057c\u0578\u0562\u0578\u057f\u056b \u057d\u057f\u0565\u0572\u056e\u0578\u0582\u0574",
    "\u054d\u057f\u0565\u0572\u056e\u0565\u056c ZENIX \u057c\u0578\u0562\u0578\u057f\u0568",
    "ZENIX \u057c\u0578\u0562\u0578\u057f\u056b \u057d\u057f\u0565\u0572\u056e\u0578\u0582\u0574 \u0587 \u056e\u0580\u0561\u0563\u0580\u0561\u057e\u0578\u0582\u0574",
    "ZENIX \u056f\u0561\u0575\u0584\u056b \u057d\u057f\u0565\u0572\u056e\u0578\u0582\u0574"
];

const memory = {projects: []};

const results = projects.map(value =>
    helpers.addMemoryItem(memory, "projects", value)
);

console.log("FIRST:", results[0]);
console.log("SAME PROJECT:", results[1]);
console.log("ADDITIONAL ACTION:", results[2]);
console.log("DIFFERENT PROJECT:", results[3]);
console.log("FINAL COUNT:", memory.projects.length);

const passed =
    results[0] === true &&
    results[1] === "exists" &&
    results[2] === true &&
    results[3] === true &&
    memory.projects.length === 3;

console.log(
    "\nPRODUCTION PROJECT TEST:",
    passed ? "ALL PASSED" : "FAILED"
);
