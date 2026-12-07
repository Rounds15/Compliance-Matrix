# Design token audit: font sizes, spacing, colors

Preview site only. Made before any change; each row's Status says what has been applied. "Where" is the line before the change. "Pages" says where the rule shows today: Home, Compliance Functions, Header/footer (every page), Shared UI (dialogs, quick search, the page shell in cm-ui.js, any page), All pages (an element rule such as `body` or `h2`), or Later pages (a screen not built as a page yet). Section is the part of cm-matrix.css (3 dds, 4 app, 5 detail, 6 portal, 7 extras, 8 pages) or "inline" for a style written in a page file or cm-ui.js.

Rules applied: a size goes to the nearest token, a tie goes to the smaller one; body and table text below 14px goes up to `--text-sm`; a label or eyebrow (uppercase, letter-spaced, or a label-like class such as chip, badge, pill, eyebrow, th) may use `--text-xs`. Spacing goes to the nearest `--s-*` token (4, 8, 12, 16, 24, 32, 48, 64, 96), a tie to the smaller; 0, 1px, auto and percentages stay.


## Decisions (Ben, pass 1)

1. A tie between two tokens goes to the smaller one.
2. Labels and eyebrows (uppercase, letter-spaced, chips, badges, pills, counts, avatar initials) use `--text-xs` (12px).
3. The 36 DDS colors with no token get named tokens with the same values.
4. The `--cm-*` color tokens stay as they are.
5. The DDS reset keeps its relative sizes for `h1` (2em), `small` (80%, 90%), `sub, sup` (75%), `code, kbd` (1em) and `code` (.88em); the font-size check allows exactly these.

Pass 1 (applied): font sizes and colors, and the font-size check in `Check-ManualSetup.ps1` and the tests. Pass 2 (after review): spacing, and a spacing check.

## 1. Font sizes (267)

