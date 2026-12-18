import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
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

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
