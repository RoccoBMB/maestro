# Changelog

## 2026-12-12 — Live terminal decisions, artifact previews and tab sizing

- With Conductor appearance on, **Show live chat** lets a waiting terminal agent
  keep its session. Answer a single question from the card, retry a failed delivery
  or collapse it without losing a selection. Approvals, multi-question prompts and
  specialized terminal selectors retain their existing controls.
- The Artifacts panel refreshes visible thumbnails from disk. Open current HTML
  and numbered versions in the browser or use the code button to edit source.
- The tab strip sizes tabs to their labels. Switching to a waiting chat hands
  keyboard focus to the card so number shortcuts work immediately.
- Revert `feat(maestro): preview artifacts and answer live terminal prompts`.
  No profile migration is required.

## 2026-12-12 — Workspace artifact history, terminal startup and dark appearance

- With Conductor appearance enabled, the Artifacts panel lists workspace documents from
  Quick Open history and opens saved HTML revisions under `.context/artifacts` in the editor.
- The terminal dock reuses its own restored shell or starts one after the active local
  workspace has loaded a main tab. Remote and empty workspaces keep manual startup.
- Added a warm dark palette, a workspace-first header with the branch at right, and grouped
  composer actions. The terminal keeps the user's own color scheme.
- Revert `feat(maestro): restore dock terminals and browse workspace artifact history`.
  No settings migration is required.

## 2026-12-12 — Workspace sections and right panel

- Conductor appearance keeps Done, In review, In progress, Backlog and Canceled visible even
  when empty. The Maestro sidebar places named sections first. Drag a workspace or use its
  context menu to assign it. Automatic clears the assignment and resumes status grouping.
- The right panel opens directly onto the file tree in All files. Separate controls expose tree
  options, content search and filename filtering. Artifacts links to changes, files and open
  documents, with a library shortcut when enabled. Review opens checks. The terminal dock
  starts at half height and stays resizable.
- Revert `feat(maestro): align workspace sections and the right panel with Conductor`.
  Existing section and status preferences need no migration.

## 2026-12-11 — Scope decision cards to Conductor appearance

- The default Dashboard and workspace no longer mount the decision board or floating sheet.
  The existing `useDocumentAppearance` hook owns the theme attribute. With appearance off,
  Dashboard navigation keeps the original agents sidebar state.
- With Conductor appearance on, the activity header says Dashboard and retains the unread count.
  The light palette in `assets/maestro-appearance.css` adds pink workspace selection and user
  messages, red tab indicators and a shaded composer.
- To revert, revert `fix(maestro): preserve default Dashboard navigation` and
  `fix(maestro): scope decision cards and align Conductor workspace colors`.

## 2026-12-11 — Decision cards: answer waiting agents in place

- A "N agents need you" pill (bottom right) opens a **Needs you** sheet. Every agent waiting on
  the person shows as a self-contained decision card, answered without opening its chat.
- Cards cover single-question AskUserQuestion prompts (options, checklist, free text; Claude's
  "(Recommended)" pick is pre-selected) and tool approvals (provider order, inside `SecuritySurface`).
  Multi-part questions link to the chat. Answers go through the chat's own prompt-response path.
- Sessions come from the status feed for this machine and every reachable remote host; only
  sessions the host confirmed on this connection are shown.
- Code: `src/renderer/src/components/decision-cards/`, mounted in `App.tsx`. Fixtures in
  `DecisionCard.fixture.tsx` include richer blocks (metric, facts, command, live compare previews).
- Cards use a reference style: a tinted panel, full-width option rows, pill buttons that change
  to "Working…" and then "✓ Answered". New primitive variants are `radio stack/row`,
  `button surface/decision` and `input pill`.
- When nothing is selected, the Dashboard's empty pane shows the waiting cards (`NeedsYouBoard`).
  The pill hides on the Dashboard.
- Conductor appearance now has a palette: a warm light palette sampled from Conductor
  (`assets/maestro-appearance.css`), switched on by `useDocumentAppearance` through
  `data-maestro-appearance`. With it on, the Dashboard keeps the workspaces sidebar and its
  group labels are in sentence case. Dark mode is unchanged.
- With Conductor appearance on, a chat's single question shows as a decision card in place of the
  composer (`ChatDecisionCard`, chosen in `NativeChatStructuredPromptCard`). Keys 1–9 pick a row;
  Skip and Escape cancel the prompt, and Skip stays available while an answer is sending.
  Approvals, multi-question prompts, prompts this build cannot answer and the default appearance
  keep the old chat cards, so approval guards (newer subjects, plans, blocked paths) are unchanged.
- Revert: revert the `feat(decision-cards)` and `feat(maestro)` commits; no settings, schema or profile migration.

## 2026-11-12 — Ship: Maestro parity build on `rocco/core`

- `rocco/core` now fast-forwards to `rocco/parity`, which contains the Conductor appearance, Maestro naming and parity
  iterations 01–03. The parity loop is stopped because Conductor is not shutting down, so Maestro stays dormant.
