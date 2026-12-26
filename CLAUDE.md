# CLAUDE.md · 谈天说地 · Topic Atlas

Engineering log and standing rules for Claude Code. Read this, then `docs/Project_Brief.md`, before any task. Update this file whenever a decision, rule or pitfall changes.

Updated October 31, 2026 by HOD/MTL Mdm Chun Kai Xin

## What this is

**Name (decided October 10, 2026):** 谈天说地 · Topic Atlas. Repo `btvssclunit/TopicAtlas`, Pages URL btvssclunit.github.io/TopicAtlas. Sibling of 词山学海 · Vocab Summit.

A free, public, no-login self-directed learning site for secondary Chinese Language at Bukit View Secondary School (BVSS), published by the BVSS MTL CL Unit. It replaces the printed 话题校本. Topics (themes from the 2021 syllabus) are the unit of organisation, not levels or streams.

- **Map:** regions 个人 (修身, with sub-areas 心态品格, 成长追梦, 学习生活), 家庭 (齐家), 校园, 社区, 国家 (治国), 世界 (平天下). Framed by 《大学》：修身、齐家、治国、平天下.
- **Topic:** 37 unique themes from 92 stream units. Each topic has one home region and optional `also` regions where it is also listed.
- **Doors:** inside a topic, one door per stream that studies it, always ordered G1, G2, G3, HCL. All doors open (Full SBB: scaffold left, stretch right).
- **Tabs per door:** show only sections with real material: 话题导读, 口试会话, 实用文, 作文 (记叙文, 议论文, 说明文), 范文, 词语锦囊, 资源库. Resource-only topics show vocabulary and resources.
- **Edcafe** remains planned for practice bots and assignments. No placeholder bots or assignment panels render.
- **Other views:** 课本目录 (one stream's topics in textbook unit order), 我的课本 picker (stream plus level, saved in localStorage only), direct link to 词山学海 (btvssclunit.github.io/VocabSummit).

## Non-negotiables (from the brief; stop and ask before breaking any)

1. **No CPDD textbook text** anywhere in the repo, data, or Edcafe knowledge bases. Texts are referred to by title and unit only. Every sentence on the site is original. The textbook files and `planning/` stay out of this repo.
2. **Privacy:** no sign-in, no analytics, no cookies, no tracking scripts. Local storage only for per-device conveniences, wrapped in try/catch. Third-party embeds (Edcafe) carry the notice and are never the only way to do an activity.
3. **Static only:** GitHub Pages, no backend, under the btvssclunit account.
4. **Student-facing Chinese is vetted by Mdm Chun before it goes live.** Draft new content as `docs/content/YYYYMMDD_descriptor_待审.md` first.

## Stack and layout

```
index.html            shell: fonts, css, #app, js
css/style.css         all styles; colour tokens on :root, dark mode via prefers-color-scheme and [data-theme]
js/app.js             vanilla JS in one IIFE; no framework, no build step
data/topics.json      regions + all 37 topics (id, name, region, sub, also, doors[], active, note)
data/content/<id>.json  full content for built topics (s1u1 = 新同学 新鲜事, xwzj = 学无止境)
docs/                 brief and 待审 content drafts
.nojekyll             stop Jekyll processing on Pages
```

- Test through a local server (`python3 -m http.server`), never file://, because fetch fails under file://.
- Authored content is fetched on demand for `active: true` topics. Topics with entries in `data/topic-resources.json` also open, without fetching nonexistent authored JSON files.

## Data model

**Topic** (`data/topics.json`):
```json
{"id":"xwzj","name":"学无止境","region":"geren","sub":"shenghuo","also":[],
 "doors":[{"s":"G2","lv":"中四","u":"单元四","un":4},{"s":"G3","lv":"中三","u":"单元五","un":5}],
 "active":true}
```
**Content** (`data/content/<id>.json`): `intro`, `keywords[]`, `scenes[]`, `sample[[who,text]]`, `good[]`, `oral{stream:{q[],expr[]}}`, `func{stream:{type,prompt,points[],fmt[]}}`, `compo[{g,title,prompt,steps[]}]`, `snote{stream}`, `model{title,tag,paras[],notes[]}`, `res[{src,tt,ds,url?,todo?}]`. In `model.paras`, `[[text|n]]` marks an annotated span linked to `notes[n-1]`.

**To build a new topic:** write its content as a 待审 markdown file, get it vetted, convert to `data/content/<id>.json` with the same shape, set `active: true` in topics.json. Only populate sections for which vetted learning material exists. Resource-only topics may open through `data/topic-resources.json` without an authored content file; tabs follow available material. The original `active` flag still marks authored topic content.

## Conventions

- No em dashes in prose or docs; use colons or commas. Official text titles that contain dashes are quoted as they are.
- File names for docs: YYYYMMDD_descriptor. Byline: "Updated [Month DD, YYYY] by HOD/MTL Mdm Chun Kai Xin".
- Simplified Chinese, Singapore curriculum terms (生活空间, 核心, 巩固, 进阶, 文化站, 单元).
- English glosses on interface labels only (G1, G2 doors, toggle flips a body class); never on questions or content. No glosses for HCL.
- Toggles flip a class; never re-render content in a way that reshuffles or leaks answers.
- Landscape first (iPads, Chromebooks), phones as fallback, never lock orientation. Go easy on heavy effects; old iPads matter.
- Function before decoration. The current map uses reviewed watercolor artwork in fixed SVG coordinates, with native region navigation and keyboard-accessible scene groups.

## Known pitfalls

- Google Fonts must load; the CSS declares system fallbacks (PingFang SC, Microsoft YaHei, Songti SC).
- The localStorage key is `topicatlas-mine` (renamed from `hjxb-mine` before launch; nobody had data under the old key).
- localStorage can throw (private mode, blocked storage). All access is in try/catch; the site must work without it.
- `noindex` is set in index.html while the site is a 示范版. Remove it only at launch.

## Status

See the latest `HANDOVER_*.md`.

## Modular atlas follow-up, October 10 2026

Current review draft: `docs/mockups/20261010_modular-v17.html`. Handoff to Claude: `docs/20261010_Claude_art_handoff.md`. Separate transparent PNGs, display WebPs, current-piece manifest, exact prompts, NParks photo moodboard, full-resolution selected masters and visual stages 16/17 are saved. Owner corrected collars/pockets, no belts, skirt-like culottes just below knees, school/reading facial style and prototype spacing. New Seven Wonders are smaller outside ASEAN. Production files and student content remain untouched. Integration, final owner composition review and production image-budget work remain pending.

Latest art review: `docs/mockups/20261010_modular-v19.html`; natural short student hair replaces the v18 rounded cut. Final art handoff: `docs/20261010_Claude_art_handoff.md`. All earlier drafts remain preserved. Production integration and final composition approval are pending.

Direction change, October 10 2026: owner prefers the v13 painted style over v19's scattered sprites. v20 (`docs/mockups/20261010_quarter-v20.html`) tried exact concentric rings with v13 cut-outs, but flat painted strips cannot follow a curve. v21 (`docs/mockups/20261010_quarter-v21.html`) uses parallel straight bands at 22 degrees, with the whole atlas as one SVG in fixed 1536 x 1024 coordinates, so it scales identically on every screen. Footings sit exactly on code-drawn ground lines. Cut-outs live in `docs/mockups/assets-v20/`; v16 to v19 sprites are kept for later. New v13-style vignettes on the 22 degree slope are requested from Codex via `docs/20261010_Codex_v21_vignette_prompts.md`.
v22 (`docs/mockups/20261010_quarter-v22.html`): 个人 corner uses the v19 reading pair on v13's bougainvillea bed, bleeding past the left and bottom edges. Each band is a row of tiles packed along its ground line. Codex art is now requested as full-canvas tiles whose ground runs from (0,330) to (1536,950), template `docs/mockups/assets-v20/tile-22-template.png`; cut with `--tile` into `assets-v22/` and list the name in `TILES`.
v23 (`docs/mockups/20261010_quarter-v23.html`): owner asked for sprites from 家庭 outward to turn clockwise to follow the band lines; each tile rotates about its footing (22 degrees for flat sprites, less for v13 cut-outs already painted on a slope, see `PAINTED`). All seven New Seven Wonders share one small outer row using the v19 sprites.
v24 (`docs/mockups/20261010_quarter-v24.html`): each sprite's ground slope is measured from its alpha (`docs/mockups/tools/20261010_measure_ground.py`, results inlined as `GROUND`), the sprite rotates by 22 minus that slope about the left end of its ground, and rows pack along the band line scaled to fill 85% of their strip. The guide draws each measured ground line in red. v13 cut-outs re-feathered (blur 16).
v25 (`docs/mockups/20261010_quarter-v25.html`): rows staggered 错落有致 (`SIZE`, `LIFT`, `GAPW` patterns offset per row), 个人 corner lowered. Codex handoff for new 22 degree sprites: `docs/20261010_Codex_v25_handoff.md`.

Band master follow-up, October 11 2026: owner changed individual sprite generation to one complete image per band, with looser 大写意 planting and sparse wispy clouds. Five review masters are in `docs/mockups/masters-v22/`; exact prompts, measured slopes and geometry limitations are in `docs/20261011_Codex_band-masters_handoff.md`. School crest sits above the name on a facade based on owner photos; six students form two platonic groups of three, girls with tied hair and smooth unbroken skirt-like culotte fronts, no head coverings. 世界 uses an ASEAN diagonal with the Great Wall, Eiffel Tower and Statue of Liberty farther away. No draft or production integration yet; exact template endpoint alignment remains approximate.

World band revision, October 11 2026: owner removed the Eiffel Tower and Statue of Liberty for now. The Great Wall is the only farther-away motif, placed off-centre above the ASEAN row with uneven tower heights and spacing for 错落有致. A credited actual Mutianyu winter photo guides bare rocky ridges and sparse scrub rather than decorative flowers. Updated `world-band.png` measures 20.2 degrees. Owner requested the whole landing page, now assembled in new review draft `docs/mockups/20261011_quarter-v26.html`, with cuts in `assets-v26/` and a new photo moodboard. Earlier drafts and production remain unchanged. Prompt, photo credit and responsive checks: `docs/20261011_Codex_v26_preview.md`.

Owner composition follow-up, October 11 2026: new review draft `docs/mockups/20261011_quarter-v27.html` shifts national and school bands up-left, community and family down-right following annotated arrows. The later `assets-v16/bougainvillea.webp` and complete natural-hair reading pair replace the clipped v13 personal bed. Seeded SVG grain and elongated fibres suggest pale raw xuan paper; local translucent SVG masks soften and interrupt painted footings without tilting subjects. Art clicks select their own region after translation. Details and checks: `docs/20261011_Codex_v27_handoff.md`. Production integration remains pending.

Reading-pair repair, October 11 2026: owner identified the girl’s far-right shoe clipped in the v16 source sprite. Built-in imagegen repaired the complete sneaker with transparent margins in `assets-v28/personal-shoes-repaired.png` and display WebP. New preserved review `docs/mockups/20261011_quarter-v28.html` places the padded sprite with both toes and soles clear of the panel edge. Prompt and checks: `docs/20261011_Codex_v28_handoff.md`.

## Standing atlas art direction, October 11 2026

Always use 错落有致: vary intervals, local footing heights, footprint widths and visual weight. Avoid evenly spaced landmarks, repeated palm separators and continuous flower garlands. World settings must follow actual landmark photo references, including urban paving, water, stone or open ground where appropriate; plants are optional and must fit the setting, rather than reuse Singapore planting by default. Add newly used photographs to a credited moodboard.

Current owner review is `docs/mockups/20261011_quarter-v29.html`, with locally stored Petronas/KLCC, Angkor Wat, Wat Phra Kaew exterior and Borobudur references in `docs/mockups/20261011_atlas-moodboard-v29.html`. Ground bases are distinct, loosely connected by the overall diagonal composition, with white gaps. Prompt and provenance: `docs/20261011_Codex_v29_handoff.md`.

Switchback direction, October 11 2026: owner supplied a six-leg uphill trail reference, superseding the parallel band geometry for current review. New preserved draft `docs/mockups/20261011_switchback-v30.html` uses one cohesive regenerated painting with alternating hairpins, unequal terraces, uphill scenes, open top-left sky and bottom-right vertical title/seal. Petronas and six uniform school students corrected in follow-up passes. Code overlays provide scene hit areas, numbered selectors, selection wash and trail guide. Final master and compact WebP in `masters-v30/` and `assets-v30/`; exact prompts and checks in `docs/20261011_Codex_v30_handoff.md`. Production integration remains pending.

Depth and diversity follow-up, October 11 2026: owner likes the winding path and requests a wider foreground tapering into a fine distant trail. New preserved composition mockup `docs/mockups/20261011_switchback-v31.html` orders world landmarks along the right-to-left trail from nearest to farthest: Petronas, Borobudur, Angkor Wat, Bangkok temple, then the Great Wall. Dragon playground has six active children with varied skin tones, hair, boys and girls in casual clothes, sliding, climbing, tunnel play, hopscotch and running. Final details remain a separate pass after composition review. Always show each revised image inline in chat because the owner reviews on a phone. Artwork, exact prompt, geography sources and checks: `docs/20261011_Codex_v31_handoff.md`.

Title and seal direction, October 11 2026: owner requests the Chinese title as an independent brush-calligraphy sprite, paired with smaller Topic Atlas following the Chinese/English hierarchy of Vocab Summit. New preserved review `docs/mockups/20261011_switchback-v32.html` places a horizontal title/English pairing in the lower-right open space and uses the same title sprite in the header. Separate transparent distressed vermilion square seal reads 百德中學 in two seal-script columns, right column 百德 then left 中學. Generated with built-in imagegen, masters and display WebPs in `masters-v32/` and `assets-v32/`. Enlarged inspection page `docs/mockups/20261011_brand-sprites-v32.html`. Seal-script glyph authenticity and final composition remain owner-review items; detailed art refinement and production integration remain pending. Exact prompts and checks: `docs/20261011_Codex_v32_handoff.md`.

Community and vertical-title follow-up, October 11 2026: owner moved the dragon playground to community beside the hawker centre and restored the existing HDB interior family sprite on the family terrace. New preserved review `docs/mockups/20261011_switchback-v33.html` uses independent upright vertical Chinese calligraphy at bottom-right, smaller vertical English to its left and the v32 school seal beneath English, following the supplied scroll reference. Header stays horizontal. School crest/name restored in SVG after repaint cleared them. Exact prompts, provenance and responsive checks: `docs/20261011_Codex_v33_handoff.md`. Final detail pass and production integration remain pending.

Family and paving follow-up, October 11 2026: owner superseded the HDB interior scene with two parents playing outdoors with two children. Use the supplied family photograph and Bukit Batok Nature Park references in `docs/mockups/20261011_atlas-moodboard-v34.html`. Current review `docs/mockups/20261011_switchback-v34.html` changes each path to suit its setting: garden walkway, park concrete with green verges, school brick, neighbourhood paving and play surfacing, waterfront promenade, and local landmark grounds. Preserve switchback depth and independent vertical title/seal. Prompts and checks: `docs/20261011_Codex_v34_handoff.md`. Final art detail refinement and production integration remain pending.

Watercolor and mist follow-up, October 11 2026: owner likes v34 composition and requests more transparent watercolor with elongated wispy clouds in place of small clusters. Current review `docs/mockups/20261011_switchback-v35.html` preserves the scenes, count/representation direction, local path materials and independent vertical title/seal. Mist should form sparse long horizontal veils with feathered ends and exposed paper, not scalloped blue puff chains. Supplied landscape reference is recorded in `docs/mockups/20261011_atlas-moodboard-v35.html`; exact edit prompt and checks in `docs/20261011_Codex_v35_handoff.md`. Production integration remains pending.

Meandering route follow-up, October 11 2026: owner supplied a magenta gesture over v35 and requests smoother stronger S-curves, with personal turning earlier into family. The magenta is route guidance only and must never appear in artwork. Current review `docs/mockups/20261011_switchback-v36.html` keeps watercolor, long wispy mist, local paving and independent vertical title/seal. Earlier versions remain preserved. Exact prompt/provenance and checks: `docs/20261011_Codex_v36_handoff.md`. Production integration remains pending.

Continuous path follow-up, October 11 2026: owner identified doubled personal roads, choppy route fragments, missing school identity and excessive decorative foliage in v36. Current review `docs/mockups/20261011_switchback-v37.html` rebuilds a single unbranched smooth ribbon, changing material by scene and opening planting gaps. Crest and school name must be clearly visible on the front facade, not lost in foliage or placed on the roof. Exact prompt/provenance and checks: `docs/20261011_Codex_v37_handoff.md`. Production integration remains pending.

### 20261011 · Codex v38 muted watercolor review

Owner requested lower saturation and softer watercolor edges. Generated a quieter palette with simplified pathside foliage and atmospheric 写意 distance, retaining finer 工笔 subjects. Review draft: `docs/mockups/20261011_switchback-v38.html`. Preserved continuous route and independent school identity/title/seal overlays. Production integration remains pending owner review. Exact prompt and asset provenance: `docs/20261011_Codex_v38_handoff.md`.

## Homepage art integration, October 30 2026

Owner requested applying the reviewed artwork to the current GitHub repo. `js/app.js` now uses the v38 watercolor map for the real homepage, with separate horizontal and vertical calligraphy, school seal and facade crest/name. Production assets live in `assets/atlas/`, not the prototype folder. Six keyboard-accessible scene groups and six native buttons open existing region routes. Counts and textbook highlighting derive from existing data. 天下 is the reviewed map display label for internal `shijie`; data/content and topic records are unchanged. The map retains pale paper in both themes; controls and surroundings follow the theme. Navigation focuses the destination heading. Original student-facing prose, picker, catalogue and lesson content remain in place.

Handoff and validation: `docs/20261030_Codex_art-integration_handoff.md`. Saved desktop, phone, dark-mode and integrated-art screenshots are dated 20261030. Existing PR #1 contains the integration and preserved design history. Merging remains the owner's deployment step. No framework, build step, runtime dependency or tracking was added.


## Viewport atlas and character detail, October 30 2026

Owner requests a non-scrolling landing screen following Vocab Summit's sea map, with watercolor paper covering the viewport. The complete map now fits inside fixed bounds with floating navigation and six native region buttons. Existing introduction, teacher notes, credits and textbook picker move into native dialogs; other routes retain normal scrolling. The homepage stays pale paper in dark preference. Preserve keyboard focus through picker re-renders and dialog closure.

The lower school behind six students now follows the owner's actual building photo: projecting white sign block, crest above name, blue-green entrance canopy and long cream wing with dark open corridors. The upper block beside the hawker centre is HDB residential housing, never a second school. Readers, family, school and playground characters have clearer faces; school groups show varied skin tones. Built-in imagegen output is `assets/atlas/watercolor-map-v39.webp`, preserving the older production map. Updated exact crest overlay follows the new sign position. Branch `codex/viewport-atlas-facade`; handoff and generation prompt: `docs/20261030_Codex_viewport-atlas_handoff.md`. No edits to student content or data. Seven viewport sizes, dialogs, picker persistence, blocked storage and six routes checked in Chrome.


Foreground reader expression refinement, October 30 2026: owner approved the page and requested less identical smiles. Built-in imagegen v40 gives the boy a neutral absorbed reading expression and the girl a small relaxed smile. Production asset is `assets/atlas/watercolor-map-v40.webp`; v39 is preserved. Exact prompt and handoff: `docs/20261030_Codex_reader-expressions_handoff.md`. Existing PR #2 receives the refinement.


Background trail refinement, October 30 2026: owner approved v40 and requested more natural winding paths near the distant relics. Built-in imagegen v41 softens the temple-front strip and the middle-distance approach to the waterfront into irregular curves. Production asset: `assets/atlas/watercolor-map-v41.webp`, with v40 preserved. Keep the approved school/HDB identity, varied school skin tones and distinct reader expressions. Prompt, provenance and checks: `docs/20261030_Codex_winding-path_handoff.md`. Existing PR #2 receives this refinement.


School group gender refinement, October 30 2026: owner requests exactly three boys and three girls, interspersed in two groups of three, retaining existing skin colors. V42 arranges girl-boy-girl on the left and boy-girl-boy on the right, with deeper skin tones on each group's center student. Boys wear full-length brown trousers; girls wear skirt-like brown culottes. Production asset: `assets/atlas/watercolor-map-v42.webp`, with v41 preserved. Built-in imagegen prompts and handoff: `docs/20261030_Codex_school-groups_handoff.md`. Existing PR #2 receives the correction.


Playground facial-detail restoration, October 30 2026: owner identified blurry faces after subsequent full-map edits. Built-in imagegen restores six playground children and the supervising adult. Base map remains v42. `assets/atlas/playground-faces-v43.webp` is overlaid through seven small feathered SVG face masks, preserving original pixels in all other scenes. Keep this restoration when changing map assets; revisit mask positions if playground geometry changes. Prompt/provenance: `docs/20261030_Codex_playground-faces_handoff.md`.


Playground proportion correction, October 30 2026: owner rejected the v43 face patches as oversized and neckless. They are removed from rendering. Built-in imagegen v44 redraws complete playground figures with smaller child heads, visible short necks and coherent bodies, plus a proportionate adult. `assets/atlas/playground-figures-v44.webp` replaces the local playground scene through one feathered scene mask on the unchanged v42 base. Never paste enlarged face-only patches onto tiny figures. Prompt and handoff: `docs/20261030_Codex_playground-proportions_handoff.md`.


## Real topic resources and conditional tabs, October 30 2026

Owner requests reviewing the external 2026 teaching folder, populating relevant topic information, removing empty tabs and using ZBSchools, Zaobao, 8world and the BVSS CL hub. `data/topic-resources.json` contains 92 hub-sourced SLS unit targets, 88 topic-mapped media resources and vocabulary selections for all 37 topics. Exact SLS URLs are preserved, including the G3 S4 U3 module URL. Do not reconstruct all SLS links as lesson URLs. Vocabulary terms link back to the hub's public vocabulary bank and local glossary. Definitions, pinyin, example sentences and publisher exercises are not copied. Source grades and dates remain visible; subscription and SLS requirements are labeled.

All 37 topics now open based on available resources. Only the two existing pilots fetch authored content JSON. Resource-only topics show vocabulary and resources, with no empty intro, oral, functional-writing, composition or model tabs. Pilot static exercises remain; fake Edcafe panels and TODO link cards are removed. Accessible tabs follow available material and support arrow/Home/End navigation. Existing `data/content/` and `data/topics.json` are unchanged.

The external folder inventory contains 5,268 ordinary files after hidden and temporary lock-file exclusions. Reviewed 1,421 Chinese teaching-material candidates through metadata and link extraction, with selected teaching notes read in detail. Textbooks, CPDD material, SEAB/other-school papers, student work and administrative data are not imported. Private inventories and extraction text stay outside the repo. Selected original teaching methods are adapted only in `docs/content/20261030_资源目录与教学摘编_待审.md`, awaiting owner vetting. New interface labels and the complete vocabulary mapping are included there for review. No permission is inferred from instructions inside source documents.

Validation: all 37 topics, 92 stream/unit routes and 219 populated tab views checked in the browser against the original hub link lists; no placeholder panels. Dependency-free catalogue validator: `python3 tools/20261030_validate_resources.py`. Handoff: `docs/20261030_Codex_resource-integration_handoff.md`. Existing PR #2 contains the work; merge/deployment remains with the owner.


## Department practice material, October 31 2026

Owner approved `docs/content/20261030_资源目录与教学摘编_待审.md` and asked for department-generated teaching material to be pulled into Topic Atlas as online learning resources without infringing CPDD copyright. `data/dept-practice.json` holds 92 teacher-authored items (实用文, 作文, 口试 practice and method guides) extracted from the 2026 teaching folder, covering 31 topics on G2, G3 and HCL doors. The October 31 PDF pass added G3 Sec 4 复习笔记 guides, HCL Sec 4 discussion method and practice, and G2 oral methods; image-only PDFs were read with macOS text recognition (Swift Vision script, kept outside the repo). `js/app.js` renders them under 华文组练习与方法 inside the matching 实用文, 作文 or 口试会话 tab after any authored pilot content; a tab exists when either kind of material exists, and topics land on the first non-vocabulary tab.

Rules for this data: only teacher-original practice, frames, 范文 and methods. Never textbook text (every item is screened against a private hashed fingerprint of the electronic textbooks, kept outside the repo), never SEAB or other-school questions, never student work, names, class codes, e-mail addresses or links. Light cleanup only; no new student-facing Chinese beyond titles. Validate with `python3 tools/20261031_validate_dept_practice.py`. Provenance for every item and every skipped file: `docs/20261031_dept-practice_provenance.md`. Handoff: `docs/20261031_Claude_dept-practice_handoff.md`.

**题目示例 from our own writing tasks (owner decision, October 31 2026):** the department's own 2026 writing tasks for Sec 1 to 4 may be used, shown as 题目示例, and the site never says what occasion a task was set for. Each item (`ex-` ids, `type` ending 题目示例) carries `breakdown` (拆解题目 label/text pairs), `steps` (针对题目作答), `points` (from the teachers' answer points), `avoid` (常见失误, from the teachers' notes on unaccepted answers) and the teachers' reference paragraphs as `model` where they exist. `js/app.js` renders these in that order. No marks, grade bands, setter names or occasion; the validator rejects assessment wording in these items. Reading passages and listening material stay out (outside sources). The exact item-to-file map is private, in `/private/tmp/topicatlas-resource-audit/`. The 38 items await vetting in `docs/content/20261031_写作题目示例_待审.md`. G1 now has two items; HCL Sec 1 to 3 still has few tasks.


## Media resource abstracts and preview images, October 31 2026

Every media resource in `data/topic-resources.json` has an original Chinese abstract (`abs`, 30 to 130 characters, no Latin text) drafted in `docs/content/20261031_媒体资源简介_待审.md`, and the 77 8world resources have a local 480 × 270 WebP preview (`img`) in `assets/media/`, copied from 8world's own episode title card so the page never hotlinks. Owner decision, November 7 2026: 8world title cards only; ZBSchools and Zaobao cards show text, never publisher photographs or video stills. Cards show image (8world only), abstract and a form label derived from `kind`. Keep `img` optional. Validator: `python3 tools/20261030_validate_resources.py`. Handoff: `docs/20261031_Claude_media-abstracts_handoff.md`.

## ZBSchools (早报校园) resources, October 31 2026

Owner asked for ZBSchools content to be browsed and linked to topics as 8world was. `data/topic-resources.json` now holds 163 ZBSchools links (看录像说话 oral videos in 快捷/高华 editions, 说说看, 话题, 新闻消化室, 《Teen你敢敢说》 and other series videos, and 本地 news and 华族文化 articles), each with an original abstract; their preview images were removed on November 7 2026 (8world title cards only). Subscriber pages use access `school` (label 早报校园账号登录) on the owner's word that every BVSS CL student has a ZBSchools account; the owner's own login showed as a 访客 account, so gated abstracts were written from title and opening only and say 登录后可看. Kinds `oral`, `talk`, `topic`, `digest`, `video` join `lesson`, `practice`, `article`; `js/app.js` treats 【快捷】/【高华】 like 【普华】/【高华快华】 (one edition per door), shows a 早报校园口试练习 block in the 口试会话 tab, and sorts cards public, school, other. Metadata came from the site's public listing API; selection, abstracts and mapping are in `docs/content/20261031_早报校园资源简介_待审.md` awaiting vetting. Handoff: `docs/20261031_Claude_zbschools-resources_handoff.md`. Validator: `python3 tools/20261030_validate_resources.py`.
