/**
 * Cut-aways: the stretches of a video where none of its people is on screen (the AI marks them). Comedy Shorts often
 * cut to a meme, a reaction or a close-up of something else for a moment. Drawing the cartoon scene
 * there would show an empty room, so each cut-away shows a meme from the Effects library, or (when
 * chosen) stays in the cartoon scene. The original footage is never shown: the cartoon is drawn
 * from scratch, so only the sound comes from the upload.
 */
export interface Cutaway {
  readonly start: number;
  readonly end: number;
}

/** What a cut-away shows: the empty cartoon scene, or a library meme (its id). */
export type CutawayChoice = 'scene' | { readonly memeId: string };