| Status | Where | Section | Rule | Current | Proposed | Pages | Note |
|---|---|---|---|---|---|---|---|
| Allowed (relative exception) | `web-files/cm-matrix.css:241` | 3. dds | `h1` | `2em` | `kept: 2em` | All pages (element rule) | relative or fluid value |
| Allowed (relative exception) | `web-files/cm-matrix.css:241` | 3. dds | `small` | `80%` | `kept: 80%` | All pages (element rule) | relative or fluid value |
| Allowed (relative exception) | `web-files/cm-matrix.css:241` | 3. dds | `sub,sup` | `75%` | `kept: 75%` | All pages (element rule) | relative or fluid value |
| Allowed (relative exception) | `web-files/cm-matrix.css:241` | 3. dds | `code,kbd` | `1em` | `kept: 1em` | All pages (element rule) | relative or fluid value |
| Done (pass 1) | `web-files/cm-matrix.css:241` | 3. dds | `body` | `1rem` | `var(--text-base)` | All pages (element rule) |  |
| Done (pass 1) | `web-files/cm-matrix.css:241` | 3. dds | `h1` | `2.25rem` | `var(--text-2xl)` | All pages (element rule) |  |
| Done (pass 1) | `web-files/cm-matrix.css:241` | 3. dds | `@media(min-width: 768px)` `h1` | `3rem` | `var(--text-3xl)` | All pages (element rule) |  |
| Done (pass 1) | `web-files/cm-matrix.css:241` | 3. dds | `h2` | `2rem` | `var(--text-xl)` | All pages (element rule) |  |
| Done (pass 1) | `web-files/cm-matrix.css:241` | 3. dds | `@media(min-width: 768px)` `h2` | `2.25rem` | `var(--text-2xl)` | All pages (element rule) |  |
| Done (pass 1) | `web-files/cm-matrix.css:241` | 3. dds | `h3` | `1.5rem` | `var(--text-lg)` | All pages (element rule) |  |
| Done (pass 1) | `web-files/cm-matrix.css:241` | 3. dds | `@media(min-width: 768px)` `h3` | `1.75rem` | `var(--text-xl)` | All pages (element rule) |  |
| Done (pass 1) | `web-files/cm-matrix.css:241` | 3. dds | `p` | `1rem` | `var(--text-base)` | All pages (element rule) |  |
| Done (pass 1) | `web-files/cm-matrix.css:241` | 3. dds | `@media(min-width: 768px)` `p` | `1.25rem` | `var(--text-md)` | All pages (element rule) |  |
| Allowed (relative exception) | `web-files/cm-matrix.css:241` | 3. dds | `small` | `90%` | `kept: 90%` | All pages (element rule) | relative or fluid value |
| Done (pass 1) | `web-files/cm-matrix.css:241` | 3. dds | `ul` | `1rem` | `var(--text-base)` | All pages (element rule) |  |
| Done (pass 1) | `web-files/cm-matrix.css:241` | 3. dds | `@media(min-width: 768px)` `ul` | `1.25rem` | `var(--text-md)` | All pages (element rule) |  |
| Done (pass 1) | `web-files/cm-matrix.css:241` | 3. dds | `code` | `1rem` | `var(--text-base)` | All pages (element rule) |  |
| Done (pass 1) | `web-files/cm-matrix.css:241` | 3. dds | `.table-sortable__mobile-button` | `.875rem` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:241` | 3. dds | `.button` | `.875rem` | `var(--text-sm)` | Home, Compliance Functions, Header/footer, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:241` | 3. dds | `@media(min-width: 768px)` `.button` | `1rem` | `var(--text-base)` | Home, Compliance Functions, Header/footer, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:241` | 3. dds | `.button-primary-outline-sm` | `.875rem` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:241` | 3. dds | `.button-primary-outline-sm>span` | `.875rem` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:241` | 3. dds | `.button-primary-sm` | `.875rem` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:241` | 3. dds | `.button-secondary-outline-sm` | `.875rem` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:241` | 3. dds | `.button-secondary-outline-sm>span` | `.875rem` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:241` | 3. dds | `.button-secondary-sm` | `.875rem` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:241` | 3. dds | `.button-tertiary-sm` | `.875rem` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:241` | 3. dds | `.button-tag` | `.875rem` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:241` | 3. dds | `.button-filter .filter-clear` | `10px` | `var(--text-sm)` | Later pages (not built yet) | BELOW 14px body/table text; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:255` | 4. app | `body` | `16px` | `var(--text-base)` | All pages (element rule) |  |
| Done (pass 1) | `web-files/cm-matrix.css:261` | 4. app | `.button-sm` | `14px` | `var(--text-sm)` | Compliance Functions, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:277` | 4. app | `.util-role` | `11px` | `var(--text-xs)` | Shared UI | label: 12px allowed; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:278` | 4. app | `.util-role select` | `11px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:286` | 4. app | `.lockup .app` | `17px` | `var(--text-base)` | Home, Header/footer, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:287` | 4. app | `.lockup .unit` | `11px` | `var(--text-xs)` | Home, Compliance Functions, Header/footer, Shared UI | label: 12px allowed; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:290` | 4. app | `.navbtn` | `15px` | `var(--text-sm)` | Header/footer |  |
| Done (pass 1) | `web-files/cm-matrix.css:295` | 4. app | `.mi` | `15px` | `var(--text-sm)` | Header/footer |  |
| Done (pass 1) | `web-files/cm-matrix.css:298` | 4. app | `.mi .mi-sub` | `13px` | `var(--text-sm)` | Header/footer | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:303` | 4. app | `.dgrp` | `12px` | `var(--text-xs)` | Header/footer | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:304` | 4. app | `.di` | `17px` | `var(--text-base)` | Header/footer |  |
| Done (pass 1) | `web-files/cm-matrix.css:307` | 4. app | `@media(max-width:1140px) and (min-width:901px)` `.navbtn` | `14px` | `var(--text-sm)` | Header/footer |  |
| Done (pass 1) | `web-files/cm-matrix.css:313` | 4. app | `.eyebrow` | `13px` | `var(--text-xs)` | Compliance Functions, Shared UI | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:314` | 4. app | `.ph h1` | `clamp(30px,4vw,48px)` | `clamp(var(--text-xl), 4vw, var(--text-3xl))` | Compliance Functions, Shared UI | fluid heading |
| Done (pass 1) | `web-files/cm-matrix.css:315` | 4. app | `.ph p` | `16px` | `var(--text-base)` | Compliance Functions, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:317` | 4. app | `.crumb` | `14px` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:318` | 4. app | `.crumb button` | `14px` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:324` | 4. app | `.sec-h` | `28px` | `var(--text-xl)` | Home |  |
| Done (pass 1) | `web-files/cm-matrix.css:326` | 4. app | `.sec-h>span:not(.rule):not(.lbl)` | `14px` | `var(--text-sm)` | Home, Header/footer, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:335` | 4. app | `.stat .n` | `44px` | `var(--text-3xl)` | Home, Compliance Functions, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:336` | 4. app | `.stat .l` | `14px` | `var(--text-sm)` | Compliance Functions, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:337` | 4. app | `.stat .s` | `14px` | `var(--text-sm)` | Home, Compliance Functions, Header/footer, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:343` | 4. app | `.fcard .t` | `18px` | `var(--text-md)` | Home, Compliance Functions, Header/footer, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:347` | 4. app | `.owner .nm` | `14px` | `var(--text-sm)` | Home, Compliance Functions, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:348` | 4. app | `.owner .ti` | `13px` | `var(--text-sm)` | Home, Compliance Functions, Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:354` | 4. app | `.tcard h3` | `22px` | `var(--text-lg)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:356` | 4. app | `.tcard .cnt` | `34px` | `var(--text-2xl)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:360` | 4. app | `.risk` | `12px` | `var(--text-xs)` | Home, Compliance Functions, Header/footer, Shared UI | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:365` | 4. app | `.pill` | `13px` | `var(--text-xs)` | Shared UI | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:368` | 4. app | `.chip` | `13px` | `var(--text-xs)` | Compliance Functions, Shared UI | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:369` | 4. app | `.gapbadge` | `12px` | `var(--text-xs)` | Home, Compliance Functions, Header/footer | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:370` | 4. app | `.flagb` | `12px` | `var(--text-sm)` | Home, Compliance Functions | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:378` | 4. app | `.srch input` | `16px` | `var(--text-base)` | Compliance Functions |  |
| Done (pass 1) | `web-files/cm-matrix.css:380` | 4. app | `select.fs` | `15px` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:381` | 4. app | `.count` | `14px` | `var(--text-sm)` | Compliance Functions, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:388` | 4. app | `.tblwrap th` | `14px` | `var(--text-sm)` | Compliance Functions |  |
| Done (pass 1) | `web-files/cm-matrix.css:389` | 4. app | `.fname` | `16px` | `var(--text-base)` | Home, Compliance Functions, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:390` | 4. app | `.sub` | `14px` | `var(--text-sm)` | Home, Compliance Functions, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:403` | 4. app | `.mhd h2` | `28px` | `var(--text-xl)` | Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:404` | 4. app | `.mhd .cl` | `20px` | `var(--text-md)` | Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:410` | 4. app | `.fldg>.lb` | `13px` | `var(--text-xs)` | Shared UI | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:412` | 4. app | `.fldg p` | `16px` | `var(--text-base)` | Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:415` | 4. app | `.role .rl` | `12px` | `var(--text-xs)` | Home, Compliance Functions, Header/footer, Shared UI | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:416` | 4. app | `.role .rn` | `16px` | `var(--text-base)` | Home, Compliance Functions, Header/footer, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:418` | 4. app | `.kv` | `15px` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:422` | 4. app | `input.ti,textarea.ti,select.ti` | `15px` | `var(--text-sm)` | Compliance Functions, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:426` | 4. app | `.flab` | `12px` | `var(--text-xs)` | Shared UI | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:429` | 4. app | `.heat` | `15px` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:430` | 4. app | `.heat th` | `13px` | `var(--text-xs)` | Later pages (not built yet) | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:431` | 4. app | `.heat th.rw` | `15px` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:432` | 4. app | `.heat td` | `20px` | `var(--text-md)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:435` | 4. app | `@media(max-width:720px)` `.heat th.rw` | `13px` | `var(--text-xs)` | Later pages (not built yet) | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:435` | 4. app | `@media(max-width:720px)` `.heat td` | `17px` | `var(--text-base)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:436` | 4. app | `.legend` | `14px` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:439` | 4. app | `.bar` | `15px` | `var(--text-sm)` | Compliance Functions, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:442` | 4. app | `@media(max-width:560px)` `.bar` | `13px` | `var(--text-sm)` | Compliance Functions, Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:448` | 4. app | `.tab` | `16px` | `var(--text-base)` | Compliance Functions, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:451` | 4. app | `.note` | `15px` | `var(--text-sm)` | Home, Header/footer, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:463` | 4. app | `.home-hero h1` | `clamp(32px,4.6vw,52px)` | `clamp(var(--text-xl), 4.6vw, var(--text-3xl))` | Later pages (not built yet) | fluid heading |
| Done (pass 1) | `web-files/cm-matrix.css:464` | 4. app | `.home-hero p` | `17px` | `var(--text-base)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:472` | 4. app | `.ftr a` | `14px` | `var(--text-sm)` | Header/footer |  |
| Done (pass 1) | `web-files/cm-matrix.css:474` | 4. app | `.ftr .fh` | `12px` | `var(--text-xs)` | Header/footer | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:480` | 4. app | `.role a` | `13px` | `var(--text-sm)` | Home, Compliance Functions, Header/footer, Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:487` | 4. app | `.hm-eyebrow` | `13px` | `var(--text-xs)` | Home | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:488` | 4. app | `.hm-h1` | `clamp(34px,5.2vw,64px)` | `clamp(var(--text-2xl), 5.2vw, var(--text-4xl))` | Home | fluid heading |
| Done (pass 1) | `web-files/cm-matrix.css:489` | 4. app | `.hm-lede` | `20px` | `var(--text-md)` | Home |  |
| Done (pass 1) | `web-files/cm-matrix.css:491` | 4. app | `.hm-search input` | `16px` | `var(--text-base)` | Home |  |
| Done (pass 1) | `web-files/cm-matrix.css:495` | 4. app | `.hm-link` | `15px` | `var(--text-sm)` | Home |  |
| Done (pass 1) | `web-files/cm-matrix.css:500` | 4. app | `.hm-n` | `46px` | `var(--text-3xl)` | Home |  |
| Done (pass 1) | `web-files/cm-matrix.css:501` | 4. app | `.hm-fl` | `12.5px` | `var(--text-xs)` | Home | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:502` | 4. app | `.hm-asof` | `14px` | `var(--text-sm)` | Home |  |
| Done (pass 1) | `web-files/cm-matrix.css:506` | 4. app | `.hm-ct` | `20px` | `var(--text-md)` | Home |  |
| Done (pass 1) | `web-files/cm-matrix.css:507` | 4. app | `.hm-cd` | `14.5px` | `var(--text-sm)` | Home |  |
| Done (pass 1) | `web-files/cm-matrix.css:508` | 4. app | `.hm-cm` | `12.5px` | `var(--text-xs)` | Home | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:510` | 4. app | `.hm-quote blockquote` | `clamp(22px,2.6vw,32px)` | `clamp(var(--text-lg), 2.6vw, var(--text-xl))` | Later pages (not built yet) | fluid heading |
| Done (pass 1) | `web-files/cm-matrix.css:511` | 4. app | `.hm-attr` | `13px` | `var(--text-xs)` | Later pages (not built yet) | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:513` | 4. app | `.hm-help h3` | `24px` | `var(--text-lg)` | Home |  |
| Done (pass 1) | `web-files/cm-matrix.css:514` | 4. app | `.hm-help p` | `15.5px` | `var(--text-base)` | Home |  |
| Done (pass 1) | `web-files/cm-matrix.css:520` | 4. app | `.calmo` | `22px` | `var(--text-lg)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:521` | 4. app | `.calmo .sub` | `12px` | `var(--text-sm)` | Home, Compliance Functions, Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:523` | 4. app | `.caldow` | `10.5px` | `var(--text-xs)` | Later pages (not built yet) | label: 12px allowed; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:530` | 4. app | `.cald` | `12px` | `var(--text-sm)` | Later pages (not built yet) | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:532` | 4. app | `.calfn` | `10.5px` | `var(--text-sm)` | Later pages (not built yet) | BELOW 14px body/table text; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:534` | 4. app | `.calmore` | `10px` | `var(--text-sm)` | Later pages (not built yet) | BELOW 14px body/table text; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:536` | 4. app | `.caldetail-h` | `18px` | `var(--text-md)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:537` | 4. app | `.caldetail-h .sub` | `12px` | `var(--text-sm)` | Home, Compliance Functions, Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:541` | 4. app | `@media(max-width:900px)` `.calfn` | `9.5px` | `var(--text-sm)` | Later pages (not built yet) | BELOW 14px body/table text; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:545` | 4. app | `.gccard .gc-lede` | `12.5px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:546` | 4. app | `.gccard .gc-esc` | `12.5px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:551` | 4. app | `.backbar button` | `12.5px` | `var(--text-sm)` | Home, Compliance Functions, Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:553` | 4. app | `.backbar .sub` | `12px` | `var(--text-sm)` | Home, Compliance Functions, Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:560` | 4. app | `.endlist` | `11px` | `var(--text-xs)` | Home, Compliance Functions | label: 12px allowed; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:572` | 4. app | `.dir-filters label>span` | `13px` | `var(--text-xs)` | Later pages (not built yet) | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:584` | 4. app | `.dir-refine input` | `16px` | `var(--text-base)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:587` | 4. app | `.dir-sort>span` | `14px` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:593` | 4. app | `.dir-table th` | `13px` | `var(--text-xs)` | Later pages (not built yet) | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:600` | 4. app | `.dir-who .nm` | `16px` | `var(--text-base)` | Compliance Functions |  |
| Done (pass 1) | `web-files/cm-matrix.css:601` | 4. app | `.dir-who .ti` | `13.5px` | `var(--text-sm)` | Compliance Functions, Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:602` | 4. app | `.dir-cell` | `15px` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:604` | 4. app | `.dir-cnt` | `14px` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:606` | 4. app | `.dir-role` | `13.5px` | `var(--text-sm)` | Later pages (not built yet) | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:612` | 4. app | `.dir-end` | `13.5px` | `var(--text-sm)` | Later pages (not built yet) | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:618` | 4. app | `.dir-card .nm` | `16px` | `var(--text-base)` | Compliance Functions |  |
| Done (pass 1) | `web-files/cm-matrix.css:619` | 4. app | `.dir-card .ti` | `13px` | `var(--text-sm)` | Compliance Functions, Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:624` | 4. app | `.dir-rail-hd h2` | `24px` | `var(--text-lg)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:625` | 4. app | `.dir-rail-hd .ti` | `14.5px` | `var(--text-sm)` | Compliance Functions, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:627` | 4. app | `.dir-sect h3` | `15px` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:628` | 4. app | `.dir-kv` | `14.5px` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:633` | 4. app | `.dir-port .fname` | `14.5px` | `var(--text-sm)` | Home, Compliance Functions, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:636` | 4. app | `.dir-rail-empty` | `14.5px` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:643` | 4. app | `.mx-lens button` | `14px` | `var(--text-sm)` | Compliance Functions |  |
| Done (pass 1) | `web-files/cm-matrix.css:654` | 4. app | `.mx-chip` | `13.5px` | `var(--text-sm)` | Compliance Functions | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:656` | 4. app | `.mx-chip span` | `11px` | `var(--text-xs)` | Compliance Functions | label: 12px allowed; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:657` | 4. app | `.mx-clear` | `13.5px` | `var(--text-sm)` | Compliance Functions | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:659` | 4. app | `.mx-railtog` | `15px` | `var(--text-sm)` | Compliance Functions |  |
| Done (pass 1) | `web-files/cm-matrix.css:667` | 4. app | `.mx-rail-h` | `12px` | `var(--text-xs)` | Compliance Functions | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:668` | 4. app | `.mx-facet` | `14px` | `var(--text-sm)` | Compliance Functions |  |
| Done (pass 1) | `web-files/cm-matrix.css:672` | 4. app | `.mx-facet .n` | `12.5px` | `var(--text-xs)` | Home, Compliance Functions, Shared UI | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:676` | 4. app | `.mx-sub-h` | `11px` | `var(--text-xs)` | Compliance Functions | label: 12px allowed; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:677` | 4. app | `.mx-subf` | `13.5px` | `var(--text-sm)` | Compliance Functions | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:680` | 4. app | `.mx-subf .n` | `12px` | `var(--text-xs)` | Home, Compliance Functions, Shared UI | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:683` | 4. app | `.mx-cell` | `14px` | `var(--text-sm)` | Compliance Functions |  |
| Done (pass 1) | `web-files/cm-matrix.css:687` | 4. app | `.mx-groups-h` | `13.5px` | `var(--text-sm)` | Compliance Functions | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:688` | 4. app | `.mx-expand` | `13.5px` | `var(--text-sm)` | Compliance Functions | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:697` | 4. app | `.mx-group-t .t` | `16px` | `var(--text-base)` | Home, Compliance Functions, Header/footer, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:700` | 4. app | `.mx-mix span` | `11.5px` | `var(--text-sm)` | Compliance Functions | BELOW 14px body/table text; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:701` | 4. app | `.mx-group-n` | `19px` | `var(--text-md)` | Compliance Functions |  |
| Done (pass 1) | `web-files/cm-matrix.css:704` | 4. app | `.mx-statlink` | `13px` | `var(--text-sm)` | Compliance Functions | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:724` | 4. app | `.df-nav-h` | `12px` | `var(--text-xs)` | Later pages (not built yet) | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:726` | 4. app | `.df-nav-i` | `14px` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:734` | 4. app | `.df-sect h2` | `27px` | `var(--text-xl)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:735` | 4. app | `.df-sect p` | `16.5px` | `var(--text-base)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:737` | 4. app | `.df-lead` | `19px!important` | `var(--text-md) !important` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:742` | 4. app | `.df-stat .n` | `32px` | `var(--text-xl)` | Home, Compliance Functions, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:743` | 4. app | `.df-stat .l` | `13px` | `var(--text-sm)` | Compliance Functions, Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:747` | 4. app | `.df-why h3` | `16px` | `var(--text-base)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:748` | 4. app | `.df-why p` | `14.5px!important` | `var(--text-sm) !important` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:752` | 4. app | `.df-purpose p` | `21px` | `var(--text-lg)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:754` | 4. app | `.df-purpose-l>div` | `15px` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:755` | 4. app | `.df-purpose-l span` | `13px` | `var(--text-sm)` | Later pages (not built yet) | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:760` | 4. app | `.df-node .k` | `11.5px` | `var(--text-xs)` | Compliance Functions, Header/footer, Shared UI | label: 12px allowed; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:761` | 4. app | `.df-node .v` | `15.5px` | `var(--text-base)` | Home, Compliance Functions, Header/footer, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:762` | 4. app | `.df-node .d` | `13px` | `var(--text-sm)` | Home, Compliance Functions, Header/footer, Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:764` | 4. app | `.df-layers h4` | `14px` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:765` | 4. app | `.df-layers p` | `14px!important` | `var(--text-sm) !important` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:770` | 4. app | `.df-term dt` | `17px` | `var(--text-base)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:771` | 4. app | `.df-also` | `13px` | `var(--text-sm)` | Later pages (not built yet) | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:772` | 4. app | `.df-term dd` | `15.5px` | `var(--text-base)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:776` | 4. app | `.df-risk-r` | `14.5px` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:777` | 4. app | `.df-risk-r .p` | `11.5px` | `var(--text-xs)` | Home, Compliance Functions, Header/footer, Shared UI | label: 12px allowed; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:781` | 4. app | `.df-who h4` | `15px` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:782` | 4. app | `.df-who p` | `14.5px!important` | `var(--text-sm) !important` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:784` | 4. app | `.df-cta p` | `19px!important` | `var(--text-md) !important` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:794` | 5. detail | `.fd-crumb-in` | `12.5px` | `var(--text-xs)` | Later pages (not built yet) | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:795` | 5. detail | `.crumb-back,.crumb-link` | `12.5px` | `var(--text-xs)` | Later pages (not built yet) | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:801` | 5. detail | `.fd-head h1` | `clamp(24px,3vw,36px)` | `clamp(var(--text-lg), 3vw, var(--text-2xl))` | Later pages (not built yet) | fluid heading |
| Done (pass 1) | `web-files/cm-matrix.css:803` | 5. detail | `.fd-chip` | `11.5px` | `var(--text-xs)` | Later pages (not built yet) | label: 12px allowed; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:812` | 5. detail | `.fd-panel-t` | `13px` | `var(--text-xs)` | Later pages (not built yet) | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:822` | 5. detail | `.rail-t` | `11px` | `var(--text-xs)` | Shared UI | label: 12px allowed; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:824` | 5. detail | `.rail-kv dt` | `12px` | `var(--text-sm)` | Later pages (not built yet) | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:825` | 5. detail | `.rail-kv dd` | `12.5px` | `var(--text-sm)` | Later pages (not built yet) | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:828` | 5. detail | `.rail-rel` | `12.5px` | `var(--text-sm)` | Later pages (not built yet) | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:831` | 5. detail | `.fd-toast` | `13px` | `var(--text-sm)` | Later pages (not built yet) | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:835` | 5. detail | `.gc-lede` | `12px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:836` | 5. detail | `.gc-esc` | `12px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:842` | 5. detail | `.orole-t` | `11px` | `var(--text-xs)` | Shared UI | label: 12px allowed; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:843` | 5. detail | `.orole-n` | `11px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:844` | 5. detail | `.orole-note` | `11.5px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:847` | 5. detail | `.operson-n` | `13px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:848` | 5. detail | `.operson-t` | `11.5px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:849` | 5. detail | `.operson-b a` | `11.5px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:850` | 5. detail | `.osubpill` | `9.5px` | `var(--text-xs)` | Later pages (not built yet) | label: 12px allowed; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:854` | 5. detail | `.operson select.osub,.opick-r select.osub` | `11px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:855` | 5. detail | `.orm` | `12px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:857` | 5. detail | `.oempty` | `12px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:858` | 5. detail | `.oadd` | `11.5px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:863` | 5. detail | `.opick-s input` | `11.5px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:865` | 5. detail | `.opick-lbl` | `9.5px` | `var(--text-xs)` | Shared UI | label: 12px allowed; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:870` | 5. detail | `.opick-add` | `10px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:872` | 5. detail | `.opick-ad .sub` | `11.5px` | `var(--text-sm)` | Home, Compliance Functions, Shared UI | BELOW 14px body/table text; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:900` | 6. portal | `.cm-toast` | `13.5px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:935` | 7. extras | `.hdr-find` | `14px` | `var(--text-sm)` | Header/footer |  |
| Done (pass 1) | `web-files/cm-matrix.css:938` | 7. extras | `kbd` | `11px` | `var(--text-xs)` | All pages (element rule) | label: 12px allowed; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:943` | 7. extras | `.ftr-find` | `13px` | `var(--text-sm)` | Header/footer | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:970` | 7. extras | `.hm-more` | `14px` | `var(--text-sm)` | Home |  |
| Done (pass 1) | `web-files/cm-matrix.css:971` | 7. extras | `.hm-panel-h` | `12px` | `var(--text-xs)` | Home | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:982` | 7. extras | `.mx-table th` | `12.5px !important` | `var(--text-xs) !important` | Compliance Functions | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:998` | 7. extras | `.operson-n.linkish` | `13px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:1013` | 7. extras | `.dir-stats .stat .n` | `26px` | `var(--text-xl)` | Home, Compliance Functions, Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:1028` | 7. extras | `.et-t` | `12.5px` | `var(--text-sm)` | Later pages (not built yet) | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:1030` | 7. extras | `.et-chip` | `12px` | `var(--text-xs)` | Later pages (not built yet) | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:1044` | 7. extras | `.gt-fn` | `16px` | `var(--text-base)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:1049` | 7. extras | `.gt-n` | `12.5px` | `var(--text-sm)` | Later pages (not built yet) | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:1054` | 7. extras | `.gt-title` | `14px` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:1056` | 7. extras | `.gt-code` | `12.5px` | `var(--text-sm)` | Later pages (not built yet) | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:1057` | 7. extras | `.gt-target` | `12px` | `var(--text-sm)` | Later pages (not built yet) | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:1060` | 7. extras | `.gt-dl` | `14px` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:1061` | 7. extras | `.gt-dl dt` | `12px` | `var(--text-xs)` | Later pages (not built yet) | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:1069` | 7. extras | `.signals dt` | `14px` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:1073` | 7. extras | `ul.plain` | `13px` | `var(--text-sm)` | Later pages (not built yet) | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:1081` | 7. extras | `.fl-h` | `12px` | `var(--text-xs)` | Later pages (not built yet) | label: 12px allowed |
| Done (pass 1) | `web-files/cm-matrix.css:1087` | 7. extras | `.fl-dh h2` | `22px` | `var(--text-lg)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:1091` | 7. extras | `.fl-r` | `14px` | `var(--text-sm)` | Later pages (not built yet) |  |
| Done (pass 1) | `web-files/cm-matrix.css:1104` | 7. extras | `.pal-in input` | `17px` | `var(--text-base)` | Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:1106` | 7. extras | `.pal-h` | `11px` | `var(--text-xs)` | Shared UI | label: 12px allowed; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:1110` | 7. extras | `.pal-i b` | `14px` | `var(--text-sm)` | Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:1111` | 7. extras | `.pal-i small` | `12px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:1114` | 7. extras | `.pal-empty` | `14px` | `var(--text-sm)` | Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:1115` | 7. extras | `.pal-ft` | `12px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text |
| Allowed (relative exception) | `web-files/cm-matrix.css:1125` | 7. extras | `code` | `.88em` | `kept: .88em` | All pages (element rule) | relative or fluid value |
| Done (pass 1) | `web-files/cm-matrix.css:1151` | 7. extras | `.tier .orole-t` | `12px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:1160` | 7. extras | `.operson .operson-n.linkish, .operson .operson-n` | `13.5px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:1161` | 7. extras | `.operson-r` | `10px` | `var(--text-xs)` | Shared UI | label: 12px allowed; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:1163` | 7. extras | `.operson-u` | `11.5px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:1177` | 7. extras | `.rail-card.support .rail-t .orole-n` | `11px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:1180` | 7. extras | `.sup-people .operson-n.linkish, .sup-people .operson-n` | `12.5px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:1181` | 7. extras | `.sup-people .operson-t, .sup-people .operson-u, .sup-people .operson-b` | `11px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:1189` | 7. extras | `.gc-edit` | `11px` | `var(--text-xs)` | Shared UI | label: 12px allowed; below 12px |
| Done (pass 1) | `web-files/cm-matrix.css:1208` | 7. extras | `.own-rm` | `12px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:1286` | 7. extras | `.fd-links a` | `15px` | `var(--text-sm)` | Shared UI |  |
| Done (pass 1) | `web-files/cm-matrix.css:1287` | 7. extras | `.fd-links .sub` | `13px` | `var(--text-sm)` | Home, Compliance Functions, Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:1294` | 7. extras | `.lk-problem` | `13px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-matrix.css:1309` | 7. extras | `.sim-banner` | `14px` | `var(--text-sm)` | Shared UI |  |
| Done (pass 1) | `pages/functions/custom.css:52` |  | `@media (max-width: 700px)` `#cm-fn-rows .mx-td-owner .nm` | `12.5px` | `var(--text-sm)` | Compliance Functions | BELOW 14px body/table text |
| Done (pass 1) | `pages/functions/page-copy.html:168` | inline | `style attribute` | `11px` | `var(--text-xs)` | Compliance Functions | label: 12px allowed; below 12px |
| Done (pass 1) | `pages/home/custom.js:107` | inline | `style object` | `14px` | `var(--text-sm)` | Home | found while applying (written `${ { } }`) |
| Done (pass 1) | `web-files/cm-ui.js:91` | inline | `style object` | `Math.round(size * .38)` | `var(--text-xs), var(--text-sm) from 40px` | Shared UI | relative or fluid value |
| Done (pass 1) | `web-files/cm-ui.js:166` | inline | `style object` | `12.5px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-ui.js:441` | inline | `style object` | `13px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-ui.js:536` | inline | `style object` | `15px` | `var(--text-sm)` | Shared UI |  |
| Done (pass 1) | `web-files/cm-ui.js:758` | inline | `style object` | `13.5px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-ui.js:759` | inline | `style object` | `12px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-ui.js:760` | inline | `style object` | `12px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-ui.js:761` | inline | `style object` | `12px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-ui.js:762` | inline | `style object` | `12px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-ui.js:763` | inline | `style object` | `12px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text |
| Done (pass 1) | `web-files/cm-ui.js:1085` | inline | `style object` | `11px` | `var(--text-sm)` | Shared UI | BELOW 14px body/table text; below 12px |
| Done (pass 1) | `web-files/cm-ui.js:1292` | inline | `style object` | `14px` | `var(--text-sm)` | Shared UI |  |

## 2. Text below 14px (127)

Labels and eyebrows may stay at 12px (`--text-xs`). The rest is body or table text and goes up to 14px.

| Status | Where | Rule | Current | Kind | Proposed | Pages |
|---|---|---|---|---|---|---|
| Done (pass 1) | `web-files/cm-matrix.css:541` | `@media(max-width:900px)` `.calfn` | `9.5px` | **body/table text** | `var(--text-sm)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-filter .filter-clear` | `10px` | **body/table text** | `var(--text-sm)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:534` | `.calmore` | `10px` | **body/table text** | `var(--text-sm)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:870` | `.opick-add` | `10px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:532` | `.calfn` | `10.5px` | **body/table text** | `var(--text-sm)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:278` | `.util-role select` | `11px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:843` | `.orole-n` | `11px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:854` | `.operson select.osub,.opick-r select.osub` | `11px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-ui.js:1085` | `style object` | `11px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:1177` | `.rail-card.support .rail-t .orole-n` | `11px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:1181` | `.sup-people .operson-t, .sup-people .operson-u, .sup-people .operson-b` | `11px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:700` | `.mx-mix span` | `11.5px` | **body/table text** | `var(--text-sm)` | Compliance Functions |
| Done (pass 1) | `web-files/cm-matrix.css:844` | `.orole-note` | `11.5px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:848` | `.operson-t` | `11.5px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:849` | `.operson-b a` | `11.5px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:858` | `.oadd` | `11.5px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:863` | `.opick-s input` | `11.5px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:872` | `.opick-ad .sub` | `11.5px` | **body/table text** | `var(--text-sm)` | Home, Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:1163` | `.operson-u` | `11.5px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:370` | `.flagb` | `12px` | **body/table text** | `var(--text-sm)` | Home, Compliance Functions |
| Done (pass 1) | `web-files/cm-matrix.css:521` | `.calmo .sub` | `12px` | **body/table text** | `var(--text-sm)` | Home, Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:530` | `.cald` | `12px` | **body/table text** | `var(--text-sm)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:537` | `.caldetail-h .sub` | `12px` | **body/table text** | `var(--text-sm)` | Home, Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:553` | `.backbar .sub` | `12px` | **body/table text** | `var(--text-sm)` | Home, Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-ui.js:759` | `style object` | `12px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-ui.js:760` | `style object` | `12px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-ui.js:761` | `style object` | `12px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-ui.js:762` | `style object` | `12px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-ui.js:763` | `style object` | `12px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:824` | `.rail-kv dt` | `12px` | **body/table text** | `var(--text-sm)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:835` | `.gc-lede` | `12px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:836` | `.gc-esc` | `12px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:855` | `.orm` | `12px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:857` | `.oempty` | `12px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:1057` | `.gt-target` | `12px` | **body/table text** | `var(--text-sm)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:1111` | `.pal-i small` | `12px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:1115` | `.pal-ft` | `12px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:1151` | `.tier .orole-t` | `12px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:1208` | `.own-rm` | `12px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `pages/functions/custom.css:52` | `@media (max-width: 700px)` `#cm-fn-rows .mx-td-owner .nm` | `12.5px` | **body/table text** | `var(--text-sm)` | Compliance Functions |
| Done (pass 1) | `web-files/cm-ui.js:166` | `style object` | `12.5px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:545` | `.gccard .gc-lede` | `12.5px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:546` | `.gccard .gc-esc` | `12.5px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:551` | `.backbar button` | `12.5px` | **body/table text** | `var(--text-sm)` | Home, Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:825` | `.rail-kv dd` | `12.5px` | **body/table text** | `var(--text-sm)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:828` | `.rail-rel` | `12.5px` | **body/table text** | `var(--text-sm)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:1028` | `.et-t` | `12.5px` | **body/table text** | `var(--text-sm)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:1049` | `.gt-n` | `12.5px` | **body/table text** | `var(--text-sm)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:1056` | `.gt-code` | `12.5px` | **body/table text** | `var(--text-sm)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:1180` | `.sup-people .operson-n.linkish, .sup-people .operson-n` | `12.5px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:298` | `.mi .mi-sub` | `13px` | **body/table text** | `var(--text-sm)` | Header/footer |
| Done (pass 1) | `web-files/cm-matrix.css:348` | `.owner .ti` | `13px` | **body/table text** | `var(--text-sm)` | Home, Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-ui.js:441` | `style object` | `13px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:442` | `@media(max-width:560px)` `.bar` | `13px` | **body/table text** | `var(--text-sm)` | Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:480` | `.role a` | `13px` | **body/table text** | `var(--text-sm)` | Home, Compliance Functions, Header/footer, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:619` | `.dir-card .ti` | `13px` | **body/table text** | `var(--text-sm)` | Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:704` | `.mx-statlink` | `13px` | **body/table text** | `var(--text-sm)` | Compliance Functions |
| Done (pass 1) | `web-files/cm-matrix.css:743` | `.df-stat .l` | `13px` | **body/table text** | `var(--text-sm)` | Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:755` | `.df-purpose-l span` | `13px` | **body/table text** | `var(--text-sm)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:762` | `.df-node .d` | `13px` | **body/table text** | `var(--text-sm)` | Home, Compliance Functions, Header/footer, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:771` | `.df-also` | `13px` | **body/table text** | `var(--text-sm)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:831` | `.fd-toast` | `13px` | **body/table text** | `var(--text-sm)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:847` | `.operson-n` | `13px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:943` | `.ftr-find` | `13px` | **body/table text** | `var(--text-sm)` | Header/footer |
| Done (pass 1) | `web-files/cm-matrix.css:998` | `.operson-n.linkish` | `13px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:1073` | `ul.plain` | `13px` | **body/table text** | `var(--text-sm)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:1287` | `.fd-links .sub` | `13px` | **body/table text** | `var(--text-sm)` | Home, Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:1294` | `.lk-problem` | `13px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:601` | `.dir-who .ti` | `13.5px` | **body/table text** | `var(--text-sm)` | Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:606` | `.dir-role` | `13.5px` | **body/table text** | `var(--text-sm)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:612` | `.dir-end` | `13.5px` | **body/table text** | `var(--text-sm)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:657` | `.mx-clear` | `13.5px` | **body/table text** | `var(--text-sm)` | Compliance Functions |
| Done (pass 1) | `web-files/cm-matrix.css:677` | `.mx-subf` | `13.5px` | **body/table text** | `var(--text-sm)` | Compliance Functions |
| Done (pass 1) | `web-files/cm-matrix.css:687` | `.mx-groups-h` | `13.5px` | **body/table text** | `var(--text-sm)` | Compliance Functions |
| Done (pass 1) | `web-files/cm-matrix.css:688` | `.mx-expand` | `13.5px` | **body/table text** | `var(--text-sm)` | Compliance Functions |
| Done (pass 1) | `web-files/cm-ui.js:758` | `style object` | `13.5px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:900` | `.cm-toast` | `13.5px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:1160` | `.operson .operson-n.linkish, .operson .operson-n` | `13.5px` | **body/table text** | `var(--text-sm)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:850` | `.osubpill` | `9.5px` | label (uppercase) | `var(--text-xs)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:865` | `.opick-lbl` | `9.5px` | label (uppercase) | `var(--text-xs)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:1161` | `.operson-r` | `10px` | label (uppercase) | `var(--text-xs)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:523` | `.caldow` | `10.5px` | label (uppercase) | `var(--text-xs)` | Later pages (not built yet) |
| Done (pass 1) | `pages/functions/page-copy.html:168` | `style attribute` | `11px` | label (avatar initials) | `var(--text-xs)` | Compliance Functions |
| Done (pass 1) | `web-files/cm-matrix.css:277` | `.util-role` | `11px` | label (uppercase) | `var(--text-xs)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:287` | `.lockup .unit` | `11px` | label (uppercase) | `var(--text-xs)` | Home, Compliance Functions, Header/footer, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:560` | `.endlist` | `11px` | label (uppercase) | `var(--text-xs)` | Home, Compliance Functions |
| Done (pass 1) | `web-files/cm-matrix.css:656` | `.mx-chip span` | `11px` | label (label-like name) | `var(--text-xs)` | Compliance Functions |
| Done (pass 1) | `web-files/cm-matrix.css:676` | `.mx-sub-h` | `11px` | label (uppercase) | `var(--text-xs)` | Compliance Functions |
| Done (pass 1) | `web-files/cm-matrix.css:822` | `.rail-t` | `11px` | label (uppercase) | `var(--text-xs)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:842` | `.orole-t` | `11px` | label (uppercase) | `var(--text-xs)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:938` | `kbd` | `11px` | label (letter-spaced) | `var(--text-xs)` | All pages (element rule) |
| Done (pass 1) | `web-files/cm-matrix.css:1106` | `.pal-h` | `11px` | label (uppercase) | `var(--text-xs)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:1189` | `.gc-edit` | `11px` | label (letter-spaced) | `var(--text-xs)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:760` | `.df-node .k` | `11.5px` | label (uppercase) | `var(--text-xs)` | Compliance Functions, Header/footer, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:777` | `.df-risk-r .p` | `11.5px` | label (uppercase) | `var(--text-xs)` | Home, Compliance Functions, Header/footer, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:803` | `.fd-chip` | `11.5px` | label (label-like name) | `var(--text-xs)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:303` | `.dgrp` | `12px` | label (uppercase) | `var(--text-xs)` | Header/footer |
| Done (pass 1) | `web-files/cm-matrix.css:360` | `.risk` | `12px` | label (uppercase) | `var(--text-xs)` | Home, Compliance Functions, Header/footer, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:369` | `.gapbadge` | `12px` | label (label-like name) | `var(--text-xs)` | Home, Compliance Functions, Header/footer |
| Done (pass 1) | `web-files/cm-matrix.css:415` | `.role .rl` | `12px` | label (uppercase) | `var(--text-xs)` | Home, Compliance Functions, Header/footer, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:426` | `.flab` | `12px` | label (uppercase) | `var(--text-xs)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:474` | `.ftr .fh` | `12px` | label (uppercase) | `var(--text-xs)` | Header/footer |
| Done (pass 1) | `web-files/cm-matrix.css:667` | `.mx-rail-h` | `12px` | label (uppercase) | `var(--text-xs)` | Compliance Functions |
| Done (pass 1) | `web-files/cm-matrix.css:680` | `.mx-subf .n` | `12px` | label (label-like name) | `var(--text-xs)` | Home, Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:724` | `.df-nav-h` | `12px` | label (uppercase) | `var(--text-xs)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:971` | `.hm-panel-h` | `12px` | label (uppercase) | `var(--text-xs)` | Home |
| Done (pass 1) | `web-files/cm-matrix.css:1030` | `.et-chip` | `12px` | label (label-like name) | `var(--text-xs)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:1061` | `.gt-dl dt` | `12px` | label (uppercase) | `var(--text-xs)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:1081` | `.fl-h` | `12px` | label (uppercase) | `var(--text-xs)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:501` | `.hm-fl` | `12.5px` | label (uppercase) | `var(--text-xs)` | Home |
| Done (pass 1) | `web-files/cm-matrix.css:508` | `.hm-cm` | `12.5px` | label (uppercase) | `var(--text-xs)` | Home |
| Done (pass 1) | `web-files/cm-matrix.css:672` | `.mx-facet .n` | `12.5px` | label (label-like name) | `var(--text-xs)` | Home, Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:794` | `.fd-crumb-in` | `12.5px` | label (label-like name) | `var(--text-xs)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:795` | `.crumb-back,.crumb-link` | `12.5px` | label (label-like name) | `var(--text-xs)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:982` | `.mx-table th` | `12.5px !important` | label (label-like name) | `var(--text-xs) !important` | Compliance Functions |
| Done (pass 1) | `web-files/cm-matrix.css:313` | `.eyebrow` | `13px` | label (uppercase) | `var(--text-xs)` | Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:365` | `.pill` | `13px` | label (label-like name) | `var(--text-xs)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:368` | `.chip` | `13px` | label (label-like name) | `var(--text-xs)` | Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:410` | `.fldg>.lb` | `13px` | label (uppercase) | `var(--text-xs)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:430` | `.heat th` | `13px` | label (uppercase) | `var(--text-xs)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:435` | `@media(max-width:720px)` `.heat th.rw` | `13px` | label (label-like name) | `var(--text-xs)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:487` | `.hm-eyebrow` | `13px` | label (uppercase) | `var(--text-xs)` | Home |
| Done (pass 1) | `web-files/cm-matrix.css:511` | `.hm-attr` | `13px` | label (uppercase) | `var(--text-xs)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:572` | `.dir-filters label>span` | `13px` | label (uppercase) | `var(--text-xs)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:593` | `.dir-table th` | `13px` | label (uppercase) | `var(--text-xs)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:812` | `.fd-panel-t` | `13px` | label (uppercase) | `var(--text-xs)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:654` | `.mx-chip` | `13.5px` | label (label-like name) | `var(--text-sm)` | Compliance Functions |

