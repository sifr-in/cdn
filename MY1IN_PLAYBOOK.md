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

## Base app folder layout

- Every base app at `htdocs\my1.in\0.0000000000\z\<app>\` contains: `0.da`, `0.php`, `1.php`, `<app>.da` (e.g. `mr.da`), and `index.html` (plus app-specific config/HTML such as `<app>.mn`, `curl.php`, or policy pages).
- `<app>.da` holds **user customization** (the user himself is allowed to edit it); it extends the JS defaults.
- `0.da` holds **company customization** (super-admin controlled); it extends or replaces the defaults and `<app>.da` values.
- Every app `index.html` declares its owner before loading the core:
  `<script>window.ownr_eo = "0.0000000000"; window.ownr_ec = "z"; window.ownr_pj = "mr";</script>`
  where `"mr"` is the respective app name.

## File/code rules

- All app JavaScript and CSS lives under `local-cdn\<app>\`; do not put JS in the app folder.
- **Common/shared modules always live in `local-cdn\cmn\`.** Never keep a copy of a `cmn` file in an app folder. Before editing a shared module (`my1img.js`, `my1xi.js`, `ei.js`, `conta.js`, `prvc.js`, `trms.js`, `my1ap.js`, ...), confirm the path the loader uses — core `csh` item 11 loads `/local-cdn/cmn/my1img.js`. A duplicate in `mr/` once caused edits to be invisible because the app loaded the `cmn` copy. Deleted stale duplicates: `mr/my1img.js`, `mr/conta.js`, `mr/prvc.js`, `mr/trms.js`.
- **Server app folders** (`...\z\<app>\`, e.g. `/mr/`) must contain **only HTML/PHP/config** — never a JS/CSS file copied from `local-cdn\cmn\` or `local-cdn\<app>\`. If you ever find such a file, **warn the user explicitly** and propose removing it after confirming it is unused.
- **Never use inline CSS**: no `style="..."` strings, no `style.cssText`, no color/font literals in JS. Dynamic values may be passed only as CSS custom properties (`element.style.setProperty('--x', ...)`) read by app CSS.
- To change styling, **download the vendor/app CSS into the project**, edit it there, and point `index.html` at the updated CDN path. Never add inline `style=` or `style.cssText` to work around a CSS limitation.
- Every new modal / window / page must be reusable in different apps. Each app owns its CSS (`local-cdn\<app>\...css`) and the owner may customize it. After customization the component must follow the change: declare defaults in JS (`MR_STYLE_DEFAULTS` in `mr.js`), allow extensions in `app.da` (`mr.da`), and let `0.da` curb/override them. Precedence: defaults → app.da → 0.da.
- Every app must work **flawlessly with its default styling when the `<style>` block is removed from `index.html`**. All required rules must live in app CSS files or shared JS defaults, not in `index.html`.
- UTF-8 **without BOM** for every edited file. Never introduce mojibake such as `ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¹`, `Ã—`, `Â·`.
- Prefer small targeted edits over rewrites. Verify with `node --check` (JS) and `php -l` (PHP).
- Keep each PHP fragment's own `switch`; shared functions live in `2\0f.php`, loaded in library mode via `$MR_PROFILE_FN_LIB_ONLY = 1`.

## Before changing an app

- Check the respective `<app>.da` and `0.da` first: a constant or declaration there may already configure, extend, or prevent the behaviour you are about to change.
- Check `index.html` too: some styles (and in future some scripts) live there instead of the app CSS/JS.

## Deep link (`?mono=`)

- `my1e4.js` owns the check: `window.my1HandleMonoParam()` reads `mono` from the URL, requires `window.my1MonoMainFn`, verifies it with `my1FnExpired()` (`f.j`; shows the usage-expired modal with re-check), then runs `window.my1OnMono(mono)`.
- Each app declares `window.my1MonoMainFn` (the fn used to fetch its records) and `window.my1OnMono`; if not declared, ask the owner which fn to use.
- If an app has no mono feature, the helper shows a "not available" notice and the developer must be told.

## Shared-first / minimal code (ALWAYS)

- With many projects built on this core, prefer **one common facility over per-app copies**. Before writing app-specific code, check `local-cdn/cmn/` and extend an existing module or add a reusable one there.
- Shared features must be config-driven: options/arguments, CSS custom properties, and `.da` overrides (defaults → app `.da` → `0.da`). App files should stay thin: layout, labels, config, and a short call into the shared API.
- Do not force one-off app behaviour into a shared module. If a feature has only one consumer, keep it local until a second app needs it, then extract it.
- In every plan/implementation, include a reuse audit: which `cmn` module owns the logic, who calls it, backward compatibility, and whether stale per-app copies should be removed.

## Host compatibility (ALWAYS)

- Every app is used as a Chrome/web page, a PWA, a native/hybrid Android WebView, and a native/hybrid iOS web view. Code and suggestions must be compatible with all of these.
- Never use native `alert()`, `confirm()`, or `prompt()` anywhere. Use the common `my1Modal.ok()`, `.confirm()`, and `.prompt()` from `cmn/my1e4.js`. `deferredPrompt.prompt()` (PWA install) is the only allowed `.prompt()`.
- Native bridges are optional and capability-detected (`window.My1App`, `window.Android`, or iOS equivalents). Never assume a bridge exists; always provide a web fallback that uses the common modals.
- Android WebViews must override `onJsAlert`/`onJsConfirm`/`onJsPrompt` so leftover legacy pages cannot show the native “The page at … says …” dialog.
- When an app is opened from a native/hybrid shell (Android WebView/TWA or iOS WKWebView), do not show the PWA install button or notification-permission button. Detect this automatically via the shared native-app detector in `my1e4.js` (`window.my1IsNativeApp()`: bridge handlers, WebView UA, `android-app://` referrer) and gate install/notification prompts in `my1ap.js` on it; plain Chrome and standalone PWA keep the buttons.
- Modal/internal scrollers must use `overscroll-behavior: contain` so a pull gesture at the top of a modal never chains to the page/shell. Native shells must gate pull-to-refresh off while any web modal is open (JS bridge signal `setPullRefreshEnabled` / `my1PullRefresh` from `my1e4.js`); pull-to-refresh stays available only on the main page at the very top, so an Android pull can never reload the WebView mid-form.
- All served files must be valid UTF-8 without BOM and free of mojibake (`Ã…`, `à¤¹`, `â€`, `Â·`). Verify with a mojibake scan after edits, not just `node --check`. If mojibake is found, **correct it yourself** during implementation — do not merely report it.
- When advising or asking questions, account for all four hosts; a fix that works only in desktop Chrome is incomplete.

