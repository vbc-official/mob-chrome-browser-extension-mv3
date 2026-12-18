#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="098"
SKILL_SLUG="mob-chrome-browser-extension-mv3"
REPO_URL="https://github.com/vbc-official/mob-chrome-browser-extension-mv3.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Extension Capabilities" "Popup, side panel, options page, content scripts, or network rules."
  printf '  - %s: %s\n' "Permissions & Hosts" "Required chrome.* APIs and specific target URL patterns."
  printf '  - %s: %s\n' "Build Tooling" "Vite/CRXJS, Plasmo, WXT, or plain TypeScript + esbuild."
  printf '  - %s: %s\n' "Store Target" "Chrome Web Store and Microsoft Edge Add-ons."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Validated Manifest V3 manifest.json with minimal permissions and strict CSP."
  printf '%s\n' "2. [ ] Stateless service worker using chrome.storage and chrome.alarms."
  printf '%s\n' "3. [ ] Shadow-DOM-isolated content scripts with typed message passing."
  printf '%s\n' "4. [ ] Packaged ZIP tested across service-worker termination cycles."
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
