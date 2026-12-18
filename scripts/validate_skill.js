#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
  "id": "098",
  "slug": "mob-chrome-browser-extension-mv3",
  "title": "Building Secure Chrome and Edge Extensions on Manifest V3",
  "description": "Builds compliant Chrome and Edge browser extensions on Manifest V3 using ephemeral service workers, declarativeNetRequest, and least-privilege permissions.",
  "category": "Mobile, Desktop & Extensions",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Extension Capabilities",
      "detail": "Popup, side panel, options page, content scripts, or network rules."
    },
    {
      "field": "Permissions & Hosts",
      "detail": "Required chrome.* APIs and specific target URL patterns."
    },
    {
      "field": "Build Tooling",
      "detail": "Vite/CRXJS, Plasmo, WXT, or plain TypeScript + esbuild."
    },
    {
      "field": "Store Target",
      "detail": "Chrome Web Store and Microsoft Edge Add-ons."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Author Least-Privilege manifest.json",
      "actions": [
        "Set manifest_version: 3 and declare only strictly necessary permissions and host_permissions.",
        "Prefer activeTab + scripting.executeScript over broad <all_urls> content script injection."
      ]
    },
    {
      "stepTitle": "Implement Ephemeral Service Worker",
      "actions": [
        "Register all chrome.runtime, chrome.alarms, and contextMenus listeners synchronously at top-level evaluation.",
        "Store session and persistent state in chrome.storage.session / chrome.storage.local instead of in-memory globals."
      ]
    },
    {
      "stepTitle": "Isolate Content Scripts and Typed Messaging",
      "actions": [
        "Keep content scripts minimal and communicate with the service worker via typed runtime.sendMessage contracts.",
        "Use Shadow DOM for injected page UI to prevent host page CSS collisions."
      ]
    },
    {
      "stepTitle": "Replace Legacy WebRequest with declarativeNetRequest",
      "actions": [
        "Define static or dynamic declarativeNetRequest rules for header modification or request blocking.",
        "Use chrome.alarms instead of setInterval/setTimeout for periodic background tasks."
      ]
    },
    {
      "stepTitle": "Verify Service Worker Wake/Sleep and Store Policy",
      "actions": [
        "Terminate the service worker manually in chrome://extensions and verify state survives wake-up.",
        "Confirm zero remote script URLs, eval(), or unbundled CDN imports before packaging the ZIP."
      ]
    }
  ],
  "rules": [
    "MV3 service workers terminate after ~30 seconds of inactivity; never rely on setInterval or in-memory caches.",
    "Event listeners (onInstalled, onMessage, onAlarm) must be registered synchronously in the first turn of the service worker.",
    "All executable JS and WebAssembly must be packaged inside the extension bundle (no remote code execution)."
  ],
  "pitfalls": [
    "Registering chrome.runtime.onMessage inside an async callback, causing missed wake-up events.",
    "Requesting <all_urls> when activeTab suffices, triggering lengthy Chrome Web Store manual review or rejection.",
    "Injecting unisolated HTML/CSS into host pages and breaking host site styles or leaking extension DOM."
  ],
  "checklist": [
    "Validated Manifest V3 manifest.json with minimal permissions and strict CSP.",
    "Stateless service worker using chrome.storage and chrome.alarms.",
    "Shadow-DOM-isolated content scripts with typed message passing.",
    "Packaged ZIP tested across service-worker termination cycles."
  ]
};

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function renderFullPlaybook(payload) {
  const val = validateInput(payload || {});
  const out = [
    `# Playbook: [${SKILL_SPEC.id}] ${SKILL_SPEC.title}`,
    `Ready: ${val.ready} (${val.readinessPercent}%)`,
    "",
    "## Steps",
  ];
  SKILL_SPEC.workflowSteps.forEach((s, i) => {
    out.push(`${i + 1}. ${s.stepTitle}`);
    s.actions.forEach((a) => out.push(`   - ${a}`));
  });
  out.push("", "## Rules");
  SKILL_SPEC.rules.forEach((r) => out.push(`- ${r}`));
  return out.join("\n");
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
