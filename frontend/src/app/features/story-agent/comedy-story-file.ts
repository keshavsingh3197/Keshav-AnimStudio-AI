import { StoryExportFile } from '../../core/models/story-agent.models';
import { STORY_FILE_MAX_BYTES } from './story-agent.utils';
import { readSingleStory } from './story-pack';

/** A pasted reply, read by the same parser as every other story import. */
export async function parseComedyStory(text: string, name?: string): Promise<StoryExportFile> {
  if (!text.trim()) throw new Error('Paste the complete JSON response first.');
  return readSingleStory(text, name);
}

export async function readComedyStoryUpload(file: File): Promise<{ story: StoryExportFile; text: string }> {
  if (file.size > STORY_FILE_MAX_BYTES) throw new Error(`"${file.name}" is too big to be a story file.`);
  const text = await file.text();
  return { story: await parseComedyStory(text, file.name), text };
}