## 3. Spacing (431)

| Status | Where | Section | Rule | Property | Current | Proposed | Pages | Note |
|---|---|---|---|---|---|---|---|---|
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `h1` | margin | `.67em 0` | `.67em? 0` | All pages (element rule) | em: relative, by hand |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `figure` | margin | `1em 40px` | `1em? var(--s-6)` | All pages (element rule) | em: relative, by hand |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.rule` | margin | `15px 0` | `var(--s-4) 0` | Home, Header/footer, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `h1` | margin-bottom | `32px` | `var(--s-6)` | All pages (element rule) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `h2` | margin-bottom | `24px` | `var(--s-5)` | All pages (element rule) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `h3` | margin-bottom | `16px` | `var(--s-4)` | All pages (element rule) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `ul+h2,ul+h3` | padding-top | `8px` | `var(--s-2)` | All pages (element rule) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `p+h2,p+h3` | padding-top | `8px` | `var(--s-2)` | All pages (element rule) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `ul` | padding-left | `2.25rem` | `var(--s-6)` | All pages (element rule) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `ul` | margin-top | `16px` | `var(--s-4)` | All pages (element rule) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `ul` | margin-bottom | `16px` | `var(--s-4)` | All pages (element rule) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `ul>li` | margin-bottom | `.75rem` | `var(--s-3)` | All pages (element rule) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `td,th` | padding | `16px` | `var(--s-4)` | All pages (element rule) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.table-sortable__table-header` | padding | `16px` | `var(--s-4)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.table-sortable__table-cell` | padding | `16px` | `var(--s-4)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.table-sortable__table-cell-header` | padding | `8px 16px` | `var(--s-2) var(--s-4)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.table-sortable__table-cell-content` | padding | `8px 16px` | `var(--s-2) var(--s-4)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.table-sortable__button-group` | padding | `16px` | `var(--s-4)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.table-sortable__mobile-button` | padding | `8px 16px` | `var(--s-2) var(--s-4)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.table-sortable__mobile-button:not(:last-child)` | margin-right | `8px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.table-sortable__mobile-button-group` | padding | `8px 16px` | `var(--s-2) var(--s-4)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.table-sortable__mobile-button-group` | margin-bottom | `8px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.margin` | margin | `16px !important` | `var(--s-4)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.margin-top` | margin-top | `16px !important` | `var(--s-4)` | Compliance Functions, Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.margin-left` | margin-left | `16px !important` | `var(--s-4)` | Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.padding` | padding | `16px !important` | `var(--s-4)` | Home, Compliance Functions, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.button` | padding | `8px 16px` | `var(--s-2) var(--s-4)` | Home, Compliance Functions, Header/footer, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `@media(min-width: 768px)` `.button` | padding | `8px 24px` | `var(--s-2) var(--s-5)` | Home, Compliance Functions, Header/footer, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.button-primary-outline-sm` | padding | `8px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.button-primary-sm` | padding | `8px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.button-secondary-outline-sm` | padding | `8px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.button-secondary-sm` | padding | `8px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.button-tertiary-sm` | padding | `8px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.select` | padding | `8px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.checkbox label` | padding-left | `24px` | `var(--s-5)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.button-filter .filter-clear` | padding | `5px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.nav li a` | padding | `1em` | `1em?` | Header/footer, Shared UI | em: relative, by hand |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.search` | margin | `8px 0` | `var(--s-2) 0` | Home, Compliance Functions, Header/footer, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.loading` | padding | `16px` | `var(--s-4)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.calendar` | padding | `36px 16px` | `var(--s-6) var(--s-4)` | Home, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `@media(min-width: 768px)` `.calendar` | padding | `40px` | `var(--s-6)` | Home, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `.information-banner__buttons>button` | margin-bottom | `16px` | `var(--s-4)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:241` | 3. dds | `@media(min-width: 768px)` `.information-banner__buttons>button` | margin-right | `16px` | `var(--s-4)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:260` | 4. app | `.button` | gap | `8px` | `var(--s-2)` | Home, Compliance Functions, Header/footer, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:261` | 4. app | `.button-sm` | padding | `4px 12px` | `var(--s-1) var(--s-3)` | Compliance Functions, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:263` | 4. app | `.button-danger-outline` | padding | `8px 24px` | `var(--s-2) var(--s-5)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:265` | 4. app | `.button-ghost` | padding | `8px 24px` | `var(--s-2) var(--s-5)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:277` | 4. app | `.util-role` | gap | `7px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:278` | 4. app | `.util-role select` | padding | `2px 4px` | `var(--s-1) var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:284` | 4. app | `.lockup` | gap | `14px` | `var(--s-3)` | Header/footer, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:289` | 4. app | `.cm-nav` | gap | `2px` | `var(--s-1)` | Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:290` | 4. app | `.navbtn` | gap | `7px` | `var(--s-2)` | Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:290` | 4. app | `.navbtn` | padding | `10px 14px` | `var(--s-2) var(--s-3)` | Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:295` | 4. app | `.mi` | gap | `10px` | `var(--s-2)` | Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:295` | 4. app | `.mi` | padding | `12px` | `var(--s-3)` | Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:296` | 4. app | `.mi svg` | margin-top | `3px` | `var(--s-1)` | Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:298` | 4. app | `.mi .mi-sub` | margin-top | `2px` | `var(--s-1)` | Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:301` | 4. app | `.hamb` | padding | `11px 13px` | `var(--s-3) var(--s-3)` | Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:304` | 4. app | `.di` | gap | `14px` | `var(--s-3)` | Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:304` | 4. app | `.di` | padding | `16px 2px` | `var(--s-4) var(--s-1)` | Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:307` | 4. app | `@media(max-width:1140px) and (min-width:901px)` `.navbtn` | padding | `8px 9px` | `var(--s-2) var(--s-2)` | Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:317` | 4. app | `.crumb` | gap | `8px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:346` | 4. app | `.owner` | gap | `10px` | `var(--s-2)` | Home, Compliance Functions, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:360` | 4. app | `.risk` | padding | `0 10px` | `0 var(--s-2)` | Home, Compliance Functions, Header/footer, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:365` | 4. app | `.pill` | gap | `6px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:365` | 4. app | `.pill` | padding | `4px 10px` | `var(--s-1) var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:368` | 4. app | `.chip` | gap | `6px` | `var(--s-1)` | Compliance Functions, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:368` | 4. app | `.chip` | padding | `4px 10px` | `var(--s-1) var(--s-2)` | Compliance Functions, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:369` | 4. app | `.gapbadge` | padding | `0 6px` | `0 var(--s-1)` | Home, Compliance Functions, Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:370` | 4. app | `.flagb` | gap | `5px` | `var(--s-1)` | Home, Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:370` | 4. app | `.flagb` | padding | `4px 8px` | `var(--s-1) var(--s-2)` | Home, Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:378` | 4. app | `.srch input` | padding | `12px 14px 12px 40px` | `var(--s-3) var(--s-3) var(--s-3) var(--s-6)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:380` | 4. app | `select.fs` | padding | `12px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:410` | 4. app | `.fldg>.lb` | gap | `10px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:418` | 4. app | `.kv` | gap | `8px var(--sp-3)` | `var(--s-2) var(--sp-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:421` | 4. app | `@media(max-width:560px)` `.kv` | gap | `2px 0` | `var(--s-1) 0` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:421` | 4. app | `@media(max-width:560px)` `.kv dd` | margin-bottom | `10px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:422` | 4. app | `input.ti,textarea.ti,select.ti` | padding | `11px 12px` | `var(--s-3) var(--s-3)` | Compliance Functions, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:426` | 4. app | `.flab` | margin-bottom | `6px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:430` | 4. app | `.heat th` | padding | `6px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:432` | 4. app | `.heat td` | padding | `14px 4px` | `var(--s-3) var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:435` | 4. app | `@media(max-width:720px)` `.heat td` | padding | `10px 2px` | `var(--s-2) var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:437` | 4. app | `.legend i` | margin-right | `7px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:438` | 4. app | `.bars` | gap | `10px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:447` | 4. app | `.tabs` | gap | `2px` | `var(--s-1)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:448` | 4. app | `.tab` | padding | `12px 18px` | `var(--s-3) var(--s-4)` | Compliance Functions, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:472` | 4. app | `.ftr a` | margin-bottom | `8px` | `var(--s-2)` | Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:476` | 4. app | `.home-hero .button-inverse-white` | padding | `8px 24px` | `var(--s-2) var(--s-5)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:490` | 4. app | `.hm-search` | gap | `10px` | `var(--s-2)` | Home |  |
| Pass 2 | `web-files/cm-matrix.css:490` | 4. app | `.hm-search` | padding | `6px 6px 6px 16px` | `var(--s-1) var(--s-1) var(--s-1) var(--s-4)` | Home |  |
| Pass 2 | `web-files/cm-matrix.css:491` | 4. app | `.hm-search input` | padding | `10px 0` | `var(--s-2) 0` | Home |  |
| Pass 2 | `web-files/cm-matrix.css:492` | 4. app | `.hm-search .button-primary` | padding | `8px 24px` | `var(--s-2) var(--s-5)` | Home, Compliance Functions, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:495` | 4. app | `.hm-link` | gap | `8px` | `var(--s-2)` | Home |  |
| Pass 2 | `web-files/cm-matrix.css:499` | 4. app | `.hm-fig` | gap | `2px` | `var(--s-1)` | Home |  |
| Pass 2 | `web-files/cm-matrix.css:504` | 4. app | `.hm-card` | gap | `8px` | `var(--s-2)` | Home |  |
| Pass 2 | `web-files/cm-matrix.css:508` | 4. app | `.hm-cm` | gap | `8px` | `var(--s-2)` | Home |  |
| Pass 2 | `web-files/cm-matrix.css:516` | 4. app | `@media(max-width:640px)` `.hm-search` | padding | `8px` | `var(--s-2)` | Home |  |
| Pass 2 | `web-files/cm-matrix.css:516` | 4. app | `@media(max-width:640px)` `.hm-search input` | padding-left | `8px` | `var(--s-2)` | Home |  |
| Pass 2 | `web-files/cm-matrix.css:519` | 4. app | `.calbar` | gap | `10px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:519` | 4. app | `.calbar` | margin-top | `14px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:520` | 4. app | `.calmo` | gap | `12px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:522` | 4. app | `.calgrid` | margin-top | `12px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:523` | 4. app | `.caldow` | padding | `8px 10px` | `var(--s-2) var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:524` | 4. app | `.calcell` | padding | `8px 8px 10px` | `var(--s-2) var(--s-2) var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:524` | 4. app | `.calcell` | gap | `3px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:530` | 4. app | `.cald` | padding | `1px 5px` | `1px var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:530` | 4. app | `.cald` | gap | `5px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:532` | 4. app | `.calfn` | padding | `2px 0 2px 5px` | `var(--s-1) 0 var(--s-1) var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:535` | 4. app | `.caldetail` | margin-top | `14px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:536` | 4. app | `.caldetail-h` | gap | `12px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:536` | 4. app | `.caldetail-h` | padding | `14px 16px` | `var(--s-3) var(--s-4)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:538` | 4. app | `.caldrow` | gap | `14px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:538` | 4. app | `.caldrow` | padding | `12px 16px` | `var(--s-3) var(--s-4)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:541` | 4. app | `@media(max-width:900px)` `.calcell` | padding | `6px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:544` | 4. app | `.gccard` | padding | `14px 15px 15px` | `var(--s-3) var(--s-4) var(--s-4)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:546` | 4. app | `.gccard .gc-esc` | margin-top | `12px` | `var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:546` | 4. app | `.gccard .gc-esc` | padding-top | `11px` | `var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:550` | 4. app | `.backbar .wrap` | gap | `12px` | `var(--s-3)` | Home, Compliance Functions, Header/footer, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:551` | 4. app | `.backbar button` | gap | `7px` | `var(--s-2)` | Home, Compliance Functions, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:560` | 4. app | `.endlist` | padding | `10px 12px` | `var(--s-2) var(--s-3)` | Home, Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:563` | 4. app | `.dlmini` | gap | `10px` | `var(--s-2)` | Home |  |
| Pass 2 | `web-files/cm-matrix.css:563` | 4. app | `.dlmini` | padding | `9px 0` | `var(--s-2) 0` | Home |  |
| Pass 2 | `web-files/cm-matrix.css:566` | 4. app | `.dlmini-fn` | margin-top | `2px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:571` | 4. app | `.dir-filters label` | gap | `6px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:575` | 4. app | `.dir-go` | padding | `0 22px` | `0 var(--s-5)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:584` | 4. app | `.dir-refine input` | padding | `10px 8px 10px 28px` | `var(--s-2) var(--s-2) var(--s-2) var(--s-5)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:586` | 4. app | `.dir-sort` | gap | `10px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:593` | 4. app | `.dir-table th` | padding | `12px 14px` | `var(--s-3) var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:594` | 4. app | `.dir-table td` | padding | `12px 14px` | `var(--s-3) var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:599` | 4. app | `.dir-who` | gap | `12px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:601` | 4. app | `.dir-who .ti` | margin-top | `2px` | `var(--s-1)` | Compliance Functions, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:606` | 4. app | `.dir-role` | gap | `7px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:612` | 4. app | `.dir-end` | padding | `14px 2px` | `var(--s-3) var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:615` | 4. app | `.dir-card` | gap | `6px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:615` | 4. app | `.dir-card` | padding | `20px 14px` | `var(--s-4) var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:618` | 4. app | `.dir-card .nm` | margin-top | `6px` | `var(--s-1)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:623` | 4. app | `.dir-rail-hd` | gap | `12px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:625` | 4. app | `.dir-rail-hd .ti` | margin | `4px 0 8px` | `var(--s-1) 0 var(--s-2)` | Compliance Functions, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:627` | 4. app | `.dir-sect h3` | margin-bottom | `12px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:628` | 4. app | `.dir-kv` | gap | `8px 14px` | `var(--s-2) var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:631` | 4. app | `.dir-port` | gap | `10px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:631` | 4. app | `.dir-port` | padding | `10px 12px` | `var(--s-2) var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:631` | 4. app | `.dir-port` | margin-bottom | `8px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:643` | 4. app | `.mx-lens button` | gap | `7px` | `var(--s-2)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:643` | 4. app | `.mx-lens button` | padding | `0 16px` | `0 var(--s-4)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:654` | 4. app | `.mx-chip` | gap | `8px` | `var(--s-2)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:654` | 4. app | `.mx-chip` | padding | `7px 12px` | `var(--s-2) var(--s-3)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:657` | 4. app | `.mx-clear` | padding | `7px 4px` | `var(--s-2) var(--s-1)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:659` | 4. app | `.mx-railtog` | gap | `8px` | `var(--s-2)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:659` | 4. app | `.mx-railtog` | padding | `0 14px` | `0 var(--s-3)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:667` | 4. app | `.mx-rail-h` | padding | `0 14px 8px` | `0 var(--s-3) var(--s-2)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:668` | 4. app | `.mx-facet` | gap | `10px` | `var(--s-2)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:668` | 4. app | `.mx-facet` | padding | `8px 14px 8px 11px` | `var(--s-2) var(--s-3) var(--s-2) var(--s-3)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:669` | 4. app | `.mx-facet>span:first-child` | gap | `8px` | `var(--s-2)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:675` | 4. app | `.mx-sub` | padding | `8px 0` | `var(--s-2) 0` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:676` | 4. app | `.mx-sub-h` | padding | `0 14px 4px 26px` | `0 var(--s-3) var(--s-1) var(--s-5)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:677` | 4. app | `.mx-subf` | gap | `10px` | `var(--s-2)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:677` | 4. app | `.mx-subf` | padding | `6px 14px 6px 26px` | `var(--s-1) var(--s-3) var(--s-1) var(--s-5)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:684` | 4. app | `.mx-rowmeta` | gap | `8px` | `var(--s-2)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:684` | 4. app | `.mx-rowmeta` | margin-top | `5px` | `var(--s-1)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:687` | 4. app | `.mx-groups-h` | padding | `12px 16px` | `var(--s-3) var(--s-4)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:691` | 4. app | `.mx-group-hd` | padding | `14px 16px 14px 13px` | `var(--s-3) var(--s-4) var(--s-3) var(--s-3)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:699` | 4. app | `.mx-mix` | gap | `3px` | `var(--s-1)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:700` | 4. app | `.mx-mix span` | padding | `0 4px` | `0 var(--s-1)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:702` | 4. app | `.mx-group-bd` | padding | `6px 16px 14px 68px` | `var(--s-1) var(--s-4) var(--s-3) var(--s-8)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:703` | 4. app | `@media(max-width:640px)` `.mx-group-bd` | padding-left | `16px` | `var(--s-4)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:704` | 4. app | `.mx-statlink` | margin | `8px 0 4px` | `var(--s-2) 0 var(--s-1)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:705` | 4. app | `.mx-grow` | gap | `10px` | `var(--s-2)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:705` | 4. app | `.mx-grow` | padding | `11px 0` | `var(--s-3) 0` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:712` | 4. app | `body.dens-compact .table-simple td` | padding | `9px 12px` | `var(--s-2) var(--s-3)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:713` | 4. app | `body.dens-compact .mx-group-hd` | padding-top | `9px` | `var(--s-2)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:713` | 4. app | `body.dens-compact .mx-group-hd` | padding-bottom | `9px` | `var(--s-2)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:714` | 4. app | `body.dens-compact .mx-grow` | padding | `8px 0` | `var(--s-2) 0` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:715` | 4. app | `body.dens-compact .mx-facet` | padding-top | `5px` | `var(--s-1)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:715` | 4. app | `body.dens-compact .mx-facet` | padding-bottom | `5px` | `var(--s-1)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:716` | 4. app | `body.dens-compact .mx-subf` | padding-top | `4px` | `var(--s-1)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:716` | 4. app | `body.dens-compact .mx-subf` | padding-bottom | `4px` | `var(--s-1)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:724` | 4. app | `.df-nav-h` | padding | `0 0 10px 14px` | `0 0 var(--s-2) var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:726` | 4. app | `.df-nav-i` | margin-left | `-2px` | `calc(-1 * var(--s-1))` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:726` | 4. app | `.df-nav-i` | padding | `8px 14px` | `var(--s-2) var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:729` | 4. app | `@media(max-width:940px)` `.df-nav-i` | padding | `8px 12px` | `var(--s-2) var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:741` | 4. app | `.df-stat` | padding | `18px 16px` | `var(--s-4) var(--s-4)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:741` | 4. app | `.df-stat` | gap | `4px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:746` | 4. app | `.df-why article` | padding | `18px` | `var(--s-4)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:747` | 4. app | `.df-why h3` | margin-bottom | `8px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:752` | 4. app | `.df-purpose p` | margin | `10px 0 var(--sp-4)` | `var(--s-2) 0 var(--sp-4)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:753` | 4. app | `.df-purpose-l` | gap | `12px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:754` | 4. app | `.df-purpose-l>div` | gap | `12px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:757` | 4. app | `.df-model` | gap | `12px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:758` | 4. app | `.df-node` | padding | `14px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:758` | 4. app | `.df-node` | gap | `5px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:764` | 4. app | `.df-layers h4` | margin-bottom | `6px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:770` | 4. app | `.df-term dt` | gap | `10px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:772` | 4. app | `.df-term dd` | margin | `7px 0 0` | `var(--s-2) 0 0` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:776` | 4. app | `.df-risk-r` | gap | `14px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:776` | 4. app | `.df-risk-r` | padding | `13px 14px` | `var(--s-3) var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:777` | 4. app | `.df-risk-r .p` | padding | `5px 8px` | `var(--s-1) var(--s-2)` | Home, Compliance Functions, Header/footer, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:780` | 4. app | `.df-who>div` | padding | `18px` | `var(--s-4)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:781` | 4. app | `.df-who h4` | margin-bottom | `7px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:794` | 5. detail | `.fd-crumb-in` | gap | `8px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:795` | 5. detail | `.crumb-back,.crumb-link` | gap | `6px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:799` | 5. detail | `.fd-step` | gap | `6px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:800` | 5. detail | `.fd-head` | padding | `30px 0 26px` | `var(--s-6) 0 var(--s-5)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:801` | 5. detail | `.fd-head h1` | margin | `8px 0 0` | `var(--s-2) 0 0` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:802` | 5. detail | `.fd-tags` | gap | `8px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:802` | 5. detail | `.fd-tags` | margin-top | `14px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:803` | 5. detail | `.fd-chip` | padding | `3px 9px` | `var(--s-1) var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:805` | 5. detail | `.fd-tags .gapbadge` | padding | `3px 9px` | `var(--s-1) var(--s-2)` | Home, Compliance Functions, Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:806` | 5. detail | `.fd-actions` | gap | `10px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:806` | 5. detail | `.fd-actions` | margin-top | `20px` | `var(--s-4)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:810` | 5. detail | `.fd-panel` | padding | `22px 0` | `var(--s-5) 0` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:812` | 5. detail | `.fd-panel-t` | gap | `8px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:812` | 5. detail | `.fd-panel-t` | margin-bottom | `12px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:813` | 5. detail | `.fd-panel-a` | gap | `10px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:813` | 5. detail | `.fd-panel-a` | margin-top | `14px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:814` | 5. detail | `.fd-body` | gap | `36px` | `var(--s-6)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:814` | 5. detail | `.fd-body` | padding-top | `28px` | `var(--s-5)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:814` | 5. detail | `.fd-body` | padding-bottom | `56px` | `var(--s-7)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:815` | 5. detail | `.fd-main` | padding | `26px 28px` | `var(--s-5) var(--s-5)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:816` | 5. detail | `.fd-flagnote` | margin-bottom | `20px` | `var(--s-4)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:817` | 5. detail | `.dlrow` | gap | `10px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:817` | 5. detail | `.dlrow` | padding | `9px 12px` | `var(--s-2) var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:817` | 5. detail | `.dlrow` | margin-bottom | `6px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:818` | 5. detail | `.gaprow` | padding | `10px 12px` | `var(--s-2) var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:818` | 5. detail | `.gaprow` | margin-bottom | `8px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:819` | 5. detail | `.fd-rail` | gap | `14px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:820` | 5. detail | `.rail-card` | padding | `16px 16px 18px` | `var(--s-4) var(--s-4) var(--s-4)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:822` | 5. detail | `.rail-t` | margin-bottom | `12px` | `var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:823` | 5. detail | `.rail-kv` | gap | `9px 12px` | `var(--s-2) var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:826` | 5. detail | `.rail-acts` | gap | `8px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:828` | 5. detail | `.rail-rel` | gap | `10px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:828` | 5. detail | `.rail-rel` | padding | `10px 0` | `var(--s-2) 0` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:831` | 5. detail | `.fd-toast` | gap | `9px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:831` | 5. detail | `.fd-toast` | padding | `12px 18px` | `var(--s-3) var(--s-4)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:833` | 5. detail | `@media(max-width:640px)` `.fd-main` | padding | `20px 18px` | `var(--s-4) var(--s-4)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:836` | 5. detail | `.gc-esc` | margin-top | `12px` | `var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:836` | 5. detail | `.gc-esc` | padding-top | `11px` | `var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:838` | 5. detail | `.fldg .lb .button` | margin-left | `10px` | `var(--s-2)` | Home, Compliance Functions, Header/footer, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:839` | 5. detail | `.ochain` | gap | `14px` | `var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:840` | 5. detail | `.orole` | padding | `0 0 10px` | `0 0 var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:841` | 5. detail | `.orole-h` | gap | `8px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:841` | 5. detail | `.orole-h` | padding | `12px 14px 8px` | `var(--s-3) var(--s-3) var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:844` | 5. detail | `.orole-note` | padding | `2px 14px 10px` | `var(--s-1) var(--s-3) var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:845` | 5. detail | `.operson` | gap | `10px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:845` | 5. detail | `.operson` | padding | `11px 14px` | `var(--s-3) var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:848` | 5. detail | `.operson-t` | margin-top | `2px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:849` | 5. detail | `.operson-b a` | margin-top | `3px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:850` | 5. detail | `.osubpill` | padding | `3px 7px` | `var(--s-1) var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:854` | 5. detail | `.operson select.osub,.opick-r select.osub` | padding | `0 6px` | `0 var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:857` | 5. detail | `.oempty` | padding | `12px 14px` | `var(--s-3) var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:858` | 5. detail | `.oadd` | margin | `10px 14px 0` | `var(--s-2) var(--s-3) 0` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:858` | 5. detail | `.oadd` | padding | `9px 10px` | `var(--s-2) var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:860` | 5. detail | `.opick` | margin | `10px 14px 0` | `var(--s-2) var(--s-3) 0` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:860` | 5. detail | `.opick` | padding | `10px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:861` | 5. detail | `.opick-r` | gap | `6px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:862` | 5. detail | `.opick-s` | gap | `7px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:862` | 5. detail | `.opick-s` | padding | `0 9px` | `0 var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:864` | 5. detail | `.opick-l,.opick-ad` | margin-top | `9px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:864` | 5. detail | `.opick-l,.opick-ad` | padding-top | `9px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:865` | 5. detail | `.opick-lbl` | margin-bottom | `6px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:866` | 5. detail | `.opick-row` | gap | `9px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:866` | 5. detail | `.opick-row` | padding | `7px 9px` | `var(--s-2) var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:866` | 5. detail | `.opick-row` | margin-bottom | `5px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:900` | 6. portal | `.cm-toast` | padding | `12px 18px` | `var(--s-3) var(--s-4)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:913` | 6. portal | `@media (max-width:700px)` `.util-in` | row-gap | `4px` | `var(--s-1)` | Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:919` | 6. portal | `@media (max-width:700px)` `.calbar` | row-gap | `8px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:935` | 7. extras | `.hdr-find` | gap | `8px` | `var(--s-2)` | Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:935` | 7. extras | `.hdr-find` | padding | `0 10px 0 12px` | `0 var(--s-2) 0 var(--s-3)` | Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:938` | 7. extras | `kbd` | padding | `1px 6px` | `1px var(--s-1)` | All pages (element rule) |  |
| Pass 2 | `web-files/cm-matrix.css:943` | 7. extras | `.ftr-find` | gap | `8px` | `var(--s-2)` | Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:943` | 7. extras | `.ftr-find` | margin-top | `16px` | `var(--s-4)` | Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:943` | 7. extras | `.ftr-find` | padding | `7px 12px` | `var(--s-2) var(--s-3)` | Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:952` | 7. extras | `.button-danger` | padding | `8px 24px` | `var(--s-2) var(--s-5)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:955` | 7. extras | `.button` | gap | `7px` | `var(--s-2)` | Home, Compliance Functions, Header/footer, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:971` | 7. extras | `.hm-panel-h` | margin-bottom | `6px` | `var(--s-1)` | Home |  |
| Pass 2 | `web-files/cm-matrix.css:975` | 7. extras | `.mx-rail-h` | gap | `8px` | `var(--s-2)` | Compliance Functions |  |
| Pass 2 | `web-files/cm-matrix.css:980` | 7. extras | `.mx-chips .count` | margin-right | `4px` | `var(--s-1)` | Compliance Functions, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:989` | 7. extras | `.rail-acts .button` | padding | `4px 12px` | `var(--s-1) var(--s-3)` | Home, Compliance Functions, Header/footer, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1002` | 7. extras | `.opick-ad .cm-spin` | margin | `0 auto 6px` | `0 auto var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1005` | 7. extras | `.vt` | gap | `4px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1006` | 7. extras | `.dl-acts` | margin | `14px 0 8px` | `var(--s-3) 0 var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1011` | 7. extras | `.dir-stats` | gap | `8px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1011` | 7. extras | `.dir-stats` | margin | `14px 0 4px` | `var(--s-3) 0 var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1012` | 7. extras | `.dir-stats .stat` | padding | `10px 12px` | `var(--s-2) var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1014` | 7. extras | `.dir-portlist` | margin-right | `-6px` | `calc(-1 * var(--s-1))` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1014` | 7. extras | `.dir-portlist` | padding-right | `6px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1020` | 7. extras | `.rs-row` | gap | `12px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1020` | 7. extras | `.rs-row` | padding | `10px 12px` | `var(--s-2) var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1023` | 7. extras | `.rs-row input` | margin-top | `3px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1028` | 7. extras | `.et-t` | margin-top | `4px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1032` | 7. extras | `.et-row` | margin-bottom | `6px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1043` | 7. extras | `.gt-head` | gap | `12px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1043` | 7. extras | `.gt-head` | padding | `14px 16px 12px` | `var(--s-3) var(--s-4) var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1047` | 7. extras | `.gt-head .sub` | margin-top | `3px` | `var(--s-1)` | Home, Compliance Functions, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1048` | 7. extras | `.gt-meta` | gap | `6px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1052` | 7. extras | `.gt-row` | gap | `6px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1052` | 7. extras | `.gt-row` | padding | `11px 16px` | `var(--s-3) var(--s-4)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1055` | 7. extras | `.gt-facts` | gap | `8px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1057` | 7. extras | `.gt-target` | padding | `2px 8px` | `var(--s-1) var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1058` | 7. extras | `.gt-foot` | gap | `12px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1058` | 7. extras | `.gt-foot` | padding | `10px 16px` | `var(--s-2) var(--s-4)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1060` | 7. extras | `.gt-dl` | gap | `8px 16px` | `var(--s-2) var(--s-4)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1061` | 7. extras | `.gt-dl dt` | padding-top | `2px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1063` | 7. extras | `@media (max-width: 480px)` `.gt-dl dd` | margin-bottom | `6px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1065` | 7. extras | `.heat td.z` | padding | `10px 2px` | `var(--s-2) var(--s-1)` | Compliance Functions, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1074` | 7. extras | `ul.plain li` | padding | `4px 0` | `var(--s-1) 0` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1078` | 7. extras | `.fl-split` | margin-top | `22px` | `var(--s-5)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1081` | 7. extras | `.fl-h` | padding | `12px 14px` | `var(--s-3) var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1085` | 7. extras | `.fl-detail` | padding | `18px 18px 6px` | `var(--s-4) var(--s-4) var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1086` | 7. extras | `.fl-dh` | gap | `12px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1086` | 7. extras | `.fl-dh` | padding-bottom | `14px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1086` | 7. extras | `.fl-dh` | margin-bottom | `4px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1087` | 7. extras | `.fl-dh h2` | margin | `4px 0 2px` | `var(--s-1) 0 var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1088` | 7. extras | `.fl-entry` | gap | `12px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1088` | 7. extras | `.fl-entry` | padding | `14px 0` | `var(--s-3) 0` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1090` | 7. extras | `.fl-entry.late` | padding-left | `10px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1091` | 7. extras | `.fl-r` | margin | `0 0 4px` | `0 0 var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1100` | 7. extras | `.pal-scrim` | padding | `10vh 16px 16px` | `10vh var(--s-4) var(--s-4)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1103` | 7. extras | `.pal-in` | gap | `10px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1103` | 7. extras | `.pal-in` | padding | `12px 16px` | `var(--s-3) var(--s-4)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1104` | 7. extras | `.pal-in input` | padding | `6px 0` | `var(--s-1) 0` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1105` | 7. extras | `.pal-list` | padding | `6px 0` | `var(--s-1) 0` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1106` | 7. extras | `.pal-h` | padding | `10px 16px 4px` | `var(--s-2) var(--s-4) var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1107` | 7. extras | `.pal-i` | gap | `12px` | `var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1107` | 7. extras | `.pal-i` | padding | `9px 16px` | `var(--s-2) var(--s-4)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1114` | 7. extras | `.pal-empty` | padding | `18px 16px` | `var(--s-4) var(--s-4)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1115` | 7. extras | `.pal-ft` | gap | `16px` | `var(--s-4)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1115` | 7. extras | `.pal-ft` | padding | `8px 16px` | `var(--s-2) var(--s-4)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1116` | 7. extras | `.pal-ft kbd` | margin-right | `3px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1130` | 7. extras | `@media (max-width: 700px)` `.fd-crumb-in` | padding-top | `8px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1130` | 7. extras | `@media (max-width: 700px)` `.fd-crumb-in` | padding-bottom | `8px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1130` | 7. extras | `@media (max-width: 700px)` `.fd-crumb-in` | row-gap | `6px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1132` | 7. extras | `@media (max-width: 700px)` `.util-in` | padding-top | `5px` | `var(--s-1)` | Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:1132` | 7. extras | `@media (max-width: 700px)` `.util-in` | padding-bottom | `5px` | `var(--s-1)` | Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:1132` | 7. extras | `@media (max-width: 700px)` `.util-in` | row-gap | `2px` | `var(--s-1)` | Header/footer |  |
| Pass 2 | `web-files/cm-matrix.css:1145` | 7. extras | `.orole.tier + .orole.tier` | margin-top | `22px` | `var(--s-5)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1148` | 7. extras | `.tier-h` | gap | `12px` | `var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1148` | 7. extras | `.tier-h` | padding | `14px 14px 14px 12px` | `var(--s-3) var(--s-3) var(--s-3) var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1150` | 7. extras | `.tier-ttl` | gap | `4px 10px` | `var(--s-1) var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1155` | 7. extras | `.tier .orole-note` | padding | `6px 0 0` | `var(--s-1) 0 0` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1156` | 7. extras | `.tier-people` | padding | `10px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1156` | 7. extras | `.tier-people` | gap | `10px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1158` | 7. extras | `.tier-people .operson` | padding | `12px 14px` | `var(--s-3) var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1158` | 7. extras | `.tier-people .operson` | gap | `10px 12px` | `var(--s-2) var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1161` | 7. extras | `.operson-r` | margin-top | `3px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1164` | 7. extras | `.operson-b a.operson-e` | margin-top | `4px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1166` | 7. extras | `.operson-m` | gap | `6px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1166` | 7. extras | `.operson-m` | padding-top | `8px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1167` | 7. extras | `.tier-people .oempty` | padding | `8px 4px` | `var(--s-2) var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1175` | 7. extras | `.rail-card.support` | padding | `13px 13px 14px` | `var(--s-3) var(--s-3) var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1176` | 7. extras | `.rail-card.support .rail-t` | margin-bottom | `6px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1178` | 7. extras | `.sup-people` | gap | `8px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1178` | 7. extras | `.sup-people` | margin-top | `10px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1179` | 7. extras | `.sup-people .operson` | padding | `9px 10px` | `var(--s-2) var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1179` | 7. extras | `.sup-people .operson` | gap | `8px 9px` | `var(--s-2) var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1182` | 7. extras | `.sup-people .oempty` | padding | `4px 0` | `var(--s-1) 0` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1184` | 7. extras | `.sup-save` | gap | `6px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1184` | 7. extras | `.sup-save` | margin-top | `10px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1188` | 7. extras | `.rail-card.gc .rail-t, .rail-card.support .rail-t` | gap | `8px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1189` | 7. extras | `.gc-edit` | gap | `5px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1189` | 7. extras | `.gc-edit` | padding | `3px 8px` | `var(--s-1) var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1191` | 7. extras | `.gc-pick` | margin-top | `12px` | `var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1193` | 7. extras | `.gc-rm` | margin-top | `8px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1198` | 7. extras | `.own-add` | gap | `10px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1200` | 7. extras | `.own-list` | margin-top | `12px` | `var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1201` | 7. extras | `.own-row` | gap | `10px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1201` | 7. extras | `.own-row` | padding | `9px 12px` | `var(--s-2) var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1208` | 7. extras | `.own-rm` | padding | `4px 12px !important` | `var(--s-1) var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1214` | 7. extras | `.rail-sep` | margin | `4px 0` | `var(--s-1) 0` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1226` | 7. extras | `.fd-cards` | gap | `8px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1249` | 7. extras | `.cal-split` | gap | `24px` | `var(--s-5)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1249` | 7. extras | `.cal-split` | margin-top | `14px` | `var(--s-3)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1253` | 7. extras | `.cal-side .caldetail-h` | row-gap | `4px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1276` | 7. extras | `@media (min-width: 901px)` `.calgrid` | margin-bottom | `4px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1281` | 7. extras | `.dl-all` | gap | `4px` | `var(--s-1)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1284` | 7. extras | `.fd-links` | gap | `6px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1285` | 7. extras | `.fd-links li` | gap | `4px 10px` | `var(--s-1) var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1288` | 7. extras | `.lk-edit` | gap | `10px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1288` | 7. extras | `.lk-edit` | margin-top | `10px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1289` | 7. extras | `.lk-row` | padding | `10px 12px` | `var(--s-2) var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1291` | 7. extras | `.lk-fields` | gap | `10px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1293` | 7. extras | `.lk-acts` | gap | `6px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1293` | 7. extras | `.lk-acts` | margin-top | `8px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1294` | 7. extras | `.lk-problem` | margin | `6px 0 0` | `var(--s-1) 0 0` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1297` | 7. extras | `.dl-addbar` | margin-bottom | `10px` | `var(--s-2)` | Later pages (not built yet) |  |
| Pass 2 | `web-files/cm-matrix.css:1301` | 7. extras | `.dle` | gap | `12px` | `var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1302` | 7. extras | `.dle .frow` | gap | `12px` | `var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1310` | 7. extras | `.sim-banner .wrap` | gap | `8px` | `var(--s-2)` | Home, Compliance Functions, Header/footer, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1310` | 7. extras | `.sim-banner .wrap` | padding-top | `9px` | `var(--s-2)` | Home, Compliance Functions, Header/footer, Shared UI |  |
| Pass 2 | `web-files/cm-matrix.css:1310` | 7. extras | `.sim-banner .wrap` | padding-bottom | `9px` | `var(--s-2)` | Home, Compliance Functions, Header/footer, Shared UI |  |
| Pass 2 | `pages/home/custom.js:101` | inline | `style object` | padding | `16px` | `var(--s-4)` | Home | found while applying (written `${ { } }`) |
| Pass 2 | `pages/home/custom.js:114` | inline | `style object` | margin-top | `14px` | `var(--s-3)` | Home | found while applying (written `${ { } }`) |
| Pass 2 | `web-files/cm-ui.js:166` | inline | `style object` | margin-top | `4px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:419` | inline | `style object` | margin-bottom | `14px` | `var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:441` | inline | `style object` | padding | `2px 10px` | `var(--s-1) var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:710` | inline | `style object` | gap | `6px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:715` | inline | `style object` | margin-bottom | `10px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:755` | inline | `style object` | gap | `10px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:755` | inline | `style object` | margin-top | `12px` | `var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:759` | inline | `style object` | margin-top | `3px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:760` | inline | `style object` | margin-top | `2px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:761` | inline | `style object` | margin-top | `2px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:762` | inline | `style object` | margin-top | `5px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:763` | inline | `style object` | margin-top | `3px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:900` | inline | `style object` | gap | `6px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:924` | inline | `style object` | margin-top | `8px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:982` | inline | `style object` | margin-top | `6px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:1056` | inline | `style object` | padding | `14px` | `var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:1056` | inline | `style object` | margin-bottom | `18px` | `var(--s-4)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:1069` | inline | `style object` | margin-top | `8px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:1074` | inline | `style object` | padding | `12px 14px` | `var(--s-3) var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:1074` | inline | `style object` | margin-bottom | `8px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:1075` | inline | `style object` | gap | `10px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:1080` | inline | `style object` | gap | `6px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:1080` | inline | `style object` | margin-top | `10px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:1083` | inline | `style object` | gap | `6px` | `var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:1112` | inline | `style object` | padding | `48px 24px` | `var(--s-7) var(--s-5)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:1114` | inline | `style object` | margin-top | `12px` | `var(--s-3)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:1115` | inline | `style object` | margin | `6px 0 8px` | `var(--s-1) 0 var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:1119` | inline | `style object` | gap | `8px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:1119` | inline | `style object` | margin-top | `18px` | `var(--s-4)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:1268` | inline | `style object` | padding-top | `60px` | `var(--s-8)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:1268` | inline | `style object` | padding-bottom | `80px` | `var(--s-8)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:1270` | inline | `style object` | margin | `16px 0 6px` | `var(--s-4) 0 var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:1287` | inline | `style object` | padding-top | `48px` | `var(--s-7)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:1287` | inline | `style object` | padding-bottom | `80px` | `var(--s-8)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:1288` | inline | `style object` | padding | `36px 28px` | `var(--s-6) var(--s-5)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:1290` | inline | `style object` | margin | `12px 0 6px` | `var(--s-3) 0 var(--s-1)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:1292` | inline | `style object` | margin | `12px 0 0 18px` | `var(--s-3) 0 0 var(--s-4)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:1293` | inline | `style object` | gap | `8px` | `var(--s-2)` | Shared UI |  |
| Pass 2 | `web-files/cm-ui.js:1293` | inline | `style object` | margin-top | `18px` | `var(--s-4)` | Shared UI |  |

## 4. Colors written as literals (185)

All are in section 3, the DDS snapshot. The app, detail, portal, extras and pages sections already use tokens. 149 match an existing token exactly; the other 36 use new tokens (`--dds-gray-10` to `--dds-gray-70`, `--dds-highlight`) with the same values, added to section 2. Nothing changes on screen.

| Status | Where | Rule | Property | Current | Proposed | Pages |
|---|---|---|---|---|---|---|
| Done (pass 1) | `web-files/cm-matrix.css:241` | `mark` | background-color | `#ff0` | `var(--dds-highlight)` | All pages (element rule) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `mark` | color | `#000` | `var(--su-black)` | All pages (element rule) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `body` | color | `#000e54` | `var(--su-blue)` | All pages (element rule) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `body` | background-color | `#f7f7f8` | `var(--page)` | All pages (element rule) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `a` | color | `#000e54` | `var(--su-blue)` | All pages (element rule) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `a:hover` | color | `#d74100` | `var(--su-orange-dark)` | All pages (element rule) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `a:active` | color | `#d74100` | `var(--su-orange-dark)` | All pages (element rule) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `a:focus` | color | `#fff !important` | `var(--su-white) !important` | All pages (element rule) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `a:focus` | background | `#d74100` | `var(--su-orange-dark)` | All pages (element rule) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.rule` | border-bottom | `1px solid #a9adb3` | `1px solid var(--dds-gray-60)` | Home, Header/footer, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `h1>a,h2>a,h3>a` | color | `#d74100` | `var(--su-orange-dark)` | All pages (element rule) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `h1>a:hover,h1>a:active,h2>a:hover,h2>a:active,h3>a:hover,h3>a:active` | color | `#000e54` | `var(--su-blue)` | All pages (element rule) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `tr` | border-bottom | `1px solid #a9adb3` | `1px solid var(--dds-gray-60)` | All pages (element rule) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-simple>thead` | border-bottom | `2px solid #a9adb3` | `2px solid var(--dds-gray-60)` | Compliance Functions |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `@media only screen and (max-width: 760px),(min-device-width: 768px)and (max-device-width: 1024px)` `.table-simple>tbody>tr:first-child` | border-top | `1px solid #a9adb3` | `1px solid var(--dds-gray-60)` | Compliance Functions |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-striped>thead` | background-color | `#f7f7f8` | `var(--page)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-striped>thead` | border-top | `1px solid #a9adb3` | `1px solid var(--dds-gray-60)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-striped>thead` | border-bottom | `2px solid #a9adb3` | `2px solid var(--dds-gray-60)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `@media only screen and (max-width: 760px),(min-device-width: 768px)and (max-device-width: 1024px)` `.table-striped>tbody>tr:first-child` | border-top | `1px solid #a9adb3` | `1px solid var(--dds-gray-60)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-striped>tbody>tr:nth-child(even)` | background-color | `#f7f7f8` | `var(--page)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-multi-level>thead` | background-color | `#f7f7f8` | `var(--page)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-multi-level>thead>tr>th` | border-top | `1px solid #a9a9a9` | `1px solid var(--dds-gray-70)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-multi-level>thead>tr>th` | border-bottom | `1px solid #a9a9a9` | `1px solid var(--dds-gray-70)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-multi-level>thead>tr>th:not(:last-child)` | border-right | `1px solid #a9a9a9` | `1px solid var(--dds-gray-70)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-multi-level>thead>tr>td` | background-color | `#f7f7f8` | `var(--page)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-multi-level>thead>tr>td` | border-right | `1px solid #a9a9a9` | `1px solid var(--dds-gray-70)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-multi-level>thead>tr>td` | border-top | `1px solid #a9a9a9` | `1px solid var(--dds-gray-70)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-multi-level>thead>tr>td` | border-bottom | `1px solid #a9a9a9` | `1px solid var(--dds-gray-70)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-multi-level>tbody>tr>th` | background-color | `#e2e4e6` | `var(--dds-gray-30)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-multi-level>tbody>tr>td:not(:last-child)` | border-right | `1px solid #a9a9a9` | `1px solid var(--dds-gray-70)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-multi-level .column-fill` | background-color | `#e2e4e6` | `var(--dds-gray-30)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-multi-level .column-header` | background-color | `#f7f7f8` | `var(--page)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-multi-level .column-header` | border-right | `1px solid #a9a9a9` | `1px solid var(--dds-gray-70)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-multi-level .column-span` | background-color | `#e2e4e6` | `var(--dds-gray-30)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-sortable` | background | `#fff` | `var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-sortable__table-header` | border-bottom | `2px solid #a9adb3` | `2px solid var(--dds-gray-60)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-sortable__table-row` | border-bottom | `1px solid #a9adb3` | `1px solid var(--dds-gray-60)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `@media only screen and (max-width: 1366px)` `.table-sortable__table-row` | border-bottom | `1px solid #a9adb3` | `1px solid var(--dds-gray-60)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-sortable__table-row:hover` | background | `#e6e7ee` | `var(--dds-gray-20)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-sortable__sort-button:hover` | color | `#d74100` | `var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-sortable__sort-button:focus` | outline | `2px solid #d74100` | `2px solid var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-sortable__sort-button.sorted` | color | `#d74100` | `var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-sortable__edit-button:hover` | color | `#d74100` | `var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-sortable__edit-button:focus` | outline | `2px solid #d74100` | `2px solid var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-sortable__mobile-button` | border | `2px solid #000e54` | `2px solid var(--su-blue)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-sortable__mobile-button` | color | `#000e54` | `var(--su-blue)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-sortable__mobile-button:hover,.table-sortable__mobile-button:ac` | background-color | `#000e54` | `var(--su-blue)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-sortable__mobile-button:hover,.table-sortable__mobile-button:ac` | border | `2px solid #000e54` | `2px solid var(--su-blue)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-sortable__mobile-button:hover,.table-sortable__mobile-button:ac` | color | `#fff` | `var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-sortable__mobile-button:focus` | box-shadow | `0px 0px 0px 4px #000e54` | `0px 0px 0px 4px var(--su-blue)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-sortable__mobile-button:focus` | outline | `1px solid #fff` | `1px solid var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-sortable__mobile-button-edit` | background | `#d74100` | `var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-sortable__mobile-button-edit` | color | `#fff` | `var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-sortable__mobile-button-edit` | border | `2px solid #d74100` | `2px solid var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-sortable__mobile-button-edit:hover,.table-sortable__mobile-butt` | background-color | `#707780` | `var(--su-gray-mid)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-sortable__mobile-button-edit:hover,.table-sortable__mobile-butt` | border | `2px solid #707780` | `2px solid var(--su-gray-mid)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-sortable__mobile-button-edit:focus` | box-shadow | `0px 0px 0px 4px #d74100` | `0px 0px 0px 4px var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.table-sortable__mobile-button-edit:focus` | outline | `1px solid #fff` | `1px solid var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.border` | border | `1px solid #a9adb3` | `1px solid var(--dds-gray-60)` | Home |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `button:disabled` | background | `#e2e4e6` | `var(--dds-gray-30)` | All pages (element rule) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `button:disabled` | color | `#b8bbc0` | `var(--dds-gray-50)` | All pages (element rule) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `button:disabled` | border | `2px solid #e2e4e6` | `2px solid var(--dds-gray-30)` | All pages (element rule) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `button:disabled:hover` | background | `#e2e4e6` | `var(--dds-gray-30)` | All pages (element rule) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `button:disabled:hover` | color | `#b8bbc0` | `var(--dds-gray-50)` | All pages (element rule) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `button:disabled:hover` | border | `2px solid #e2e4e6` | `2px solid var(--dds-gray-30)` | All pages (element rule) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button` | border | `2px solid #707780` | `2px solid var(--su-gray-mid)` | Home, Compliance Functions, Header/footer, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button` | background-color | `#707780` | `var(--su-gray-mid)` | Home, Compliance Functions, Header/footer, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button` | color | `#fff` | `var(--su-white)` | Home, Compliance Functions, Header/footer, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button:hover,.button:active` | background | `#404040` | `var(--su-gray-dark)` | Home, Compliance Functions, Header/footer, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button:hover,.button:active` | border | `2px solid #404040` | `2px solid var(--su-gray-dark)` | Home, Compliance Functions, Header/footer, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button:hover,.button:active` | color | `#fff` | `var(--su-white)` | Home, Compliance Functions, Header/footer, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button:focus` | box-shadow | `0px 0px 0px 4px #707780` | `0px 0px 0px 4px var(--su-gray-mid)` | Home, Compliance Functions, Header/footer, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button:focus` | outline | `1px solid #fff` | `1px solid var(--su-white)` | Home, Compliance Functions, Header/footer, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary` | background-color | `#d74100` | `var(--su-orange-dark)` | Home, Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary` | border | `2px solid #d74100` | `2px solid var(--su-orange-dark)` | Home, Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary:hover,.button-primary:active` | background-color | `#707780` | `var(--su-gray-mid)` | Home, Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary:hover,.button-primary:active` | border | `2px solid #707780` | `2px solid var(--su-gray-mid)` | Home, Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary:focus` | box-shadow | `0px 0px 0px 4px #d74100` | `0px 0px 0px 4px var(--su-orange-dark)` | Home, Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary:focus` | outline | `1px solid #fff` | `1px solid var(--su-white)` | Home, Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary-outline` | color | `#d74100` | `var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary-outline` | border | `2px solid #d74100` | `2px solid var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary-outline:hover,.button-primary-outline:active` | background-color | `#d74100` | `var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary-outline:hover,.button-primary-outline:active` | border | `2px solid #d74100` | `2px solid var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary-outline:hover,.button-primary-outline:active` | color | `#fff` | `var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary-outline:focus` | box-shadow | `0px 0px 0px 4px #d74100` | `0px 0px 0px 4px var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary-outline:focus` | outline | `1px solid #fff` | `1px solid var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary-outline-sm` | color | `#d74100` | `var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary-outline-sm` | border | `1px solid #d74100` | `1px solid var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary-outline-sm:hover,.button-primary-outline-sm:active` | background-color | `#d74100` | `var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary-outline-sm:hover,.button-primary-outline-sm:active` | border | `2px solid #d74100` | `2px solid var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary-outline-sm:hover,.button-primary-outline-sm:active` | color | `#fff` | `var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary-outline-sm:focus` | box-shadow | `0px 0px 0px 4px #d74100` | `0px 0px 0px 4px var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary-outline-sm:focus` | outline | `1px solid #fff` | `1px solid var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary-sm` | background-color | `#d74100` | `var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary-sm` | border | `2px solid #d74100` | `2px solid var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary-sm:hover,.button-primary-sm:active` | background-color | `#707780` | `var(--su-gray-mid)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary-sm:hover,.button-primary-sm:active` | border | `2px solid #707780` | `2px solid var(--su-gray-mid)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary-sm:focus` | box-shadow | `0px 0px 0px 4px #d74100` | `0px 0px 0px 4px var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-primary-sm:focus` | outline | `1px solid #fff` | `1px solid var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary` | background-color | `#000e54` | `var(--su-blue)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary` | border | `2px solid #000e54` | `2px solid var(--su-blue)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary:hover,.button-secondary:active` | background-color | `#203299` | `var(--su-blue-medium)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary:hover,.button-secondary:active` | border | `2px solid #203299` | `2px solid var(--su-blue-medium)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary:focus` | box-shadow | `0px 0px 0px 4px #000e54` | `0px 0px 0px 4px var(--su-blue)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary:focus` | outline | `1px solid #fff` | `1px solid var(--su-white)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary-outline` | color | `#000e54` | `var(--su-blue)` | Home, Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary-outline` | border | `2px solid #000e54` | `2px solid var(--su-blue)` | Home, Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary-outline:hover,.button-secondary-outline:active` | background-color | `#000e54` | `var(--su-blue)` | Home, Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary-outline:hover,.button-secondary-outline:active` | border | `2px solid #000e54` | `2px solid var(--su-blue)` | Home, Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary-outline:hover,.button-secondary-outline:active` | color | `#fff` | `var(--su-white)` | Home, Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary-outline:focus` | box-shadow | `0px 0px 0px 4px #000e54` | `0px 0px 0px 4px var(--su-blue)` | Home, Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary-outline:focus` | outline | `1px solid #fff` | `1px solid var(--su-white)` | Home, Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary-outline-sm` | color | `#000e54` | `var(--su-blue)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary-outline-sm` | border | `1px solid #000e54` | `1px solid var(--su-blue)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary-outline-sm:hover,.button-secondary-outline-sm:active` | background-color | `#000e54` | `var(--su-blue)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary-outline-sm:hover,.button-secondary-outline-sm:active` | border | `2px solid #000e54` | `2px solid var(--su-blue)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary-outline-sm:hover,.button-secondary-outline-sm:active` | color | `#fff` | `var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary-outline-sm:focus` | box-shadow | `0px 0px 0px 4px #000e54` | `0px 0px 0px 4px var(--su-blue)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary-outline-sm:focus` | outline | `1px solid #fff` | `1px solid var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary-sm` | color | `#000e54` | `var(--su-blue)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary-sm` | border | `2px solid #000e54` | `2px solid var(--su-blue)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary-sm:hover,.button-secondary-sm:active` | background-color | `#000e54` | `var(--su-blue)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary-sm:hover,.button-secondary-sm:active` | border | `2px solid #000e54` | `2px solid var(--su-blue)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary-sm:hover,.button-secondary-sm:active` | color | `#fff` | `var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary-sm:focus` | box-shadow | `0px 0px 0px 4px #000e54` | `0px 0px 0px 4px var(--su-blue)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-secondary-sm:focus` | outline | `1px solid #fff` | `1px solid var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-tertiary` | background-color | `#707780` | `var(--su-gray-mid)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-tertiary` | border | `2px solid #707780` | `2px solid var(--su-gray-mid)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-tertiary:focus` | box-shadow | `0px 0px 0px 4px #707780` | `0px 0px 0px 4px var(--su-gray-mid)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-tertiary:focus` | outline | `1px solid #fff` | `1px solid var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-tertiary-outline` | color | `#707780` | `var(--su-gray-mid)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-tertiary-outline` | border | `2px solid #707780` | `2px solid var(--su-gray-mid)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-tertiary-outline:hover,.button-tertiary-outline:active` | background-color | `#707780` | `var(--su-gray-mid)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-tertiary-outline:hover,.button-tertiary-outline:active` | border | `2px solid #707780` | `2px solid var(--su-gray-mid)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-tertiary-outline:hover,.button-tertiary-outline:active` | color | `#fff` | `var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-inverse-white` | border | `2px solid #fff` | `2px solid var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-inverse-white:hover,.button-inverse-white:active` | background | `#fff` | `var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-inverse-white:hover,.button-inverse-white:active` | border | `2px solid #fff` | `2px solid var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-inverse-white:hover,.button-inverse-white:active` | color | `#000e54` | `var(--su-blue)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-inverse-white:focus` | box-shadow | `0px 0px 0px 4px #d74100` | `0px 0px 0px 4px var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-inverse-white:focus` | outline | `1px solid #fff` | `1px solid var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-inverse-white:focus` | background | `#fff` | `var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-inverse-white:focus` | color | `#000e54 !important` | `var(--su-blue) !important` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-inverse-orange` | border | `2px solid #ff8e00` | `2px solid var(--su-orange-light)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-inverse-orange` | color | `#ff8e00` | `var(--su-orange-light)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-inverse-orange:hover,.button-inverse-orange:active` | border | `2px solid #ff8e00` | `2px solid var(--su-orange-light)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-inverse-orange:hover,.button-inverse-orange:active` | background | `#ff8e00` | `var(--su-orange-light)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-inverse-orange:hover,.button-inverse-orange:active` | color | `#000e54` | `var(--su-blue)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-inverse-orange:focus` | box-shadow | `0px 0px 0px 4px #d74100` | `0px 0px 0px 4px var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-inverse-orange:focus` | outline | `1px solid #fff` | `1px solid var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-inverse-orange:focus` | color | `#000e54 !important` | `var(--su-blue) !important` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-inverse-orange:focus` | background | `#ff8e00` | `var(--su-orange-light)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-inverse-orange:focus` | border | `2px solid #ff8e00` | `2px solid var(--su-orange-light)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-transparent` | color | `#000e54` | `var(--su-blue)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-transparent:hover,.button-transparent:active` | color | `#d74100` | `var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-transparent:focus` | outline | `2px solid #d74100` | `2px solid var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `a.button-primary:hover,a.button-secondary:hover` | color | `#fff` | `var(--su-white)` | Home, Compliance Functions, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.select` | border | `1px solid #a9adb3` | `1px solid var(--dds-gray-60)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.select` | background | `#fff` | `var(--su-white)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.select:focus-within` | outline | `2px solid #d74100` | `2px solid var(--su-orange-dark)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.select::before` | color | `#000e54` | `var(--su-blue)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.select::after` | background-color | `#fff` | `var(--su-white)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.checkbox input[type=checkbox]:checked~label::before` | background-color | `#d74100` | `var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.checkbox input[type=checkbox]:checked~label::before` | border | `1px solid #d74100` | `1px solid var(--su-orange-dark)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.checkbox input[type=checkbox]:focus+label::before` | outline | `#d74100 solid 2px` | `var(--su-orange-dark) solid 2px` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.checkbox input[type=checkbox]:focus+label::before` | border | `1px solid #fff` | `1px solid var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.checkbox label::before` | border | `1px solid #c6c9cc` | `1px solid var(--dds-gray-40)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.checkbox label::before` | background-color | `#c6c9cc` | `var(--dds-gray-40)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.checkbox label::after` | border-left | `2px solid #fff` | `2px solid var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.checkbox label::after` | border-bottom | `2px solid #fff` | `2px solid var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `::-webkit-input-placeholder` | color | `#707780` | `var(--su-gray-mid)` | All pages (element rule) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `::-moz-placeholder` | color | `#707780` | `var(--su-gray-mid)` | All pages (element rule) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.card` | background | `#fff` | `var(--su-white)` | Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-tag` | background | `#000e54` | `var(--su-blue)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-tag` | color | `#fff` | `var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-tag` | border | `2px solid #000e54` | `2px solid var(--su-blue)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-filter` | background | `#e6e8ea` | `var(--dds-gray-10)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-filter` | color | `#000e54` | `var(--su-blue)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-filter` | border | `2px solid #e6e8ea` | `2px solid var(--dds-gray-10)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-filter .filter-clear` | background | `#000e54` | `var(--su-blue)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.button-filter .filter-clear` | color | `#fff` | `var(--su-white)` | Later pages (not built yet) |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.search` | border | `1px solid #a9adb3` | `1px solid var(--dds-gray-60)` | Home, Compliance Functions, Header/footer, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.search:focus-within` | outline | `1px solid #d74100` | `1px solid var(--su-orange-dark)` | Home, Compliance Functions, Header/footer, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.search:focus-within` | border | `1px solid #d74100` | `1px solid var(--su-orange-dark)` | Home, Compliance Functions, Header/footer, Shared UI |
| Done (pass 1) | `web-files/cm-matrix.css:241` | `.calendar` | background | `#fff` | `var(--su-white)` | Home, Shared UI |
