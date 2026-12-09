# Design token audit: font sizes, spacing, colors

Preview site only. Made before any change; each row's Status says what has been applied. "Where" is the line before the change. "Pages" says where the rule shows today: Home, Compliance Functions, Header/footer (every page), Shared UI (dialogs, quick search, the page shell in cm-ui.js, any page), All pages (an element rule such as `body` or `h2`), or Later pages (a screen not built as a page yet). Section is the part of cm-matrix.css (3 dds, 4 app, 5 detail, 6 portal, 7 extras, 8 pages) or "inline" for a style written in a page file or cm-ui.js.

Rules applied: a size goes to the nearest token, a tie goes to the smaller one; body and table text below 14px goes up to `--text-sm`; a label or eyebrow (uppercase, letter-spaced, or a label-like class such as chip, badge, pill, eyebrow, th) may use `--text-xs`. Spacing goes to the nearest `--s-*` token (4, 8, 12, 16, 24, 32, 48, 64, 96), a tie to the smaller; 0, 1px, auto and percentages stay.


## Decisions (Ben, pass 1)

1. A tie between two tokens goes to the smaller one.
2. Labels and eyebrows (uppercase, letter-spaced, chips, badges, pills, counts, avatar initials) use `--text-xs` (12px).
3. The 36 DDS colors with no token get named tokens with the same values.
4. The `--cm-*` color tokens stay as they are.
5. The DDS reset keeps its relative sizes for `h1` (2em), `small` (80%, 90%), `sub, sup` (75%), `code, kbd` (1em) and `code` (.88em); the font-size check allows exactly these.

Pass 1 (applied): font sizes and colors, and the font-size check in `Check-ManualSetup.ps1` and the tests. Pass 2 (applied): spacing, and a spacing check (section 3).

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

## 3. Spacing (pass 2, applied)

Applied in design token pass 2. Spacing (margin, padding, gap) in sections 3 to 7 of `cm-matrix.css` and in the inline styles of `cm-ui.js` and Home's `custom.js` now comes from the `--s-*` scale (4, 8, 12, 16, 24, 32, 48, 64, 96). Section 8, the pages' `custom.css`, and inline styles in page copy and templates were already on tokens after pass 1. `--sp-1` to `--sp-6` stay, as pointers to their `--s-*` twins.

How it was done:

- A value already on the scale became its token (`8px` to `var(--s-2)`): no change.
- Of the 325 spacing values off the scale, 197 now use the nearest token and 128 keep their exact size as a calc() of tokens, with the pixel size in a comment. Values already on the scale became tokens with no change.
- A value was snapped only if, on 43 page states on the mock site (each page, its panels and dialogs, as an administrator and as someone who is not one, at 1280px and on a phone), no element moved or changed size by more than 2px. Values more than 2px from a token, and the DDS reset's own sizes, were not snapped.
- `em` sizes are relative and stay; `0`, `1px`, `auto` and percentages stay.

The values that keep their exact size (128). Line numbers are after the change.

