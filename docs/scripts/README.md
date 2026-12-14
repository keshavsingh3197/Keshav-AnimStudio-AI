# Sample scripts

Ready-to-render 3D scripts. Paste one into Story Agent (or the automation 3D render) as the script, with dialogue on.

| File | What it is | Length |
|---|---|---|
| [rudra-lohar-mass-entry.txt](rudra-lohar-mass-entry.txt) | Original Hindi mass-hero story: a quiet village blacksmith stands up to a tyrant king. 3 scenes (village at night, temple in the storm, field at dawn), 5 characters. | ~90 s |

The format: `[SCENE]: setting | time | mood | IMAGE: prompt`, `[CAST]: Name | role | look`, then
`[Name]: (emotion, action, prop, shot) line`. Shot names the parser reads: `wide`, `closeup`,
`twoShot`, `lowDramatic`, `reaction`, `crashPunch`, `pushIn`, `overShoulder`, `drone`.

**Effects.** Add `| FX: ...` to a `[SCENE]` line for weather and atmosphere in that scene, drawn the same way on
every render engine: `rain`, `storm` (rain + lightning), `lightning`, `dust`, `smoke`, `fire` (embers + smoke),
`embers`, `flood`, `snow`, `fog` (up to 4 per scene). Each brings its sound too: rain hiss, thunder after every
flash, fire crackle, flood water, wind. On a dialogue line, `sfx:thunder` flashes lightning on that line,
`sfx:explosion` and `sfx:impact` shake the frame with a boom or a thud, and a strike (`punching`, `kicking`) on a
`crashPunch` shot shakes on each hit. Sound effects need ambient audio switched on.

**Header.** A `[HEADER]: text` line sets the small badge at the top of the video (`[HEADER]: none` hides it). Without
one, the badge appears only when the video names its genre (event type), so a story no longer wears a badge like
"AAJ KA ITIHAAS • ON THIS DAY" just because its theme came from the history palette. The Story Agent live movie reads
the same line (`[BADGE]:` and `[हेडर]:` work too), so it is never mistaken for a character; it draws no badge.

**Your own artwork (characters and backgrounds).** On the Live movie page, *Templates & files → Artwork prompts for this
script* downloads a sheet with a prompt and a file name for every character and every place. Make the pictures in any
image tool, then *Import artwork pack* and pick all the files at once. A file is matched by its name
(`character - Name.png`, `character 2.png`, `place - checkpost.png`, `scene 3.png`) and checked first: a character picture
must be one whole standing figure on plain white or a see-through background, a background at least 960 x 540. Character
pictures play in the 2D movie, cut into moving parts the way Vault characters are. For the 3D movie, a
`character - Name.glb` model replaces that character's built-in 3D body (it moves as a whole; its own limbs do not bend).
Everything is kept in this browser and travels inside the downloaded template.

**Checking a script's timing.** From `frontend/`, `npm run script:timeline -- ../spoof-scripts/pushpa-2-spoof-3d.txt --reference 10:03`
plans a script with the app's own parser and planner and prints, per scene, the length it asks for (`length=`), the length
it plays, when it starts, and when its last line and effect land. It exits with 1 when a scene drifts, a line's `at=` runs
past the end of its scene (the plan cuts it off there), or the movie misses `--reference` by more than `--max-drift`
seconds (0.5 unless you say). `--json` prints the same as data.

Use your own music (Suno tracks or the Shorts background music), not film songs.
