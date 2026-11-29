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
