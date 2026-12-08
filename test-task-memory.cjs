const fs = require("fs");
const source = fs.readFileSync("server.js", "utf8");

const start = source.indexOf("function normalizeTaskKey(");
const end = source.indexOf("/* =====================================================", start);

if (start === -1 || end === -1) {
    throw new Error("Task functions not found");
}

const code = source.slice(start, end);

const test = new Function(
    "normalizeText",
    "isSensitiveMemory",
    "normalizePreferenceItem",
    `${code}; return { normalizeTaskKey, addMemoryItem };`
);

const { normalizeTaskKey, addMemoryItem } = test(
    value => String(value || "")
        .toLowerCase()
        .normalize("NFC")
        .replace(/\s+/gu, " ")
        .trim(),
    () => false,
    value => value
);

const memory = { tasks: [] };

console.log("TEST 1:", normalizeTaskKey("վաղը գնել հաց"));
console.log("TEST 2:", normalizeTaskKey("պետք է գնել հաց"));
console.log("TEST 3:", normalizeTaskKey("հիշեցրու գնել հաց"));

console.log("ADD 1:", addMemoryItem(memory, "tasks", "վաղը գնել հաց"));
console.log("ADD 2:", addMemoryItem(memory, "tasks", "պետք է գնել հաց"));
console.log("ADD 3:", addMemoryItem(memory, "tasks", "հիշեցրու գնել հաց"));

console.log("FINAL MEMORY:", memory.tasks);
// TEST 4 — Հին առաջադրանքի փոխարինում
const replacementMemory = {
    tasks: ["վաղը գնել հաց"]
};

console.log(
    "REPLACE:",
    addMemoryItem(
        replacementMemory,
        "tasks",
        "վաղը գնել կաթ",
        "վաղը գնել հաց"
    )
);

console.log(
    "REPLACEMENT MEMORY:",
    replacementMemory.tasks
);


// TEST 5 — Նոր առաջադրանքն արդեն գոյություն ունի
const duplicateMemory = {
    tasks: [
        "վաղը գնել հաց",
        "գնել կաթ"
    ]
};

console.log(
    "REPLACE DUPLICATE:",
    addMemoryItem(
        duplicateMemory,
        "tasks",
        "պետք է գնել կաթ",
        "վաղը գնել հաց"
    )
);

console.log(
    "DUPLICATE MEMORY:",
    duplicateMemory.tasks
);
// TEST 6 — Հայերեն արտահայտությունների լրացուցիչ ստուգում

const taskTests = [
    "վաղը գնել հաց",
    "պետք է գնել հաց",
    "հիշեցրու գնել հաց",
    "այսօր գնել հաց",
    "մյուս օրը գնել հաց",
    "անհրաժեշտ է գնել հաց",
    "հիշեցնել գնել հաց",
    "հիշիր գնել հաց"
];

for (const task of taskTests) {
    console.log(
        "TASK:",
        task,
        "=>",
        normalizeTaskKey(task)
    );
}
// TEST 7 — Բացատների և կետադրության ստուգում

const punctuationTests = [
    "վաղը գնել հաց",
    "պետք է գնել   հաց",
    "հիշեցրու՝ գնել հաց",
    "գնել հաց։",
    "գնել հաց!"
];

for (const task of punctuationTests) {
    console.log(
        "PUNCTUATION:",
        task,
        "=>",
        normalizeTaskKey(task)
    );
}