## Git discipline (ALWAYS)

- **Never run `git commit` or `git push` unless the user explicitly instructs it** (e.g. "commit and deploy mr"). Do not include commit/push steps in a plan or execute them as part of an implementation unless the user asked for deployment in that same request.
- Editing/creating files and verifying syntax (`node --check`, `php -l`) is always fine; committing and pushing is not.

## CDN / deploy

- Production entrypoint pattern:
  `https://cdn.jsdelivr.net/gh/sifr-in/cdn@<HASH>/cmn/my1e4.min.js?v=<HASH>/<app>/<app>.js`
- **Local by default:** whenever you work on an app, change its `index.html` entry point to the local core,
  `<script src="/local-cdn/cmn/my1e4.js?v=<HASH>/<app>/<app>.js"></script>`, and keep the CDN line commented.
  Switch to the online CDN entry only when the user explicitly instructs it.
- All CDN resources resolve by the **app hash** from `?v=`, not a separate core hash.
- Failed `.min.js` / `.min.css` requests retry once with `.min` removed.
- After any change in `local-cdn`: commit/push, get `git rev-parse --short HEAD`, update **every** affected app `index.html` hash, then redeploy.
- Separate deployments (e.g. `mangalammatch.in`) pin their own CDN hash and have their own `0.da`/`<app>.da`. Before deploying any separate site, verify its `0.da` contains all required keys (`x-ttl`, `x-dscrp`, `ttl`, `logo512`, `logo`, `ml`, `eo`, `ec`, `wb`, `apLnk-a`, `apLnk-i`) and its `index.html` uses the new hash; do not assume the main `my1.in` config covers it.
- `my1sw.js` `importScripts()` URLs must use the **same hash** as the app entrypoint in `index.html`. When `my1e4.js` or the app hash changes, update the SW imports to the same hash — and vice versa. Keep one source of truth per site so core and SW can never drift.
- PHP changes are uploaded to the server separately; they are not part of the CDN hash.

