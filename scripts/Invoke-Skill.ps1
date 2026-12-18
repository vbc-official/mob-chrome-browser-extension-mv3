<#
.SYNOPSIS
PowerShell runner for standalone skill repository mob-chrome-browser-extension-mv3.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/mob-chrome-browser-extension-mv3'
)

$ErrorActionPreference = 'Stop'
$SkillId = '098'
$SkillSlug = 'mob-chrome-browser-extension-mv3'
$RepoUrl = 'https://github.com/vbc-official/mob-chrome-browser-extension-mv3.git'

$RequiredInputs = @(
    @{ Field = 'Extension Capabilities'; Detail = 'Popup, side panel, options page, content scripts, or network rules.' },
    @{ Field = 'Permissions & Hosts'; Detail = 'Required chrome.* APIs and specific target URL patterns.' },
    @{ Field = 'Build Tooling'; Detail = 'Vite/CRXJS, Plasmo, WXT, or plain TypeScript + esbuild.' },
    @{ Field = 'Store Target'; Detail = 'Chrome Web Store and Microsoft Edge Add-ons.' }
)
$Checklist = @(
    'Validated Manifest V3 manifest.json with minimal permissions and strict CSP.',
    'Stateless service worker using chrome.storage and chrome.alarms.',
    'Shadow-DOM-isolated content scripts with typed message passing.',
    'Packaged ZIP tested across service-worker termination cycles.'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Building Secure Chrome and Edge Extensions on Manifest V3'
            Category = 'Mobile, Desktop & Extensions'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
