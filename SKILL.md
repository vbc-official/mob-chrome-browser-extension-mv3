---
name: mob-chrome-browser-extension-mv3
description: >-
  Use when: Creating a new Chrome/Edge extension on Manifest V3. Builds compliant Chrome and Edge browser extensions on Manifest V3 using ephemeral service workers, declarativeNetRequest, and least-privilege permissions. Produces: Validated Manifest V3 manifest.json with minimal permissions and strict CSP. | Kích hoạt khi cần: Xây dựng Tiện ích Chrome và Edge Bảo mật trên Manifest V3 - Phát triển tiện ích trình duyệt Chrome và Edge tuân thủ Manifest V3 bằng service workers ngắn hạn, declarativeNetRequest và quyền hạn tối thiểu..
---

# Building Secure Chrome and Edge Extensions on Manifest V3 (Xây dựng Tiện ích Chrome và Edge Bảo mật trên Manifest V3)

> **Language Rule / Quy tắc ngôn ngữ:** Respond in the user's language (English or Vietnamese) or bilingually when requested.
> **Category / Danh mục:** Mobile, Desktop & Extensions | **Repository:** `vbc-official/mob-chrome-browser-extension-mv3`
> **VI Summary:** Phát triển tiện ích trình duyệt Chrome và Edge tuân thủ Manifest V3 bằng service workers ngắn hạn, declarativeNetRequest và quyền hạn tối thiểu.

## 1. When to Use / Khi nào kích hoạt
- Creating a new Chrome/Edge extension on Manifest V3.
- Migrating a legacy Manifest V2 background page extension to MV3 service workers.
- Preparing an extension for Chrome Web Store review without broad-permission rejections.

## 2. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn
- Design background logic for ephemeral MV3 service workers: persist all state in chrome.storage, never in global JS variables.
- Request the minimum required permissions and host_permissions; use activeTab and optional_permissions whenever possible.
- Never execute remotely hosted code or inline scripts; bundle all logic locally under MV3 CSP.

## 3. Required Inputs / Dữ liệu đầu vào
| Input Field | Requirement & Format |
| :--- | :--- |
| **Extension Capabilities** | Popup, side panel, options page, content scripts, or network rules. |
| **Permissions & Hosts** | Required chrome.* APIs and specific target URL patterns. |
| **Build Tooling** | Vite/CRXJS, Plasmo, WXT, or plain TypeScript + esbuild. |
| **Store Target** | Chrome Web Store and Microsoft Edge Add-ons. |

## 4. Step-by-Step Workflow / Quy trình thực hiện
### Step 1: Author Least-Privilege manifest.json
  - Set manifest_version: 3 and declare only strictly necessary permissions and host_permissions.
  - Prefer activeTab + scripting.executeScript over broad <all_urls> content script injection.

### Step 2: Implement Ephemeral Service Worker
  - Register all chrome.runtime, chrome.alarms, and contextMenus listeners synchronously at top-level evaluation.
  - Store session and persistent state in chrome.storage.session / chrome.storage.local instead of in-memory globals.

### Step 3: Isolate Content Scripts and Typed Messaging
  - Keep content scripts minimal and communicate with the service worker via typed runtime.sendMessage contracts.
  - Use Shadow DOM for injected page UI to prevent host page CSS collisions.

### Step 4: Replace Legacy WebRequest with declarativeNetRequest
  - Define static or dynamic declarativeNetRequest rules for header modification or request blocking.
  - Use chrome.alarms instead of setInterval/setTimeout for periodic background tasks.

### Step 5: Verify Service Worker Wake/Sleep and Store Policy
  - Terminate the service worker manually in chrome://extensions and verify state survives wake-up.
  - Confirm zero remote script URLs, eval(), or unbundled CDN imports before packaging the ZIP.

## 5. Rules, Formulas & Guardrails / Quy tắc kiểm soát
- MV3 service workers terminate after ~30 seconds of inactivity; never rely on setInterval or in-memory caches.
- Event listeners (onInstalled, onMessage, onAlarm) must be registered synchronously in the first turn of the service worker.
- All executable JS and WebAssembly must be packaged inside the extension bundle (no remote code execution).

## 6. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu
### Common Pitfalls to Avoid
- [!] Registering chrome.runtime.onMessage inside an async callback, causing missed wake-up events.
- [!] Requesting <all_urls> when activeTab suffices, triggering lengthy Chrome Web Store manual review or rejection.
- [!] Injecting unisolated HTML/CSS into host pages and breaking host site styles or leaking extension DOM.

### Verification Checklist
- [ ] Validated Manifest V3 manifest.json with minimal permissions and strict CSP.
- [ ] Stateless service worker using chrome.storage and chrome.alarms.
- [ ] Shadow-DOM-isolated content scripts with typed message passing.
- [ ] Packaged ZIP tested across service-worker termination cycles.