- Ship check: `pnpm tc` passed. The 148-file comparison against plain Orca has zero Maestro-only failures; one
  orcad isolation test flaked under load and passed 2 of 2 runs in isolation.
- Unreviewed iteration-04 work is kept on `rocco/parity-wip-04` and is not merged.
- Revert: reset `rocco/core` to `14635e6ed5`, the pre-parity core.

## 2026-11-10 — Maestro parity iteration 03

- Crowded tab strips gain a searchable picker covering regular tabs and paired-client
  browser pages. Constrained widths and quieter close/rename controls improve scanning.
- Setup previews effective shared/local project commands using existing policy and
  background host inspection, with refresh/retry and links to retained terminal output.
  Execution and trust policies remain authoritative; the preview does not run commands.
- General exposes the existing desktop notification sound and volume controls, with
  persistence, search, master-notification dependencies and web-client guarding.
- Presentation remains behind Conductor appearance. Scores/captures/verification:
  `docs/maestro/parity/`; external report: `Orca-briefs/parity/iterations/03.md`.
- Disable Conductor appearance in General → Maestro to restore the prior presentation;
  revert this iteration's feature commit to remove it. No profile/schema migration.

## 2026-11-09 — Maestro parity iteration 02

- General leads with existing chat and desktop notification preferences; Maestro
  navigation/appearance switches move into a disclosure. Canonical settings search
  and detailed preference panes remain available.
- Run lists saved commands and their bodies directly, using the existing host/scoping,
  command editor and retained-terminal launch paths. Empty Run opens the same editor.
- Transcript detail summaries omit empty counts and count intermediate prose separately
  from the final answer. Duration metadata avoids a separator when no timestamp exists.
- All presentation uses the existing appearance setting. Evidence and scores:
  `docs/maestro/parity/`; external report: `Orca-briefs/parity/iterations/02.md`.
- Disable Conductor appearance in General → Maestro to restore the previous presentation;
  revert this iteration's feature commit to remove the changes. No profile migration.

## 2026-11-09 — Maestro parity iteration 01

- Combined Conductor appearance and Maestro product naming on `rocco/parity`.
- Made expanded tool work easier to scan with visible command verbs, command/file chips
  and row spacing. Enlarged Changes rows/labels/counts with matching virtual estimates.
  Reordered attachment/mic controls and squared Send/Stop. These use the existing
  appearance setting; staging groups, diff actions and responsive overflow remain.
- Fixed inherited sidebar reveal compiler bailouts without changing memoized targeting
  or retry counts. Excluded local caches and changing QA logs from desktop archives.
- Replaced earlier look captures with generic fixtures. Scores, validation and captures:
  `docs/maestro/parity/`; external iteration report: `Orca-briefs/parity/iterations/01.md`.
- Revert the iteration's `feat(maestro)` commit to remove the UI/package changes;
  keep the separate fixture/evidence commit so old screenshot data is not restored.
  No profile/schema migration or installed-app replacement is involved.

## 2026-11-09 — Maestro naming follow-up and QA

- Covered remaining authored text in browser/Web Store prompts, terminal recovery,
  remote previews, CLI formatters and mobile relay/diagnostics surfaces.
- Pruned four obsolete translation keys and regenerated the required runtime catalog.
- Moved naming notes under `docs/maestro/` and removed the root guard exception.
  Disposable profiles and generic fixtures keep user workspace names out of QA.
- Verification and screenshots: `docs/maestro/NOTES-names.md`, `docs/maestro/qa/names-*`.
- Revert this follow-up to restore the previous copy; revert `8954eadd91` as well
  to remove the original naming implementation. No profile/schema migration is involved.

## 2026-11-08 — Maestro product names and original identity assets

- Maestro builds interpolate product/command names in desktop and mobile translations,
  CLI help, native menus/helpers, window/tray/crash names and plugin documentation/approval copy.
- Added an original M-and-baton SVG, desktop icon set and mobile mark. Upstream Orca
  defaults, compatibility identifiers, user values and MIT attribution remain intact.
- Authored-copy build adapters cover desktop/CLI/WSL/remote/mobile bundles without
  rewriting upstream catalogs or interpolated paths. Regression checks exercise the
  packaged hidden app and CLI; verification lives in `docs/maestro/NOTES-names.md`.
- Revert the `feat(branding)` implementation commit for this entry to restore the
  previous presentation. No profile/schema migration is involved.

## 2026-11-08 — Conductor appearance for Maestro

- Added a Maestro-only warm theme, larger chat defaults, status sidebar avatars/diffs,
  underline session tabs, transcript summaries/metadata and the reordered composer.
- Moved PR actions above the right panel; added native Open-in icons, labeled file
  tabs, a retained terminal dock, collapsed home files and reversible navigation/
  status-bar settings. Ordinary Orca defaults and the 148-file parity set remain intact.