## Image handling (all projects, specs are per-project)

- Config-driven `imgObjDimensRqd` in the app `.da`. Each spec `WxH` is the **exact output frame**: source fitted with contain, never upscaled. `~1` = width-driven (height follows when `0`), `~2` = height-driven, no `~` = both exact. `-Nkb` is the output size cap.
- Cached/list images always use the **thumbnail**. Never fetch the original for lists, cards, caches, or preloads; the **original** is fetched only when the user explicitly opens the fullscreen viewer/editor.
- No skip rule. If over the `-Nkb` cap, reduce quality first, then shrink in **1% steps**; warn if still over.
- Fullscreen editor shows a **centered fixed constraint box** derived from the selected spec's `WxH` (no 6th param), outside dimmed only **30%**, pointer-events none. Drag/zoom/rotate the image underneath; Apply samples the box into the exact `WxH` output.
- Show preview cards **two per row**, each consecutive card smaller (step from 15% down so the last card is never below 50%). Card headers show icon + short label only; dimension/size info appears once in the info line.
- Cards have no inline drag/click-to-zoom. Clicking a card opens a **fullscreen** editor showing the whole image fitted to the viewport, with drag, wheel/pinch zoom and shrink, and corner-drag rotation. Apply writes that card and its hidden `G<n>` value.
- **No host-ratio 6th argument** — no host class/window; the constraint box comes from the selected spec's `WxH`. Whenever `my1img` is used, ask which dimensions apply.
- Add-image modal footer uses a **Preview** button (not "Use This Image"). It opens a separate small modal showing the final constrained image(s) with **Use This Image** inside; the fullscreen editor only has Apply/Cancel.
- Fill white only for **JPEG** output; **PNG and WebP keep transparency**.
- Keep PNG/WebP alpha; full-size viewers use `contain`; lazy images show a spinner and fall back to the app Logo.
- Mobile portrait default ratio is **19.5:9** (e.g. 1080x2340 / 400x867) unless the project config says otherwise.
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

## Configuration ownership

- `0.da` is **ours** (super-admin controlled; no one else should edit it). `mr.da` is **owner-editable**.
- **Every deployed app must have its required info in `0.da`.** Before/at deployment, verify the required keys exist in the app's `0.da`. If any key is missing, **stop and ask the owner for its value, then set it — never guess or invent a value.** Required keys include: `"x-ttl"`, `"x-dscrp"`, `"ttl"`, `"logo512"`, `"logo"`, `"ml"`, `"eo"`, `"ec"`, `"wb"`, `"apLnk-a"`, `"apLnk-i"`, and `"drMl": "sambodhisarang.in"` — `drMl` is compulsory in every `0.da` (plus app-specific keys the app needs). Android Share App uses `apLnk-a`; iOS uses `apLnk-i`; blank falls back to the current URL.
- **`0.da` and `<app>.da` are loaded once, fully, when the app starts — never read lazily when a feature/modal/settings page needs them.** The core loads both at boot: `my1e4.js` fetches `<app>.da` → `window[worknOnPg].clientConfig` and `0.da` → `clientConfigByAdm` (relative to the app page, fail-soft `{}`), awaited before the app file loads and also exposed as `window.my1DaReady`. App code must read these already-loaded objects (or `await window.my1DaReady`), never `fetch('<app>.da')` / `fetch('0.da')` on demand. If an admin settings screen saves a `.da` file, update the in-memory config object too.
- Filter fields are declared in `fltr.js` defaults (`FLTR_DEFAULT_FIELDS`, including x2/x3); `colsToShowOnFilter` stays in `0.da`. `filterFields` merge order: fltr.js defaults → `mr.da` → `0.da`. Owner-facing descriptions (e.g. Hindi text for x2/x3) belong in `mr.da`.
- Allowed option values: defaults live in `MR_TONE_CONFIG.fields[field].vals` in `mr.js`; `<field>_alod_vals` in `mr.da` then `0.da` narrow them (0.da wins). Only allowed values render in pickers, filters and profile detail; a stored disallowed value in profile detail shows as plain text without tone color.
- `fieldNameMap` defaults live in `mr.js` (`MR_DEFAULT_FIELD_NAMES`). `mr.da` holds only overrides/extensions; a value starting with `+` appends that text to the default label (e.g. `x2: "+ / अंतर-जाति स्वीकार्य"`). `mr.js` merges them into `cfg.fieldNameMap` after config load so all consumers see the result.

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

