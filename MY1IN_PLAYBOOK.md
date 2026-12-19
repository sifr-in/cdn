# my1.in shared project playbook

This file is the single source of truth for conventions used by every website built on the
my1.in shared core. It is loaded automatically in OpenCode via the global `instructions` config.
When working on any such project, also use the `my1in` reference to inspect the real source under
`D:\xampp_no_xdbug\local-cdn`.

## Core locations

- Shared front-end: `D:\xampp_no_xdbug\local-cdn\`
- Shared core: `local-cdn\cmn\my1e4.js` (active), `my1e3.js` is legacy — do not change it unless asked.
- App folders: `local-cdn\<app>\` (`mr`, `mi`, `cs`, ...).
- Server app folders: `D:\xampp_no_xdbug\htdocs\my1.in\0.0000000000\z\<app>\` hold HTML/PHP/config only, never app JS/CSS.
- PHP fragments: `htdocs\my1.in\2\` (auth/CRUD), shared helpers in `2\0f.php`.

## File/code rules

- All app JavaScript and CSS lives under `local-cdn\<app>\`; do not put JS in the app folder.
- **Common/shared modules always live in `local-cdn\cmn\`.** Never keep a copy of a `cmn` file in an app folder. Before editing a shared module (`my1img.js`, `my1xi.js`, `ei.js`, `conta.js`, `prvc.js`, `trms.js`, `my1ap.js`, ...), confirm the path the loader uses — core `csh` item 11 loads `/local-cdn/cmn/my1img.js`. A duplicate in `mr/` once caused edits to be invisible because the app loaded the `cmn` copy. Deleted stale duplicates: `mr/my1img.js`, `mr/conta.js`, `mr/prvc.js`, `mr/trms.js`.
- UTF-8 **without BOM** for every edited file. Never introduce mojibake such as `ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¹`, `Ã—`, `Â·`.
- Prefer small targeted edits over rewrites. Verify with `node --check` (JS) and `php -l` (PHP).
- Keep each PHP fragment's own `switch`; shared functions live in `2\0f.php`, loaded in library mode via `$MR_PROFILE_FN_LIB_ONLY = 1`.

## CDN / deploy

- Production entrypoint pattern:
  `https://cdn.jsdelivr.net/gh/sifr-in/cdn@<HASH>/cmn/my1e4.min.js?v=<HASH>/<app>/<app>.js`
  Local entrypoint lines stay commented.
- All CDN resources resolve by the **app hash** from `?v=`, not a separate core hash.
- Failed `.min.js` / `.min.css` requests retry once with `.min` removed.
- After any change in `local-cdn`: commit/push, get `git rev-parse --short HEAD`, update **every** affected app `index.html` hash, then redeploy.
- PHP changes are uploaded to the server separately; they are not part of the CDN hash.

## Image handling (all projects, specs are per-project)

- Config-driven `imgObjDimensRqd` in the app `.da`. Height `0` = keep source aspect ratio.
- Never upscale auto-height derivatives; cap width at the source width.
- Skip a derivative when the source width is <= the next smaller configured width; leave a note in that preview card.
- Warn via core `showelsemodal` when the source is below a required size, but still generate allowed derivatives.
- Crop/zoom editor only for fixed-size specs (height > 0); auto-height specs skip it.
- Full-screen viewers keep `contain` and show the whole image; fixed frames use `cover` with top alignment so the excess bottom is hidden.
- Original preview card starts collapsed to its title and expands on click.
- Card headers show icon + short label only; dimension/size info appears once in the card info line.
- Lazy card images show a spinner, never a broken-image icon; unavailable images fall back to the app Logo.
- Mobile portrait default ratio is **19.5:9** (e.g. 1080x2340 / 400x867) unless a project config says otherwise (20:9 is the alternative).
- Apply server responses from image/update calls, reload from DB, then re-render.

## Admin profile / quota (mr, and same pattern elsewhere)

- Admin add profile (fn 131, `2\0v.php`) and admin fn 60 listing (`2\0e.php`) go through **gate 8** so `$fu['fp1']` is available.
- `alodCnt` lives in the gate-8 global `fp1` config. If it is missing/invalid, return
  `allowed profile count (alodCnt) not configured; ` with no data.
- fn 131: count **all** rows in `<tn>mr`; return `profile quota finished; ` when count >= alodCnt.
- fn 131 status `d`: default to `1` (Accepted) only when missing/empty/non-numeric; honour a valid explicit status from the modal.
- Self path (fn 62) forces `d = 0` server-side; never trust a client-supplied `d` there.
- fn 60: `mr` is removed from the `mx()` table list; fetch profiles with a dedicated
  `select * from <tn>mr order by a asc limit <alodCnt>;` and return via `re(..., "l")` so clients read `response.mr.l`.
  Other tables keep their incremental `b > la` filter.
- `2\0v.php` case 130 = advocate change; case 131 = admin create.

## fnj4 permission gate

- Each owner uses a **separate DB** (`eo` + constraint `ec`), so `fnj4` checks only the local `f` table by `h = fn`; no owner filter is needed.
- `f.j` is the allowed-till date-time. `my1FnExpired(fn)` returns `true` only when that date is in the past.
- If `fn` is absent from `f`, or the DB is unreadable, the call goes ahead (fail-open).
- When expired, `fnj4` shows a modal: "Your usage period expired." + checkbox "we got the permision extended." + a "re-check" button that appears when checked. Only a successful re-check allows the call; dismissing the modal rejects with "Your usage period expired".

## Modals and z-index (all projects)

- Use core modals from `my1e4.js`: `showelsemodal` for errors/warnings, `showConfirmModal` for confirms.
- **One stacking allocator only.** Core exposes `window.my1NextLayer()` and `window.my1SetModalLayer()`.
  They read the highest active layer from known overlay selectors and assign the next one.
- Never hard-code modal/backdrop z-index values in project JS (no `3200`, `3300`, `100001`, `100000`, `100001`, etc.).
- `create_modal_dynamically` and the document-level `show.bs.modal` handler allocate layers; the
  `shown.bs.modal` handler places the Bootstrap backdrop one layer below its modal.
- Every custom full-screen overlay must be included in `my1TopLayer()`'s selector list and must
  request its layer from `my1NextLayer()` at creation. In mr these are: `.rg-overlay`, `.adm-ovl`,
  `.lui-overlay`, `.mr-wlcm-overlay`, `#drawerBackdrop`, `#mobileDrawer`, `#mrAdminPage`.
- Loaders and message-modal overlays that intentionally stay topmost are exempt.
- `modalZIndexCounter` is removed from `my1e4.js`; do not reintroduce it.

## Refresh / data flow

- No automatic page-load or timer refresh.
- Header refresh button enforces two slots/day (after 15:00 and 21:00); logged-out `mi` users skip the time gates.
- External non-sifr CDNs (e.g. jQuery) stay remote.
- `2\0f.php` includes `..\3\0q` and `..\3\0q2` via absolute `__DIR__` paths.

## Working on another my1.in project

1. Read this playbook (loaded automatically by global `instructions`).
2. Use the `my1in` reference to inspect `local-cdn\cmn\my1e4.js` and the matching app folder before editing.
3. Apply the same behaviours above; keep each project's own `.da` specs and UI labels.
4. Verify JS/PHP syntax, then follow the deploy checklist with that project's hash.
