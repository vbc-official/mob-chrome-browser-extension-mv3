#!/usr/bin/env python3
"""Python runner and input validator for mob-chrome-browser-extension-mv3."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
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
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
