const fs = require("fs");
const source = fs.readFileSync("server.js", "utf8");

const realCode =
    source.slice(
        source.indexOf("function armenianTransliterate(value) {"),
        source.indexOf("function normalizePreferenceItem(item) {")
    ) +
    source.slice(
        source.indexOf("function normalizeText(value) {"),
        source.indexOf("function normalizePreferenceCategory(value) {")
    );

const real = new Function(
    realCode + "\nreturn {normalizeText};"
)();

const projectStart = source.indexOf("function normalizeProjectKey(value) {");
const projectEnd = source.indexOf("function addMemoryItem(", projectStart);

const normalizeProjectKey = new Function(
    "normalizeText",
    source.slice(projectStart, projectEnd) +
    "\nreturn normalizeProjectKey;"
)(real.normalizeText);

const memoryStart = source.indexOf("function emptyMemory() {");
const memoryEnd = source.indexOf("function normalizeText(value) {", memoryStart);

const normalizeMemory = new Function(
    "normalizeText",
    "isSensitiveMemory",
    "normalizePreferenceItem",
    "normalizeGame",
    "normalizeTaskKey",
    "normalizeProjectKey",
    source.slice(memoryStart, memoryEnd) +
    "\nreturn normalizeMemory;"
)(
    real.normalizeText,
    () => false,
    value => value,
    value => value,
    value => value,
    normalizeProjectKey
);

const projects = [
    "ZENIX \u057c\u0578\u0562\u0578\u057f\u056b \u057d\u057f\u0565\u0572\u056e\u0578\u0582\u0574",
    "\u054d\u057f\u0565\u0572\u056e\u0565\u056c ZENIX \u057c\u0578\u0562\u0578\u057f\u0568",
    "ZENIX \u057c\u0578\u0562\u0578\u057f\u056b \u057d\u057f\u0565\u0572\u056e\u0578\u0582\u0574 \u0587 \u056e\u0580\u0561\u0563\u0580\u0561\u057e\u0578\u0582\u0574",
    "ZENIX \u056f\u0561\u0575\u0584\u056b \u057d\u057f\u0565\u0572\u056e\u0578\u0582\u0574"
];

const keys = projects.map(normalizeProjectKey);

console.log("INPUT PROJECTS:", projects);
console.log("SAME PROJECT KEY:", keys[0] === keys[1]);
console.log("ADDITIONAL ACTION DIFFERENT:", keys[0] !== keys[2]);
console.log("OTHER PROJECT DIFFERENT:", keys[0] !== keys[3]);

const result = normalizeMemory({projects});

console.log("ORIGINAL COUNT:", projects.length);
console.log("NORMALIZED COUNT:", result.projects.length);
console.log("NORMALIZED PROJECTS:", result.projects);