| Where | Rule | Property | Size | Nearest token | Why it keeps its size |
|---|---|---|---|---|---|
| `web-files/cm-matrix.css:255` | `figure` | margin | 40px | 32px | more than 2px from a token |
| `web-files/cm-matrix.css:255` | `.rule` | margin | 15px | 16px | DDS reset: kept as the DDS wrote it |
| `web-files/cm-matrix.css:255` | `ul` | padding-left | 36px | 32px | more than 2px from a token |
| `web-files/cm-matrix.css:255` | `.button-filter .filter-clear` | padding | 5px | 4px | DDS reset: kept as the DDS wrote it |
| `web-files/cm-matrix.css:255` | `.calendar` | padding | 36px | 32px | more than 2px from a token |
| `web-files/cm-matrix.css:255` | `.calendar` | padding | 40px | 32px | more than 2px from a token |
| `web-files/cm-matrix.css:292` | `.util-role select` | padding | 2px | 4px | snapping moved home: span#cm-viewas.cmh-slot "Viewing asAdmin viewUser viewaaron lower" by 4px |
| `web-files/cm-matrix.css:303` | `.cm-nav` | gap | 2px | 4px | snapping moved home: nav.cm-nav "Home Browse Compliance FunctionsEvery ob" by 6px |
| `web-files/cm-matrix.css:304` | `.navbtn` | gap | 7px | 8px | snapping moved home: nav.cm-nav "Home Browse Compliance FunctionsEvery ob" by 6px |
| `web-files/cm-matrix.css:304` | `.navbtn` | padding | 14px | 12px | snapping moved home: nav.cm-nav "Home Browse Compliance FunctionsEvery ob" by 16px |
| `web-files/cm-matrix.css:379` | `.pill` | padding | 10px | 8px | snapping moved detail: div "Publish Annual Security ReportOct 1, 202" by 4px |
| `web-files/cm-matrix.css:382` | `.chip` | padding | 10px | 8px | snapping moved deadlines-list: span.chip "Annually" by 4px |
| `web-files/cm-matrix.css:383` | `.gapbadge` | padding | 6px | 4px | snapping moved home: div "Annual Fire Safety ReportSafety and Secu" by 4px |
| `web-files/cm-matrix.css:384` | `.flagb` | gap | 5px | 4px | snapping moved phone-functions: div#mainContent.wrapper-body "/* Compliance Functions: the custom CSS " by 30px |
| `web-files/cm-matrix.css:392` | `.srch input` | padding | 40px | 32px | more than 2px from a token |
| `web-files/cm-matrix.css:424` | `.fldg>.lb` | gap | 10px | 8px | snapping moved detail: span.rule by 4px |
| `web-files/cm-matrix.css:435` | `.kv` | gap | 2px | 4px | snapping moved phone-detail: div#mainContent.wrapper-body "/* Function Detail: the page's own style" by 18px |
| `web-files/cm-matrix.css:435` | `.kv dd` | margin-bottom | 10px | 8px | snapping moved phone-detail: div#mainContent.wrapper-body "/* Function Detail: the page's own style" by 10px |
| `web-files/cm-matrix.css:436` | `input.ti,textarea.ti,select.ti` | padding | 11px | 12px | snapping moved detail-edit: div#mainContent.wrapper-body "/* Function Detail: the page's own style" by 22px |
| `web-files/cm-matrix.css:440` | `.flab` | margin-bottom | 6px | 4px | snapping moved detail-edit: div#mainContent.wrapper-body "/* Function Detail: the page's own style" by 24px |
| `web-files/cm-matrix.css:444` | `.heat th` | padding | 6px | 4px | snapping moved risk-dashboard: div#mainContent.wrapper-body "/* Compliance Risk Dashboard: the custom" by 4px |
| `web-files/cm-matrix.css:451` | `.legend i` | margin-right | 7px | 8px | snapping moved risk-dashboard: span "Unrated" by 3px |
| `web-files/cm-matrix.css:452` | `.bars` | gap | 10px | 8px | snapping moved gap-tracker: div#mainContent.wrapper-body "/* Gap Tracker: the custom CSS of the Po" by 8px |
| `web-files/cm-matrix.css:461` | `.tabs` | gap | 2px | 4px | snapping moved reports: button.tab "Exports" by 4px |
| `web-files/cm-matrix.css:462` | `.tab` | padding | 18px | 16px | snapping moved gap-tracker: button.tab.on "Open (20)" by 4px |
| `web-files/cm-matrix.css:504` | `.hm-search` | gap | 10px | 8px | snapping moved home: input by 4px |
| `web-files/cm-matrix.css:504` | `.hm-search` | padding | 6px | 4px | snapping moved home: div#mainContent.wrapper-body "/* Compliance Matrix home: the custom CS" by 4px |
| `web-files/cm-matrix.css:505` | `.hm-search input` | padding | 10px | 8px | snapping moved home: div#mainContent.wrapper-body "/* Compliance Matrix home: the custom CS" by 6px |
| `web-files/cm-matrix.css:513` | `.hm-fig` | gap | 2px | 4px | snapping moved phone-home: div#mainContent.wrapper-body "/* Compliance Matrix home: the custom CS" by 4px |
| `web-files/cm-matrix.css:533` | `.calbar` | gap | 10px | 8px | snapping moved deadlines-calendar: div.calmo "December 20260 deadlines this month" by 6px |
| `web-files/cm-matrix.css:550` | `.caldetail-h` | padding | 14px | 12px | snapping moved deadlines-calendar: aside.cal-side "Nothing aheadNo deadlines on the selecte" by 4px |
| `web-files/cm-matrix.css:574` | `.endlist` | padding | 10px | 8px | snapping moved home: div#mainContent.wrapper-body "/* Compliance Matrix home: the custom CS" by 4px |
| `web-files/cm-matrix.css:585` | `.dir-filters label` | gap | 6px | 4px | snapping moved phone-directory: div#mainContent.wrapper-body "/* Directory: the custom CSS of the Powe" by 4px |
| `web-files/cm-matrix.css:598` | `.dir-refine input` | padding | 28px | 24px | more than 2px from a token |
| `web-files/cm-matrix.css:600` | `.dir-sort` | gap | 10px | 8px | snapping moved directory: div.dir-sort "Sort by: Name A-Z Name Z-A Unit Function" by 4px |
| `web-files/cm-matrix.css:607` | `.dir-table th` | padding | 14px | 12px | snapping moved directory: th "Name" by 4.2999999999999545px |
| `web-files/cm-matrix.css:608` | `.dir-table td` | padding | 14px | 12px | snapping moved directory: th "Unit" by 2.5px |
| `web-files/cm-matrix.css:615` | `.dir-who .ti` | margin-top | 2px | 4px | snapping moved directory: div#mainContent.wrapper-body "/* Directory: the custom CSS of the Powe" by 3.699999999999818px |
| `web-files/cm-matrix.css:626` | `.dir-end` | padding | 14px | 12px | snapping moved directory: div.dir-list-col "9 people Sort by: Name A-Z Name Z-A Unit" by 4px |
| `web-files/cm-matrix.css:629` | `.dir-card` | gap | 6px | 4px | snapping moved phone-directory: div#mainContent.wrapper-body "/* Directory: the custom CSS of the Powe" by 72px |
| `web-files/cm-matrix.css:629` | `.dir-card` | padding | 20px | 16px | more than 2px from a token |
| `web-files/cm-matrix.css:632` | `.dir-card .nm` | margin-top | 6px | 4px | snapping moved phone-directory: div#mainContent.wrapper-body "/* Directory: the custom CSS of the Powe" by 18px |
| `web-files/cm-matrix.css:645` | `.dir-port` | padding | 10px | 8px | snapping moved directory: div.dir-sect "Ownership portfolioConflict of Interest " by 12px |
| `web-files/cm-matrix.css:657` | `.mx-lens button` | gap | 7px | 8px | snapping moved functions: div.srch by 4px |
| `web-files/cm-matrix.css:698` | `.mx-rowmeta` | margin-top | 5px | 4px | snapping moved functions-area: div.mx-split "Risk Areas / Domains · Research Integrit" by 3px |
| `web-files/cm-matrix.css:705` | `.mx-group-hd` | padding | 14px | 12px | snapping moved functions-topic: div#cm-fn-results.mx-results "No matching functions Clear a filter or " by 10px |
| `web-files/cm-matrix.css:705` | `.mx-group-hd` | padding | 14px | 12px | snapping moved functions-topic: div#cm-fn-results.mx-results "No matching functions Clear a filter or " by 10px |
| `web-files/cm-matrix.css:713` | `.mx-mix` | gap | 3px | 4px | snapping moved functions-topic: span.mx-mix "2322" by 3px |
| `web-files/cm-matrix.css:716` | `.mx-group-bd` | padding | 68px | 64px | more than 2px from a token |
| `web-files/cm-matrix.css:755` | `.df-stat` | padding | 18px | 16px | snapping moved definitions: div#mainContent.wrapper-body "/* Definitions: the custom CSS of the Po" by 8px |
| `web-files/cm-matrix.css:786` | `.df-term dd` | margin | 7px | 8px | snapping moved definitions: div#mainContent.wrapper-body "/* Definitions: the custom CSS of the Po" by 17px |
| `web-files/cm-matrix.css:790` | `.df-risk-r` | padding | 13px | 12px | snapping moved definitions: div#mainContent.wrapper-body "/* Definitions: the custom CSS of the Po" by 6px |
| `web-files/cm-matrix.css:791` | `.df-risk-r .p` | padding | 5px | 4px | snapping moved definitions: div#mainContent.wrapper-body "/* Definitions: the custom CSS of the Po" by 6px |
| `web-files/cm-matrix.css:816` | `.fd-tags` | margin-top | 14px | 12px | snapping moved detail-flag: div#mainContent.wrapper-body "/* Function Detail: the page's own style" by 4px |
| `web-files/cm-matrix.css:820` | `.fd-actions` | margin-top | 20px | 16px | more than 2px from a token |
| `web-files/cm-matrix.css:824` | `.fd-panel` | padding | 22px | 24px | snapping moved detail-flag: div#mainContent.wrapper-body "/* Function Detail: the page's own style" by 4px |
| `web-files/cm-matrix.css:827` | `.fd-panel-a` | margin-top | 14px | 12px | snapping moved detail-flag: div.wrap "Flag this function for reviewWhy does th" by 4px |
| `web-files/cm-matrix.css:828` | `.fd-body` | gap | 36px | 32px | more than 2px from a token |
| `web-files/cm-matrix.css:828` | `.fd-body` | padding-top | 28px | 24px | more than 2px from a token |
| `web-files/cm-matrix.css:828` | `.fd-body` | padding-bottom | 56px | 48px | more than 2px from a token |
| `web-files/cm-matrix.css:829` | `.fd-main` | padding | 26px | 24px | snapping moved detail: div#mainContent.wrapper-body "/* Function Detail: the page's own style" by 6px |
| `web-files/cm-matrix.css:829` | `.fd-main` | padding | 28px | 24px | more than 2px from a token |
| `web-files/cm-matrix.css:830` | `.fd-flagnote` | margin-bottom | 20px | 16px | more than 2px from a token |
| `web-files/cm-matrix.css:831` | `.dlrow` | gap | 10px | 8px | snapping moved detail: div#mainContent.wrapper-body "/* Function Detail: the page's own style" by 4px |
| `web-files/cm-matrix.css:831` | `.dlrow` | padding | 9px | 8px | snapping moved detail: div#mainContent.wrapper-body "/* Function Detail: the page's own style" by 4px |
| `web-files/cm-matrix.css:833` | `.fd-rail` | gap | 14px | 12px | snapping moved detail: aside.fd-rail "Record status Risk ratingHigh Open gapsN" by 8px |
| `web-files/cm-matrix.css:834` | `.rail-card` | padding | 18px | 16px | snapping moved detail: aside.fd-rail "Record status Risk ratingHigh Open gapsN" by 8px |
| `web-files/cm-matrix.css:837` | `.rail-kv` | gap | 9px | 8px | snapping moved detail: aside.fd-rail "Record status Risk ratingHigh Open gapsN" by 4px |
| `web-files/cm-matrix.css:842` | `.rail-rel` | padding | 10px | 8px | snapping moved detail: aside.fd-rail "Record status Risk ratingHigh Open gapsN" by 20px |
| `web-files/cm-matrix.css:847` | `.fd-main` | padding | 20px | 16px | more than 2px from a token |
| `web-files/cm-matrix.css:847` | `.fd-main` | padding | 18px | 16px | snapping moved phone-detail: div#mainContent.wrapper-body "/* Function Detail: the page's own style" by 21px |
| `web-files/cm-matrix.css:850` | `.gc-esc` | padding-top | 11px | 12px | snapping moved detail-flag: div#cm-fd-support-live "Support 0 peopleManageHelps the owners c" by 3px |
| `web-files/cm-matrix.css:862` | `.operson-t` | margin-top | 2px | 4px | snapping moved detail: div.wrap.fd-body "Flagged for review by Dwight Ferrell on " by 4px |
| `web-files/cm-matrix.css:952` | `kbd` | padding | 6px | 4px | snapping moved home: nav.cm-nav "Home Browse Compliance FunctionsEvery ob" by 6px |
| `web-files/cm-matrix.css:957` | `.ftr-find` | padding | 7px | 8px | snapping moved functions-area: svg by 3px |
| `web-files/cm-matrix.css:969` | `.button` | gap | 7px | 8px | snapping moved deadlines-list: th "Owner" by 2.3000000000000114px |
| `web-files/cm-matrix.css:985` | `.hm-panel-h` | margin-bottom | 6px | 4px | snapping moved home: p.sub "Nothing due in the next 90 days." by 4px |
| `web-files/cm-matrix.css:1025` | `.dir-stats` | margin | 14px | 12px | snapping moved directory: div.dir-stats "3Assigned functions2Risk areas" by 4px |
| `web-files/cm-matrix.css:1026` | `.dir-stats .stat` | padding | 10px | 8px | snapping moved directory: div.n "3" by 4px |
| `web-files/cm-matrix.css:1057` | `.gt-head` | padding | 14px | 12px | snapping moved gap-tracker: div#mainContent.wrapper-body "/* Gap Tracker: the custom CSS of the Po" by 12px |
| `web-files/cm-matrix.css:1061` | `.gt-head .sub` | margin-top | 3px | 4px | snapping moved phone-gaps: div#mainContent.wrapper-body "/* Gap Tracker: the custom CSS of the Po" by 5px |
| `web-files/cm-matrix.css:1062` | `.gt-meta` | gap | 6px | 4px | snapping moved gap-tracker: div#mainContent.wrapper-body "/* Gap Tracker: the custom CSS of the Po" by 12px |
| `web-files/cm-matrix.css:1066` | `.gt-row` | gap | 6px | 4px | snapping moved gap-tracker: div#mainContent.wrapper-body "/* Gap Tracker: the custom CSS of the Po" by 18px |
| `web-files/cm-matrix.css:1066` | `.gt-row` | padding | 11px | 12px | snapping moved gap-tracker: div#mainContent.wrapper-body "/* Gap Tracker: the custom CSS of the Po" by 18px |
| `web-files/cm-matrix.css:1071` | `.gt-target` | padding | 2px | 4px | snapping moved gap-tracker: div#mainContent.wrapper-body "/* Gap Tracker: the custom CSS of the Po" by 36px |
| `web-files/cm-matrix.css:1072` | `.gt-foot` | padding | 10px | 8px | snapping moved gap-tracker: div#mainContent.wrapper-body "/* Gap Tracker: the custom CSS of the Po" by 24px |
| `web-files/cm-matrix.css:1099` | `.fl-detail` | padding | 18px | 16px | snapping moved flagged: div.fl-dh "Human ResourcesÉmigré Visa Tracking1 ope" by 4px |
| `web-files/cm-matrix.css:1099` | `.fl-detail` | padding | 6px | 4px | snapping moved flagged: div.cm-panel.fl-detail "Human ResourcesÉmigré Visa Tracking1 ope" by 4px |
| `web-files/cm-matrix.css:1100` | `.fl-dh` | padding-bottom | 14px | 12px | snapping moved flagged: div.cm-panel.fl-detail "Human ResourcesÉmigré Visa Tracking1 ope" by 4px |
| `web-files/cm-matrix.css:1102` | `.fl-entry` | padding | 14px | 12px | snapping moved flagged: div.cm-panel.fl-detail "Human ResourcesÉmigré Visa Tracking1 ope" by 4px |
| `web-files/cm-matrix.css:1117` | `.pal-in` | gap | 10px | 8px | snapping moved search: input by 4px |
| `web-files/cm-matrix.css:1118` | `.pal-in input` | padding | 6px | 4px | snapping moved search: div.pal-in "Esc" by 4px |
| `web-files/cm-matrix.css:1120` | `.pal-h` | padding | 10px | 8px | snapping moved search: li#pal-0.pal-i.on "Clery Act Annual Security ReportSafety a" by 4px |
| `web-files/cm-matrix.css:1121` | `.pal-i` | padding | 9px | 8px | snapping moved search: span.pal-ic by 3px |
| `web-files/cm-matrix.css:1130` | `.pal-ft kbd` | margin-right | 3px | 4px | snapping moved search: span "Esc to close" by 3px |
| `web-files/cm-matrix.css:1144` | `.fd-crumb-in` | row-gap | 6px | 4px | snapping moved phone-detail: div#mainContent.wrapper-body "/* Function Detail: the page's own style" by 4px |
| `web-files/cm-matrix.css:1146` | `.util-in` | padding-top | 5px | 4px | snapping moved phone-home: p.sub "Nothing due in the next 90 days." by 3px |
| `web-files/cm-matrix.css:1146` | `.util-in` | padding-bottom | 5px | 4px | snapping moved phone-home: p.sub "Nothing due in the next 90 days." by 3px |
| `web-files/cm-matrix.css:1146` | `.util-in` | row-gap | 2px | 4px | snapping moved phone-home: div#cmh.util "Portal Home Compliance Home Page Policie" by 4px |
| `web-files/cm-matrix.css:1159` | `.orole.tier + .orole.tier` | margin-top | 22px | 24px | snapping moved detail: div.wrap.fd-body "Flagged for review by Dwight Ferrell on " by 4px |
| `web-files/cm-matrix.css:1162` | `.tier-h` | padding | 14px | 12px | snapping moved detail: div#mainContent.wrapper-body "/* Function Detail: the page's own style" by 4px |
| `web-files/cm-matrix.css:1162` | `.tier-h` | padding | 14px | 12px | snapping moved detail: div#mainContent.wrapper-body "/* Function Detail: the page's own style" by 4px |
| `web-files/cm-matrix.css:1169` | `.tier .orole-note` | padding | 6px | 4px | snapping moved detail: div#mainContent.wrapper-body "/* Function Detail: the page's own style" by 4px |
| `web-files/cm-matrix.css:1170` | `.tier-people` | padding | 10px | 8px | snapping moved detail: div#mainContent.wrapper-body "/* Function Detail: the page's own style" by 10px |
| `web-files/cm-matrix.css:1172` | `.tier-people .operson` | padding | 14px | 12px | snapping moved detail: div.operson-b "Marcus DelgadoExecutive Owner · PrimaryS" by 5px |
| `web-files/cm-matrix.css:1175` | `.operson-r` | margin-top | 3px | 4px | snapping moved detail-flag: div#mainContent.wrapper-body "/* Function Detail: the page's own style" by 4px |
| `web-files/cm-matrix.css:1189` | `.rail-card.support` | padding | 13px | 12px | snapping moved phone-detail: div#mainContent.wrapper-body "/* Function Detail: the page's own style" by 3px |
| `web-files/cm-matrix.css:1189` | `.rail-card.support` | padding | 14px | 12px | snapping moved detail: div#cm-fd-support-live "Support 0 peopleManageHelps the owners c" by 3px |
| `web-files/cm-matrix.css:1190` | `.rail-card.support .rail-t` | margin-bottom | 6px | 4px | snapping moved detail: div#cm-fd-support-live "Support 0 peopleManageHelps the owners c" by 3px |
| `web-files/cm-matrix.css:1192` | `.sup-people` | margin-top | 10px | 8px | snapping moved detail: div#cm-fd-support-live "Support 0 peopleManageHelps the owners c" by 3px |
| `web-files/cm-matrix.css:1203` | `.gc-edit` | padding | 3px | 4px | snapping moved detail: aside.fd-rail "Record status Risk ratingHigh Open gapsN" by 4px |
| `web-files/cm-matrix.css:1212` | `.own-add` | gap | 10px | 8px | snapping moved detail-edit: div.own-person "PersonSelect a personaaron lowercaseAndr" by 2.3999999999999773px |
| `web-files/cm-matrix.css:1215` | `.own-row` | gap | 10px | 8px | snapping moved detail-edit: div.own-row-b "Marcus DelgadoExecutive Owner · Primary" by 4px |
| `web-files/cm-matrix.css:1215` | `.own-row` | padding | 9px | 8px | snapping moved detail-edit: div#mainContent.wrapper-body "/* Function Detail: the page's own style" by 6px |
| `web-files/cm-matrix.css:1263` | `.cal-split` | margin-top | 14px | 12px | snapping moved deadlines-calendar: div#mainContent.wrapper-body "/* Deadlines: the custom CSS of the Powe" by 4px |
| `web-files/cm-matrix.css:1298` | `.fd-links` | gap | 6px | 4px | snapping moved detail: li "20 U.S.C. § 1092(f) Statute" by 4px |
| `web-files/cm-matrix.css:1302` | `.lk-edit` | gap | 10px | 8px | snapping moved detail-edit: div#mainContent.wrapper-body "/* Function Detail: the page's own style" by 10px |
| `web-files/cm-matrix.css:1303` | `.lk-row` | padding | 10px | 8px | snapping moved detail-edit: div#mainContent.wrapper-body "/* Function Detail: the page's own style" by 14px |
| `web-files/cm-matrix.css:1307` | `.lk-acts` | gap | 6px | 4px | snapping moved detail-edit: button.button.button-ghost.button-sm "Remove" by 4px |
| `web-files/cm-matrix.css:1311` | `.dl-addbar` | margin-bottom | 10px | 8px | snapping moved detail: p#cm-fd-narrative "No deadline narrative recorded." by 4px |
| `web-files/cm-ui.js:444` | `inline style` | padding | 10px | 8px | snapping moved detail: button.button.button-sm.button-secondary-outline "Complete?" by 3px |
| `web-files/cm-ui.js:765` | `inline style` | marginTop | 5px | 4px | snapping moved detail: a "gwhitfield@syr.edu" by 3px |
| `web-files/cm-ui.js:985` | `inline style` | marginTop | 6px | 4px | snapping moved detail-edit: div#mainContent.wrapper-body "/* Function Detail: the page's own style" by 6px |
| `web-files/cm-ui.js:1299` | `inline style` | paddingTop | 60px | 64px | more than 2px from a token |
| `web-files/cm-ui.js:1299` | `inline style` | paddingBottom | 80px | 64px | more than 2px from a token |
| `web-files/cm-ui.js:1318` | `inline style` | paddingBottom | 80px | 64px | more than 2px from a token |
| `web-files/cm-ui.js:1319` | `inline style` | padding | 36px | 32px | more than 2px from a token |
| `web-files/cm-ui.js:1319` | `inline style` | padding | 28px | 24px | more than 2px from a token |

The check in `Check-ManualSetup.ps1` and the tests now covers these layers too: a spacing value there is a token or a `calc()` of tokens.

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