## Sharing (all projects)

- When the owner says "share link" / "we want to share", **ask first** (question tool) whether the native sharing box
  on Android/iOS must be shown, before coding anything or assuming the share order. Code only after that answer:
  native box required → bridge/handler first; otherwise `navigator.share`/copy fallback may lead. Already decided by
  the owner for one case: `.app-card__id--link` = native box, first click (see last bullet) — unless the owner says
  otherwise in that request.
- When the owner says "we want to share", code it explicitly via `window.my1ShareApp({url, title, text})` in `cmn/my1e4.js`
  (`window.shareApp` is its compatibility alias). Order inside the helper: Android bridge (`My1App`/`Android`
  `shareApp`/`shareUrl`) → iOS hybrid `webkit.messageHandlers.my1Share` → `navigator.share` → `my1CopyLink` last.
- Never gate sharing on a global from a lazily loaded app file (the `drwr.js` `shareApp` bug: the card-ID link copied
  the URL until the drawer had been opened once, because `shareApp` only existed after `drwr.js` loaded).
- Clicking `.app-card__id--link` must open the native sharing box on Android/iOS from the very first click; `window.my1ShareApp` is available from boot in the core, so no per-app share copies are needed in `mr.js`/`e.js`/`drwr.js`.
- Drawer "Share App" (a `my1ShareApp` call without an explicit `url`) uses the platform app link from `0.da` (`clientConfigByAdm`): Android interface → `apLnk-a`, iOS interface → `apLnk-i`; if that value is blank `""` (or absent) fall back to `window.location.href`. Explicit-URL shares (profile links) do not use these keys.

## Icons (all projects)

- All projects must use Font Awesome icons (`fa-solid` / `fa-regular` / `fa-brands`, loaded by core csh 3) for UI icons. Never use flaticon or other external PNG/SVG icon images - their intrinsic sizes break layouts (e.g. the `at` header icons rendering at natural 512px size after the CSS rewrite dropped the old size rule).
- If the owner asks to use an image for an icon, remind him of this rule first and confirm before using any image icon.
- App logos, manifest/PWA icons, and user-content images are not UI icons and are unaffected.

## PWA URL rule (all projects)

- This is a PWA: do not use URL GET params for in-app state or mode (e.g. `?admin=1&action=...`) unless the owner explicitly tells you to. Installed PWAs relaunch from their start_url/shortcuts, so params get lost or go stale. Keep mode/state inside the app - localStorage (namespaced per logged-in user) plus permission-based routing (`moduLst`/`f` permits) - and navigate with clean same-page reloads.

## Refresh / data flow

- No automatic page-load or timer refresh.
- Header refresh button enforces two slots/day (after 15:00 and 21:00); logged-out `mi` users skip the time gates.
- External non-sifr CDNs (e.g. jQuery) stay remote.
- `2\0f.php` includes `..\3\0q` and `..\3\0q2` via absolute `__DIR__` paths.
- The service-worker failure loader text in `cmn/my1ap.js` (`registerServiceWorker()` catch) must show `Configuring<br>App` (two lines via `innerHTML`), never `service-x`.

## Working on another my1.in project

1. Read this playbook (loaded automatically by global `instructions`).
2. Use the `my1in` reference to inspect `local-cdn\cmn\my1e4.js` and the matching app folder before editing.
3. Apply the same behaviours above; keep each project's own `.da` specs and UI labels.
4. Verify JS/PHP syntax, then follow the deploy checklist with that project's hash.