- Implementation and QA/reproduction: `docs/maestro/NOTES-look.md` and
  `docs/maestro/qa/look-*`. No installed app was replaced.
- Revert this task's commits beginning at `a6a1d821ab`, newest first. Appearance and
  sidebar sections can also be disabled independently in General → Maestro.

## 2026-11-07 — Orca unit-test parity with explicit Maestro builds

- Restored Orca defaults for source execution and ordinary unit tests through
  `src/shared/branding.ts`; Maestro builds explicitly select `config/branding.cjs`.
- Embedded Maestro identity in desktop, remote CLI/server and WSL bundles, stamped
  the emitted CLI, isolated development wrapper directories, and prevented native
  launcher cache reuse across identities. Maestro update policy stays disabled.
- Kept fork fixture assertions and made their Maestro opt-in explicit; added
  compiled hook/CLI isolation and disabled-updater coverage. The same 148 files
  now preserve all 1,212 baseline-pass assertions (zero regressions).
- Evidence and reproduction: `docs/maestro/TEST-PARITY.md` and
  `scripts/compare-test-parity.mjs`. Revert this task's branding and verification
  commits to restore the previous unconditional Maestro source identity. Back up
  Maestro profiles first; never copy them into official Orca state.

## 2026-11-07 — Maestro core isolation fixes

- Separated upstream verification from publishing credentials and added the root-entry guard to sync verification. Archived core notes and QA now live in `docs/maestro/`.
- Isolated AppImage caches, service launchers/units, remote lifecycle state, agent hooks/trust and WSL holder coordination using `src/shared/branding.json`.
- Exposed only Maestro PATH commands, including Windows/native and orchestration resume flows; branded the macOS notification helper's embedded identity.
- Revert the `fix(sync)`, `fix(branding)`, `fix(remote)`, and `fix(macos)` commits from this branch to restore prior behavior. Preserve Maestro data before reverting; do not migrate it into official Orca directories. See `docs/maestro/NOTES-fixes.md` and `docs/maestro/FIXES-VERIFICATION.md` for evidence and platform limits.

## 2026-11-07 — Sidebar review fixes

- Aligned numbered workspace shortcuts with visible Maestro section order,
  skipping collapsed sections and preserving host-qualified workspace targets.
- Connected reveal requests to Maestro section expansion and virtualized scrolling,
  including repeated folder reveals and explicit reveals of non-active rows.
- Indexed and memoized sidebar group membership; added the requested
  500-workspace performance coverage and regression tests.
- Made workspace hover-card backgrounds opaque in light and dark mode.
- Implementation: `src/renderer/src/components/maestro/`, shared sidebar selection,
  `virtualized-list.tsx`, and the workspace-details hover-card variant.
  Evidence: `docs/maestro/qa/sidebar-fixes*`; details: `docs/maestro/NOTES-sidebar.md`.
- Revert: revert the sidebar review-fix commit(s) on `rocco/sidebar-compact`
  to return to `0d2d2ba6dd`.

## 2026-11-07 — Compact Conductor sidebar

- Made Conductor workspace rows single-line (32px), with activity, truncated title,
  non-zero diff counts and age. Kept project/branch details in the existing hover
  card and retained activation, inline rename and context menus.
- Removed duplicate project groups in status mode, hid empty status sections, and
  made section labels quiet with emoji and a right-side collapsed chevron.
- Added 36px navigation rows and a Search row opening Orca's existing palette;
  reused Orca's keyboard navigation and virtualization for the section order.
- Implementation: `src/renderer/src/components/maestro/`, the optional workspace
  card template, and the sidebar Button variant. QA: `docs/maestro/qa/sidebar-compact*`;
  implementation and verification notes: `docs/maestro/NOTES-sidebar.md`.
- Revert: revert the compact sidebar commit(s) on `rocco/sidebar-compact`, or turn
  Conductor sections off in Settings → General → Maestro to use project grouping.

## 2026-11-07 — Maestro core

- Added a separate Maestro app identity, profile and URL scheme in
  `src/shared/branding.json`, with desktop updates disabled and telemetry off for
  fresh profiles. Kept Orca's MIT license and attribution in About.
- Added optional Conductor navigation, virtualized status/custom sidebar sections,
  workspace moves, and a breadcrumb/Open in/review top bar under
  `src/renderer/src/components/maestro/`.
- Hid dotfiles by default with the existing per-workspace toggle; added a focused
  repository suggestion for home/large folder projects.
- Added local build/install commands, `ROCCO.md`, and weekly upstream sync tooling.
- Preserved Orca CLI coexistence and framework symlinks during Maestro installation;
  made local helper signing ad hoc and reused the shared virtual list for compiler
  compatibility. Split controls and host/section buttons use existing design-system
  APIs. Verification, screenshots and aggregate gate limits live in
  `docs/maestro/qa/REPORT.md`.
- Revert: revert the Maestro feature commits on `rocco/core`; the General setting
  disables Conductor sections independently. Keep a backup of the Maestro profile
  before downgrading.
