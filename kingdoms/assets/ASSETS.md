# LOLO KINGDOMS — Asset guide / دليل الأصول

## English
All replaceable art is listed in `assets/manifest.json`. The game asks for an asset by **id** (for example `building.house`).
To replace a placeholder, drop the new file in `assets/` and set its `file` in the manifest — no code changes.

| id | Use | Footprint / size |
|---|---|---|
| terrain.sand / terrain.grass / terrain.road | Ground and stone-road materials (tileable 256 px WebP) | 1 texture repeat = 4 m |
| building.castle | Main castle with walls and gate (gate faces +Z) | 6×6 tiles = 12×12 m |
| building.house | House | 2×2 tiles = 4×4 m |
| building.farm | Farm field + shed | 3×3 tiles = 6×6 m |
| building.warehouse | Warehouse / storage yard | 3×3 tiles = 6×6 m |
| building.woodcutter | Woodcutter hut | 2×2 tiles = 4×4 m |
| char.worker / char.farmer / char.builder / char.resident | Villagers | ~1.6 m tall |
| char.soldier / char.archer / char.spearman | Army and guards | ~1.6 m tall |

**Specs (all assets):** 1 unit = 1 m, one map tile = 2 m · origin at the bottom centre, front facing +Z · GLB preferred
(glTF + WebP/PNG accepted) · hand-painted base colour, no baked shadows or lights (the game sun comes from the north-west) ·
budgets: building ≤ 3k triangles (castle ≤ 12k), character ≤ 2.5k triangles, textures ≤ 1024 px (buildings) / 512 px
(characters, props) · closed meshes so shadows are correct · characters rigged to the KayKit Rig_Medium skeleton so the
existing animations (Idle_A, Walking_A, Running_A, Interact) play · original work only, no assets taken from other games.

**Testing:** open `asset-check.html` (same folder as the game). It renders every manifest asset with the game's lights and
scale, prints size in metres and triangle count, and turns a label red when a budget is exceeded.

## العربي
كل الرسومات القابلة للتبديل مكتوبة في `assets/manifest.json`. اللعبة بتطلب كل أصل باسمه (مثلًا `building.house`).
لما يوصل مجسم جديد: نحطه في فولدر `assets/` ونكتب اسمه في خانة `file` في الملف — من غير أي تعديل في الكود.

**المواصفات:** الوحدة = متر، المربع في الخريطة = 2 متر · نقطة الأصل في نص قاعدة المبنى والواجهة ناحية +Z ·
صيغة GLB (أو glTF) · ألوان مرسومة باليد من غير ظلال أو إضاءة مرسومة على الخامة · المبنى لحد 3 آلاف مثلث (القلعة لحد 12 ألف)
والشخصية لحد 2500 مثلث · الخامات لحد 1024 بكسل للمباني و512 للشخصيات · الشخصيات على هيكل KayKit Rig_Medium
عشان الحركات الحالية تشتغل · شغل أصلي فقط ومفيش أي أصول من ألعاب تانية.

**الاختبار:** افتح `asset-check.html` جنب اللعبة: بيعرض كل الأصول بإضاءة اللعبة ومقاسها، ويكتب المقاس بالمتر وعدد المثلثات،
ويلوّن الاسم بالأحمر لو الأصل أتقل من المسموح.

## Extra models and music (`assets/pack/`, `assets/music/`)
Files given by LOLO KIDS (Nov 2026). Where they are used: see `js/pack.js` and the commit message.

| file | used for | licence |
|---|---|---|
| `pack/war_pick.glb` | miners' pick | **CC BY 4.0** — "War Pick" by Polyfork (polyfork.dev) |
| `pack/war_hammer.glb` | barracks decoration | **CC BY 4.0** — "War Hammer" by Polyfork |
| `pack/hooked_blade.glb` | barracks decoration | **CC BY 4.0** — "Hooked Blade" by Polyfork |
| `pack/drum_stand.glb` | enemy camps | **CC BY 4.0** — "War Drum on Stand" by Polyfork |
| `pack/daimyo_lord.glb` | chief at the bandit fort | **CC BY 4.0** — "Daimyo Lord" by Polyfork |
| `pack/horse_barded.glb` | cavalry horse | CC0 — confirmed by LOLO KIDS (Nov 30, 2026) |
| `pack/horse_wild.glb` | wild horses near the castle | CC0 — confirmed by LOLO KIDS (Nov 30, 2026) |
| `pack/orc_berserker.glb` | camp bandits | CC0 — confirmed by LOLO KIDS (Nov 30, 2026) |
| `pack/dwarf_priest.glb` | hospital healer | CC0 — confirmed by LOLO KIDS (Nov 30, 2026) |
| `pack/chariot.glb`, `pack/stone_maul.glb` | barracks decoration | CC0 — confirmed by LOLO KIDS (Nov 30, 2026) |
| `pack/drum_cart.glb` | bandit fort | CC0 — confirmed by LOLO KIDS (Nov 30, 2026) |
| `music/kingdom.mp3` | kingdom music (from the untitled .ogg) | CC0 — confirmed by LOLO KIDS (Nov 30, 2026) |
| `music/battle.mp3` | battles ("Act of War") | CC0 — confirmed by LOLO KIDS (Nov 30, 2026) |
| `music/raid.mp3` | kingdom raids ("Loop_Jungle_War_Drums_00", Victory War & Battle Music Loops) | CC0 — confirmed by LOLO KIDS (Nov 30, 2026) |

CC BY 4.0 needs the credit line; it is shown in the game's Settings panel (`credits` in `js/i18n.js`).
Not used (modern / WWII look, doesn't fit the kingdom, or not for kids): aircrew pilot, field medic, camouflage net,
barbed wire, WWII terrain; "Lament of the War – MP3 Preview" (a store preview), "tank warrior" song.wav.
