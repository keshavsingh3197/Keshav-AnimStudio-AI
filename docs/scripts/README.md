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
"AAJ KA ITIHAAS • ON THIS DAY" just because its theme came from the history palette.

Use your own music (Suno tracks or the Shorts background music), not film songs.
