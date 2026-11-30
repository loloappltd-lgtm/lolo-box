# LOLO KINGDOMS — Arabic voice-over / التعليق الصوتي

All lines are Arabic (Egyptian dialect), played in both game languages. Put each recording here as **MP3**,
named exactly as below, in `assets/voice/ar/`. Keep each line short (under ~1.5 s), no music, no long silence.
A missing file is skipped (no error), so lines can be added one by one.

| File | When it plays | Line |
|---|---|---|
| select_1.mp3 | soldiers selected | أمرك يا سيدي! |
| select_2.mp3 | soldiers selected | جاهزين! |
| select_3.mp3 | soldiers selected | تحت أمرك! |
| move_1.mp3 | move order | حاضر! |
| move_2.mp3 | move order | ماشيين! |
| move_3.mp3 | move order | على طول يا قائد! |
| attack_1.mp3 | attack order | هجوووم! |
| attack_2.mp3 | attack order | للأمام! |
| attack_3.mp3 | attack order | يلا يا رجالة! |
| defend_1.mp3 | defend order | استعداد! |
| defend_2.mp3 | defend order | مكاننا… مش هنتحرك! |
| ready_1.mp3 | new soldier leaves the barracks | جاهز للخدمة! |
| ready_2.mp3 | new soldier leaves the barracks | تحت أمرك يا ملك! |
| built_1.mp3 | a building is finished | المبنى جاهز! |
| built_2.mp3 | a building is finished | برافو، خلصنا البنا! |
| levelup_1.mp3 | level up | مستوى جديد! برافو يا ملك! |
| gems_1.mp3 | gem chest opened | واو! جواهر! |
| win_1.mp3 | (reserved) battle won | كسبنا المعركة! |

On the server the lines can be made automatically with ElevenLabs (Egyptian voice): `kingdoms/tools/voice/make-voices.sh` (the owner types the key; see DEPLOY.md).
