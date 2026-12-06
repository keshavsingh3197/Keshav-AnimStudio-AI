import { EffectScopeId } from '../../core/models/effects.models';

export type ReactionExpression =
  // Love, romance & warmth
  | 'love'
  | 'flying_kiss'
  | 'heartbreak'
  | 'shy_blush'
  | 'hug_wholesome'
  // Laugh, joy & celebration
  | 'laughing'
  | 'rofl'
  | 'applause'
  | 'party_celebrate'
  // Desi Khadi / MJO & Tu-Tadak roast
  | 'angry'
  | 'takla'
  | 'surprised'
  | 'roast_burn'
  | 'popat_clown'
  | 'gossip_popcorn'
  // Viral climax & mid-video cutaways
  | 'dimag_hang'
  | 'khatam_tata'
  | 'emotional_damage'
  | 'mindblown'
  | 'facepalm'
  // Honey Badger, swag & deadpan
  | 'swag_shades'
  | 'unimpressed'
  | 'sus_side_eye'
  | 'evil_scheme'
  // Slapstick, Tank/Action & general story emotions
  | 'boom'
  | 'dizzy_bonk'
  | 'panic_scream'
  | 'sweat_nervous'
  | 'confused'
  | 'money_eyes'
  | 'whisper_secret'
  | 'sleepy_bored'
  | 'adaab'
  | 'hero_crown';

export interface ReactionPreset {
  readonly id: ReactionExpression;
  readonly icon: string;
  /** Clean library & AI-matching name (stored on EffectClip.Name). */
  readonly name: string;
  /** Selector label with icon. */
  readonly label: string;
  /** Default punchline overlay text on the sticker. */
  readonly defaultCaption: string;
  /** Usage details shown in the library and sent to AI comedy prompts. */
  readonly description: string;
  /** Comedy types & content scopes where this reaction belongs. */
  readonly scopes: readonly EffectScopeId[];
  /** Searchable emotion, comedy & meme tags (<= 12, matching server TagPattern). */
  readonly tags: readonly string[];
}

export const REACTION_PRESETS: readonly ReactionPreset[] = [
  // ---------------------------------------------------------------- Love & Romance
  {
    id: 'love',
    icon: '😍',
    name: 'Heart Eyes Love',
    label: '😍 Heart Eyes Love',
    defaultCaption: 'HAAYE PYAAR!',
    description: 'Glowing twin-heart eyes and rosy blush for crush reveals, romantic comedy twists, wholesome admiration, and adorable moments.',
    scopes: ['love-romance', 'comedy-all', 'family-clean', 'general-story'],
    tags: ['reaction', 'comedy', 'meme', 'love', 'loving', 'heart', 'romantic', 'crush', 'cute', 'happy'],
  },
  {
    id: 'flying_kiss',
    icon: '😘',
    name: 'Flying Kiss Hearts',
    label: '😘 Flying Kiss Hearts',
    defaultCaption: 'DIL LE LIYA!',
    description: 'Winking kiss blowing floating pink hearts — ideal for cheeky charm, flirty comedy payoffs, thank-you beats, and sweet outros.',
    scopes: ['love-romance', 'comedy-all', 'family-clean', 'general-story'],
    tags: ['reaction', 'comedy', 'meme', 'love', 'loving', 'kiss', 'wink', 'flirty', 'sweet', 'happy'],
  },
  {
    id: 'heartbreak',
    icon: '💔',
    name: 'Heartbreak Dhokha',
    label: '💔 Heartbreak Dhokha',
    defaultCaption: 'DHOKHA HO GAYA!',
    description: 'Cracked crimson heart with teary eyes for dramatic betrayal jokes, friend-zone twists, broken promises, and hilarious heartbreak.',
    scopes: ['love-romance', 'comedy-all', 'roast-and-twist', 'tu-tadak', 'general-story'],
    tags: ['reaction', 'comedy', 'meme', 'heartbreak', 'love', 'sad', 'betrayal', 'dhokha', 'dramatic', 'twist'],
  },
  {
    id: 'shy_blush',
    icon: '🥹',
    name: 'Shy Blush Cute',
    label: '🥹 Shy Blush Cute',
    defaultCaption: 'SHARMA GAYA!',
    description: 'Sparkling puppy eyes and warm rosy cheeks for shy compliments, innocent excuses, kids stories, and wholesome family comedy.',
    scopes: ['love-romance', 'family-clean', 'comedy-all', 'general-story'],
    tags: ['reaction', 'comedy', 'meme', 'shy', 'love', 'innocent', 'blush', 'cute', 'hopeful', 'family'],
  },
  {
    id: 'hug_wholesome',
    icon: '🥰',
    name: 'Dil Se Appreciation',
    label: '🥰 Dil Se Appreciation',
    defaultCaption: 'DIL JEET LIYA!',
    description: 'Warm smiling face surrounded by floating hearts for heartwarming climaxes, friendship bonds, supportive remarks, and feel-good endings.',
    scopes: ['love-romance', 'family-clean', 'general-story', 'comedy-all'],
    tags: ['reaction', 'comedy', 'meme', 'love', 'loving', 'wholesome', 'relieved', 'happy', 'sweet', 'family'],
  },

  // ---------------------------------------------------------------- Laugh & Celebration
  {
    id: 'laughing',
    icon: '😂',
    name: 'Belly Laugh',
    label: '😂 Belly Laugh',
    defaultCaption: 'HAHAHA!',
    description: 'Classic crescent-eyed wide grin laugh for snappy punchlines, buddy teasing, and upbeat comedic payoffs.',
    scopes: ['comedy-all', 'desi-khadi-sitcom', 'tu-tadak', 'family-clean'],
    tags: ['reaction', 'comedy', 'meme', 'laughing', 'laugh', 'funny', 'happy', 'punchline', 'joy'],
  },
  {
    id: 'rofl',
    icon: '🤣',
    name: 'ROFL Tears Laugh',
    label: '🤣 ROFL Tears Laugh',
    defaultCaption: 'HAS HAS KE PET DARD!',
    description: 'Tilted hysterical laugh with flying tear droplets for unstoppable roast bursts and climax laughter.',
    scopes: ['comedy-all', 'tu-tadak', 'roast-and-twist', 'desi-khadi-sitcom'],
    tags: ['reaction', 'comedy', 'meme', 'rofl', 'laughing', 'hilarious', 'tears', 'climax', 'roast'],
  },
  {
    id: 'applause',
    icon: '👏',
    name: 'Wah Wah Slow Clap',
    label: '👏 Wah Wah Slow Clap',
    defaultCaption: 'KYA BAAT HAI!',
    description: 'Comic clapping hands with golden bursts for sarcastic applause after an absurd boast or genuine victory celebrations.',
    scopes: ['comedy-all', 'roast-and-twist', 'tu-tadak', 'general-story'],
    tags: ['reaction', 'comedy', 'meme', 'clap', 'applause', 'sarcastic', 'proud', 'wah', 'celebration'],
  },
  {
    id: 'party_celebrate',
    icon: '🥳',
    name: 'Balle Balle Party',
    label: '🥳 Balle Balle Party',
    defaultCaption: 'PARTY TOH BANTI HAI!',
    description: 'Festive party hat, confetti shower, and excited grin for wins, quiz correct answers, festival cheers, and happy twists.',
    scopes: ['comedy-all', 'family-clean', 'general-story'],
    tags: ['reaction', 'comedy', 'meme', 'party', 'excited', 'celebration', 'happy', 'victory', 'confetti'],
  },

  // ---------------------------------------------------------------- Desi Khadi / MJO & Tu-Tadak Roast
  {
    id: 'angry',
    icon: '😡',
    name: 'MJO Fury Angry',
    label: '😡 MJO Fury Angry',
    defaultCaption: 'DIMAG KHARAB?!',
    description: 'Red-hot furious glare with steaming puff clouds — signature MJO and Khadi sitcom rage cut-off when someone messes up.',
    scopes: ['desi-khadi-sitcom', 'khadi-bhasha', 'tu-tadak', 'comedy-all'],
    tags: ['reaction', 'comedy', 'meme', 'angry', 'shouting', 'mjo', 'khadi', 'fury', 'rage', 'roast'],
  },
  {
    id: 'takla',
    icon: '🥚',
    name: 'Shiny Takla Shock',
    label: '🥚 Shiny Takla Shock',
    defaultCaption: 'TAKLA KAR DIYA?!',
    description: 'Sparkling bald dome with huge bug-eyes — tailor-made for barber salon gags, haircut disasters, and Desi sitcom shock twists.',
    scopes: ['desi-khadi-sitcom', 'khadi-bhasha', 'comedy-all'],
    tags: ['reaction', 'comedy', 'meme', 'takla', 'surprised', 'shock', 'barber', 'mjo', 'khadi', 'salon'],
  },
  {
    id: 'surprised',
    icon: '😲',
    name: 'Are Baawle Shock',
    label: '😲 Are Baawle Shock',
    defaultCaption: 'AREY BAAP RE!',
    description: 'Wide-eyed jaw-drop shock reaction for sudden plot twists, outrageous lies, and mid-video pattern interrupts.',
    scopes: ['comedy-all', 'desi-khadi-sitcom', 'khadi-bhasha', 'global-slapstick'],
    tags: ['reaction', 'comedy', 'meme', 'surprised', 'shock', 'shocked', 'are-baawle', 'mid-video', 'twist'],
  },
  {
    id: 'roast_burn',
    icon: '🔥',
    name: 'Savage Roast Burn',
    label: '🔥 Savage Roast Burn',
    defaultCaption: 'AAG LAGA DI!',
    description: 'Blazing comic flames around a savage smirk — drop right after a brutal 6-word comeback or tables-turned roast.',
    scopes: ['tu-tadak', 'roast-and-twist', 'desi-khadi-sitcom', 'comedy-all'],
    tags: ['reaction', 'comedy', 'meme', 'roast', 'fire', 'burn', 'savage', 'sarcastic', 'comeback', 'tu-tadak'],
  },
  {
    id: 'popat_clown',
    icon: '🤡',
    name: 'Popat Clown Fail',
    label: '🤡 Popat Clown Fail',
    defaultCaption: 'POPAT HO GAYA!',
    description: 'Red clown nose, colourful tufts, and goofy grin for when an overconfident braggart gets completely exposed.',
    scopes: ['tu-tadak', 'roast-and-twist', 'khadi-bhasha', 'comedy-all'],
    tags: ['reaction', 'comedy', 'meme', 'popat', 'clown', 'fail', 'roast', 'guilty', 'exposed', 'twist'],
  },
  {
    id: 'gossip_popcorn',
    icon: '🍿',
    name: 'Tamasha Popcorn Drama',
    label: '🍿 Tamasha Popcorn Drama',
    defaultCaption: 'DEKHO TAMASHA!',
    description: 'Wide gleeful eyes peeking over a striped popcorn tub — perfect for mohalla kalesh, chai tapri bystanders, and escalating drama.',
    scopes: ['desi-khadi-sitcom', 'khadi-bhasha', 'tu-tadak', 'comedy-all'],
    tags: ['reaction', 'comedy', 'meme', 'drama', 'dramatic', 'popcorn', 'gossip', 'tamasha', 'tapri', 'khadi'],
  },

  // ---------------------------------------------------------------- Viral Climax & Mid-Video Cutaways
  {
    id: 'dimag_hang',
    icon: '🌀',
    name: 'Dimag Hang Buffering',
    label: '🌀 Dimag Hang Buffering',
    defaultCaption: 'DIMAG HANG!',
    description: 'Spinning spiral-hypno eyes with buffering dots — matches dimag_hang cues when a character brain-freezes at an absurd excuse.',
    scopes: ['comedy-all', 'tu-tadak', 'desi-khadi-sitcom', 'roast-and-twist'],
    tags: ['reaction', 'comedy', 'meme', 'dimag-hang', 'confused', 'loading', 'freeze', 'mid-video', 'brain'],
  },
  {
    id: 'khatam_tata',
    icon: '💀',
    name: 'Khatam Tata Bye',
    label: '💀 Khatam Tata Bye',
    defaultCaption: 'KHATAM TATA BYE!',
    description: 'Comic knockout skull-and-X-eyes badge — matches khatam_tata_bye and Moye Moye climax endings when a scheme totally collapses.',
    scopes: ['comedy-all', 'roast-and-twist', 'tu-tadak', 'khadi-bhasha'],
    tags: ['reaction', 'comedy', 'meme', 'khatam', 'climax', 'ending', 'fail', 'moye-moye', 'twist'],
  },
  {
    id: 'emotional_damage',
    icon: '😭',
    name: 'Emotional Damage Cry',
    label: '😭 Emotional Damage Cry',
    defaultCaption: 'EMOTIONAL DAMAGE!',
    description: 'Waterfall crying streams with wobbly mouth — matches emotional_damage cues for melodramatic hurt pride and hilarious defeat.',
    scopes: ['comedy-all', 'roast-and-twist', 'honey-badger', 'tu-tadak'],
    tags: ['reaction', 'comedy', 'meme', 'emotional-damage', 'sad', 'crying', 'dramatic', 'climax', 'roast'],
  },
  {
    id: 'mindblown',
    icon: '🤯',
    name: 'Mind Blown Burst',
    label: '🤯 Mind Blown Burst',
    defaultCaption: 'GAJAB HO GAYA!',
    description: 'Explosive starburst halo with shock face for genius jugaad reveals, unbelievable facts, and massive plot twists.',
    scopes: ['comedy-all', 'general-story', 'roast-and-twist', 'global-slapstick'],
    tags: ['reaction', 'comedy', 'meme', 'mindblown', 'surprised', 'gajab', 'twist', 'genius', 'excited'],
  },
  {
    id: 'facepalm',
    icon: '🤦',
    name: 'Facepalm Kya Kar Diya',
    label: '🤦 Facepalm Kya Kar Diya',
    defaultCaption: 'KYA KAR DIYA!',
    description: 'Cartoon gloved hand slapping forehead for silly misunderstandings, hopeless friends, and classic comedy blunders.',
    scopes: ['comedy-all', 'desi-khadi-sitcom', 'family-clean', 'global-slapstick'],
    tags: ['reaction', 'comedy', 'meme', 'facepalm', 'disgusted', 'worried', 'blunder', 'fail', 'awkward'],
  },

  // ---------------------------------------------------------------- Honey Badger, Swag & Deadpan
  {
    id: 'swag_shades',
    icon: '😎',
    name: 'Unbothered Swag Shades',
    label: '😎 Unbothered Swag Shades',
    defaultCaption: "STILL DON'T CARE!",
    description: 'Crisp dark sunglasses and confident smirk — signature Honey Badger International unbothered attitude and thug-life mic-drop.',
    scopes: ['honey-badger', 'roast-and-twist', 'comedy-all', 'tank-series'],
    tags: ['reaction', 'comedy', 'meme', 'swag', 'honey-badger', 'proud', 'determined', 'calm', 'cool', 'boss'],
  },
  {
    id: 'unimpressed',
    icon: '😑',
    name: 'Deadpan Stare',
    label: '😑 Deadpan Stare',
    defaultCaption: 'SACH MEIN?',
    description: 'Flat horizontal brows and stone-cold stare for deadpan silence beats right before a savage comeback or unbothered Honey Badger look.',
    scopes: ['roast-and-twist', 'honey-badger', 'comedy-all', 'desi-khadi-sitcom'],
    tags: ['reaction', 'comedy', 'meme', 'deadpan', 'unimpressed', 'bored', 'sarcastic', 'calm', 'stare'],
  },
  {
    id: 'sus_side_eye',
    icon: '🧐',
    name: 'Suspicious Side-Eye',
    label: '🧐 Suspicious Side-Eye',
    defaultCaption: 'DAAL MEIN KALA!',
    description: 'Raised eyebrow, golden monocle, and sharp sideways glance for catching a bluff, shady excuses, or sneaky schemes.',
    scopes: ['roast-and-twist', 'tu-tadak', 'honey-badger', 'comedy-all'],
    tags: ['reaction', 'comedy', 'meme', 'suspicious', 'sus', 'sarcastic', 'confused', 'jealous', 'doubt'],
  },
  {
    id: 'evil_scheme',
    icon: '😈',
    name: 'Mischievous Prank Grin',
    label: '😈 Mischievous Prank Grin',
    defaultCaption: 'AB AAYEGA MAZA!',
    description: 'Playful purple horns and wicked cartoon grin for sneaky prank setups, mischievous plots, and cheeky villain-turn jokes.',
    scopes: ['comedy-all', 'global-slapstick', 'honey-badger', 'tu-tadak'],
    tags: ['reaction', 'comedy', 'meme', 'mischievous', 'prank', 'scheme', 'cheeky', 'plot'],
  },

  // ---------------------------------------------------------------- Global Slapstick, Tank & General Stories
  {
    id: 'boom',
    icon: '💥',
    name: 'Comic Dhamaka Bandook',
    label: '💥 Comic Dhamaka Bandook',
    defaultCaption: 'DHAMAKA!',
    description: 'Explosive red-and-gold comic starburst impact — ideal for Tank Series tiny-cannon twists, bandook beats, and slapstick crashes.',
    scopes: ['tank-series', 'global-slapstick', 'honey-badger', 'comedy-all'],
    tags: ['reaction', 'comedy', 'meme', 'boom', 'bandook', 'tank', 'action', 'impact', 'slapstick', 'dramatic'],
  },
  {
    id: 'dizzy_bonk',
    icon: '💫',
    name: 'Slapstick Bonk Stars',
    label: '💫 Slapstick Bonk Stars',
    defaultCaption: 'CHAKKAR AA GAYA!',
    description: 'Orbiting golden cartoon stars and spiral eyes over a dazed face — classic zero-dialogue slapstick bonk and collision aftermath.',
    scopes: ['global-slapstick', 'tank-series', 'family-clean', 'comedy-all'],
    tags: ['reaction', 'comedy', 'meme', 'slapstick', 'bonk', 'dizzy', 'ouch', 'hit', 'cartoon', 'tank'],
  },
  {
    id: 'panic_scream',
    icon: '😱',
    name: 'Panic Scream Run',
    label: '😱 Panic Scream Run',
    defaultCaption: 'BHAAGO RE!',
    description: 'Blue-tinted terrified brow, hands on cheeks, and wide scream — for chasing bees, angry bosses, horror-comedy, and sudden danger.',
    scopes: ['global-slapstick', 'honey-badger', 'family-clean', 'comedy-all', 'general-story'],
    tags: ['reaction', 'comedy', 'meme', 'scared', 'panic', 'worried', 'scream', 'run', 'slapstick'],
  },
  {
    id: 'sweat_nervous',
    icon: '😅',
    name: 'Awkward Caught Sweat',
    label: '😅 Awkward Caught Sweat',
    defaultCaption: 'FAS GAYE GURU!',
    description: 'Giant cartoon sweat drop with forced awkward grin for caught-red-handed moments, forgetting wallets at chai tapri, and nervous excuses.',
    scopes: ['comedy-all', 'khadi-bhasha', 'tu-tadak', 'family-clean'],
    tags: ['reaction', 'comedy', 'meme', 'awkward', 'nervous', 'guilty', 'worried', 'sweat', 'tapri'],
  },
  {
    id: 'confused',
    icon: '🤨',
    name: 'Confused Hein',
    label: '🤨 Confused Hein',
    defaultCaption: 'HEIN?!',
    description: 'Crooked brow and questioning mouth with floating question marks — for hilarious misunderstandings and bizarre logic.',
    scopes: ['comedy-all', 'family-clean', 'global-slapstick', 'general-story'],
    tags: ['reaction', 'comedy', 'meme', 'confused', 'what', 'hein', 'misunderstanding', 'question'],
  },
  {
    id: 'money_eyes',
    icon: '🤑',
    name: 'Paisa Bill Shock',
    label: '🤑 Paisa Bill Shock',
    defaultCaption: 'PAISA HI PAISA!',
    description: 'Bright green rupee-and-dollar eyes with cheeky grin — for bill dodging, lottery dreams, greedy bosses, and tapri udhaar gags.',
    scopes: ['comedy-all', 'khadi-bhasha', 'desi-khadi-sitcom', 'tu-tadak'],
    tags: ['reaction', 'comedy', 'meme', 'money', 'paisa', 'greedy', 'tapri', 'excited', 'rich', 'bill'],
  },
  {
    id: 'whisper_secret',
    icon: '🤫',
    name: 'Chup Reh Secret',
    label: '🤫 Chup Reh Secret',
    defaultCaption: 'KISI KO MAT BATANA!',
    description: 'Finger-to-lips shushing face for secret gossip, sneaky plans, whisper lines, and comic conspiracies.',
    scopes: ['comedy-all', 'family-clean', 'general-story', 'tu-tadak'],
    tags: ['reaction', 'comedy', 'meme', 'whispering', 'secret', 'gossip', 'shush', 'mischievous'],
  },
  {
    id: 'sleepy_bored',
    icon: '😴',
    name: 'Bored Snoring Zzz',
    label: '😴 Bored Snoring Zzz',
    defaultCaption: 'BOHOT BORING!',
    description: 'Closed eyes with cartoon snooze bubble and floating Zzz — for roasting long lectures, boring uncles, and bedtime transitions.',
    scopes: ['comedy-all', 'roast-and-twist', 'family-clean', 'general-story'],
    tags: ['reaction', 'comedy', 'meme', 'sleepy', 'bored', 'snore', 'zzz', 'roast', 'calm'],
  },
  {
    id: 'adaab',
    icon: '🙏',
    name: 'Royal Adaab Wah Taj',
    label: '🙏 Royal Adaab Wah Taj',
    defaultCaption: 'WAAH TAJ!',
    description: 'Golden royal crest with folded-hands namaste and adaab — for dance elegance, respectful greetings, devotional applause, and tributes.',
    scopes: ['devotional-royal', 'general-story', 'family-clean'],
    tags: ['reaction', 'royal', 'adaab', 'namaste', 'devotional', 'dance', 'wah', 'respect', 'calm'],
  },
  {
    id: 'hero_crown',
    icon: '👑',
    name: 'Boss King Entry',
    label: '👑 Boss King Entry',
    defaultCaption: 'APUN HI BOSS HAI!',
    description: 'Gleaming golden crown with radiant star eyes and proud grin — for hero mass entries, winning debates, and motivational triumphs.',
    scopes: ['comedy-all', 'honey-badger', 'tank-series', 'general-story'],
    tags: ['reaction', 'comedy', 'meme', 'king', 'boss', 'proud', 'determined', 'victory', 'hero', 'royal'],
  },
];

export function findReactionPreset(id: ReactionExpression): ReactionPreset {
  return REACTION_PRESETS.find((p) => p.id === id) ?? REACTION_PRESETS[0];
}

export function reactionsForScope(scope: EffectScopeId | 'all'): readonly ReactionPreset[] {
  if (scope === 'all') return REACTION_PRESETS;
  return REACTION_PRESETS.filter((p) => p.scopes.includes(scope));
}

// ---------------------------------------------------------------- Canvas helpers

function drawHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill: string,
  stroke?: string,
  rotation = 0,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.35);
  ctx.bezierCurveTo(-size * 0.05, -size * 0.25, -size * 0.95, -size * 0.2, -size * 0.95, size * 0.28);
  ctx.bezierCurveTo(-size * 0.95, size * 0.78, -size * 0.28, size * 1.02, 0, size * 1.25);
  ctx.bezierCurveTo(size * 0.28, size * 1.02, size * 0.95, size * 0.78, size * 0.95, size * 0.28);
  ctx.bezierCurveTo(size * 0.95, -size * 0.2, size * 0.05, -size * 0.25, 0, size * 0.35);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(4, size * 0.14);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points: number,
  fill: string,
  stroke?: string,
): void {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 6;
    ctx.stroke();
  }
  ctx.restore();
}

function drawSpiral(ctx: CanvasRenderingContext2D, cx: number, cy: number, maxR: number, stroke: string): void {
  ctx.save();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 10;
  ctx.beginPath();
  const turns = 2.6;
  const steps = 60;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = t * Math.PI * 2 * turns;
    const r = t * maxR;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawTearDrop(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, fill: string, angle = 0): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.bezierCurveTo(size * 0.72, -size * 0.1, size * 0.72, size * 0.8, 0, size);
  ctx.bezierCurveTo(-size * 0.72, size * 0.8, -size * 0.72, -size * 0.1, 0, -size);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.restore();
}

export function drawReaction(canvas: HTMLCanvasElement, expression: ReactionExpression, caption: string): void {
  canvas.width = 800;
  canvas.height = 800;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser cannot create a reaction graphic.');

  ctx.clearRect(0, 0, 800, 800);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#302039';
  ctx.lineWidth = 14;

  const line = (x1: number, y1: number, x2: number, y2: number): void => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  const ellipse = (x: number, y: number, rx: number, ry: number, fill: string, stroke?: string): void => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  };
  const blush = (y = 380, color = 'rgba(244, 63, 94, 0.42)'): void => {
    ellipse(255, y, 42, 24, color);
    ellipse(545, y, 42, 24, color);
  };

  // --- Backdrops & comic halos ---
  if (expression === 'boom' || expression === 'mindblown' || expression === 'roast_burn') {
    const spikes = expression === 'boom' ? 14 : 18;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
      const rad = i % 2 === 0 ? 345 : 230;
      const px = 400 + Math.cos(a) * rad;
      const py = 350 + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = expression === 'boom' ? '#ef4444' : expression === 'roast_burn' ? '#ea580c' : '#f97316';
    ctx.fill();
    ctx.stroke();
  }

  if (expression === 'boom') {
    const label = caption.trim() || 'DHAMAKA!';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 92px sans-serif';
    ctx.lineWidth = 16;
    ctx.strokeStyle = '#1e1b2e';
    ctx.fillStyle = '#fde047';
    ctx.strokeText(label, 400, 355, 580);
    ctx.fillText(label, 400, 355, 580);
    return;
  }

  // Devil horns behind head for evil_scheme
  if (expression === 'evil_scheme') {
    ctx.fillStyle = '#7e22ce';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(400 + dir * 135, 175);
      ctx.quadraticCurveTo(400 + dir * 235, 95, 400 + dir * 215, 42);
      ctx.quadraticCurveTo(400 + dir * 165, 90, 400 + dir * 92, 145);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Clown tufts behind head for popat_clown
  if (expression === 'popat_clown') {
    const tuftColors = ['#ef4444', '#f97316', '#3b82f6'];
    for (let i = 0; i < 3; i++) {
      ellipse(165, 255 + i * 52, 46, 38, tuftColors[i], '#302039');
      ellipse(635, 255 + i * 52, 46, 38, tuftColors[i], '#302039');
    }
  }

  // Rofl rotates the entire face playfully
  ctx.save();
  if (expression === 'rofl') {
    ctx.translate(400, 350);
    ctx.rotate(-0.24);
    ctx.translate(-400, -350);
  }

  // --- Base head / medallion ---
  let headFill: string | CanvasGradient = '#ffda58';
  if (expression === 'angry' || expression === 'roast_burn') headFill = '#f87171';
  else if (expression === 'adaab') headFill = '#7f1d1d';
  else if (expression === 'takla') headFill = '#f1c29b';
  else if (expression === 'evil_scheme') headFill = '#c084fc';
  else if (expression === 'khatam_tata') headFill = '#f1f5f9';
  else if (expression === 'popat_clown') headFill = '#fef9c3';
  else if (expression === 'panic_scream') {
    const grad = ctx.createLinearGradient(400, 120, 400, 580);
    grad.addColorStop(0, '#60a5fa');
    grad.addColorStop(0.5, '#fde047');
    grad.addColorStop(1, '#fbbf24');
    headFill = grad;
  } else if (expression === 'love' || expression === 'hug_wholesome' || expression === 'shy_blush' || expression === 'flying_kiss') {
    const grad = ctx.createRadialGradient(350, 260, 40, 400, 350, 250);
    grad.addColorStop(0, '#fef08a');
    grad.addColorStop(1, '#fbbf24');
    headFill = grad;
  }

  ctx.fillStyle = headFill;
  ctx.beginPath();
  ctx.arc(400, 350, 232, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = expression === 'adaab' ? '#facc15' : '#302039';
  ctx.stroke();
  ctx.strokeStyle = '#302039';

  // Glossy top-left cartoon highlight on most heads
  if (expression !== 'adaab' && expression !== 'takla' && expression !== 'khatam_tata') {
    ctx.save();
    ctx.translate(310, 200);
    ctx.rotate(-0.35);
    ellipse(0, 0, 56, 22, 'rgba(255,255,255,0.42)');
    ctx.restore();
  }

  // --- Expression details ---
  switch (expression) {
    case 'love': {
      blush(392, 'rgba(244, 63, 94, 0.5)');
      drawHeart(ctx, 316, 264, 58, '#e11d48', '#4c0519', -0.14);
      drawHeart(ctx, 484, 264, 58, '#e11d48', '#4c0519', 0.14);
      // Big joyful romantic smile
      ctx.beginPath();
      ctx.moveTo(312, 418);
      ctx.quadraticCurveTo(400, 526, 488, 418);
      ctx.closePath();
      ctx.fillStyle = '#881337';
      ctx.fill();
      ctx.stroke();
      // Floating love hearts around face
      drawHeart(ctx, 152, 165, 34, '#fb7185', '#881337', -0.25);
      drawHeart(ctx, 646, 152, 38, '#f43f5e', '#881337', 0.22);
      drawHeart(ctx, 658, 430, 26, '#fda4af', '#881337', 0.15);
      break;
    }

    case 'flying_kiss': {
      blush(388, 'rgba(244, 63, 94, 0.45)');
      // Left open sparkling eye
      ellipse(316, 305, 28, 34, '#302039');
      ellipse(306, 293, 10, 12, '#ffffff');
      // Right cheeky wink arc
      ctx.beginPath();
      ctx.arc(486, 316, 36, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      // Pursed kiss lips ("3" shape)
      ctx.beginPath();
      ctx.arc(415, 422, 22, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.arc(415, 458, 22, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      // Flying hearts stream
      drawHeart(ctx, 515, 412, 40, '#e11d48', '#4c0519', 0.18);
      drawHeart(ctx, 616, 350, 32, '#f43f5e', '#881337', 0.28);
      drawHeart(ctx, 672, 268, 22, '#fb7185', '#881337', -0.15);
      break;
    }

    case 'heartbreak': {
      // Teary downturned eyes
      line(270, 255, 355, 232);
      line(530, 255, 445, 232);
      ellipse(320, 310, 28, 34, '#302039');
      ellipse(480, 310, 28, 34, '#302039');
      ellipse(312, 298, 10, 10, '#ffffff');
      ellipse(472, 298, 10, 10, '#ffffff');
      drawTearDrop(ctx, 285, 385, 22, '#38bdf8', 0.12);
      drawTearDrop(ctx, 515, 385, 22, '#38bdf8', -0.12);
      // Sad quivering frown
      ctx.beginPath();
      ctx.moveTo(336, 468);
      ctx.quadraticCurveTo(400, 412, 464, 468);
      ctx.stroke();
      // Giant cracked heart badge on top-right
      drawHeart(ctx, 612, 165, 66, '#dc2626', '#450a0a', 0.14);
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(618, 175);
      ctx.lineTo(598, 206);
      ctx.lineTo(622, 226);
      ctx.lineTo(604, 258);
      ctx.stroke();
      ctx.strokeStyle = '#302039';
      ctx.lineWidth = 14;
      break;
    }

    case 'shy_blush': {
      blush(382, 'rgba(251, 113, 133, 0.62)');
      // Big sparkling puppy eyes
      ellipse(318, 308, 42, 48, '#1e1b2e');
      ellipse(482, 308, 42, 48, '#1e1b2e');
      ellipse(304, 288, 17, 20, '#ffffff');
      ellipse(468, 288, 17, 20, '#ffffff');
      ellipse(332, 326, 9, 9, '#ffffff');
      ellipse(496, 326, 9, 9, '#ffffff');
      // Soft shy eyebrows
      line(276, 232, 344, 218);
      line(524, 232, 456, 218);
      // Tiny sweet smile
      ctx.beginPath();
      ctx.arc(400, 434, 34, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
      // Cute sparkle stars
      drawStar(ctx, 162, 188, 28, 11, 4, '#fde047', '#ca8a04');
      drawStar(ctx, 640, 200, 24, 9, 4, '#fda4af', '#be123c');
      break;
    }

    case 'hug_wholesome': {
      blush(376, 'rgba(244, 63, 94, 0.5)');
      // Warm happy closed-arc eyes
      ctx.beginPath();
      ctx.arc(318, 316, 36, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(482, 316, 36, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      // Warm gentle grin
      ctx.beginPath();
      ctx.arc(400, 396, 72, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      // Ring of floating warm hearts
      drawHeart(ctx, 175, 222, 36, '#f43f5e', '#881337', -0.25);
      drawHeart(ctx, 628, 220, 36, '#fb7185', '#881337', 0.25);
      drawHeart(ctx, 215, 492, 30, '#e11d48', '#881337', -0.15);
      drawHeart(ctx, 592, 488, 30, '#f43f5e', '#881337', 0.18);
      break;
    }

    case 'laughing': {
      blush(370, 'rgba(244, 63, 94, 0.36)');
      line(280, 280, 330, 310);
      line(330, 310, 280, 335);
      line(520, 280, 470, 310);
      line(470, 310, 520, 335);
      ctx.beginPath();
      ctx.moveTo(302, 405);
      ctx.quadraticCurveTo(400, 560, 498, 405);
      ctx.closePath();
      ctx.fillStyle = '#7d263a';
      ctx.fill();
      ctx.stroke();
      // Tongue
      ellipse(400, 466, 46, 22, '#fb7185');
      break;
    }

    case 'rofl': {
      line(276, 276, 334, 308);
      line(334, 308, 276, 338);
      line(524, 276, 466, 308);
      line(466, 308, 524, 338);
      ctx.beginPath();
      ctx.moveTo(295, 400);
      ctx.quadraticCurveTo(400, 575, 505, 400);
      ctx.closePath();
      ctx.fillStyle = '#7d263a';
      ctx.fill();
      ctx.stroke();
      ellipse(400, 468, 52, 26, '#fb7185');
      // Flying laugh tears
      drawTearDrop(ctx, 215, 345, 32, '#38bdf8', -0.95);
      drawTearDrop(ctx, 585, 345, 32, '#38bdf8', 0.95);
      break;
    }

    case 'applause': {
      // Proud happy eyes + grin
      ctx.beginPath();
      ctx.arc(320, 290, 30, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(480, 290, 30, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(400, 355, 68, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      // Comic clapping hands at lower foreground
      ctx.save();
      ctx.translate(362, 505);
      ctx.rotate(-0.28);
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.roundRect(-42, -72, 84, 130, 36);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.translate(438, 505);
      ctx.rotate(0.28);
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.roundRect(-42, -72, 84, 130, 36);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      // Clap shock lines
      ctx.strokeStyle = '#facc15';
      line(400, 396, 400, 424);
      line(340, 412, 362, 434);
      line(460, 412, 438, 434);
      ctx.strokeStyle = '#302039';
      break;
    }

    case 'party_celebrate': {
      // Striped party hat on top
      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.moveTo(315, 165);
      ctx.lineTo(400, 24);
      ctx.lineTo(485, 165);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ellipse(400, 24, 24, 24, '#fde047', '#302039');
      // Joyful eyes + big grin
      ctx.beginPath();
      ctx.arc(320, 310, 34, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(480, 310, 34, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(306, 412);
      ctx.quadraticCurveTo(400, 534, 494, 412);
      ctx.closePath();
      ctx.fillStyle = '#881337';
      ctx.fill();
      ctx.stroke();
      // Confetti pieces
      drawStar(ctx, 162, 180, 28, 12, 5, '#38bdf8', '#0369a1');
      drawStar(ctx, 642, 175, 30, 13, 5, '#a855f7', '#581c87');
      drawStar(ctx, 150, 430, 24, 10, 5, '#4ade80', '#166534');
      drawStar(ctx, 648, 426, 26, 11, 5, '#fb923c', '#9a3412');
      break;
    }

    case 'angry': {
      line(265, 225, 360, 275);
      line(535, 225, 440, 275);
      ellipse(320, 315, 28, 34, '#302039');
      ellipse(480, 315, 28, 34, '#302039');
      ctx.beginPath();
      ctx.moveTo(300, 465);
      ctx.quadraticCurveTo(400, 395, 500, 465);
      ctx.closePath();
      ctx.fillStyle = '#7f1d1d';
      ctx.fill();
      ctx.stroke();
      ellipse(150, 175, 42, 26, '#ffffff', '#302039');
      ellipse(650, 175, 42, 26, '#ffffff', '#302039');
      break;
    }

    case 'takla': {
      ctx.fillStyle = '#1e1b2e';
      ctx.beginPath();
      ctx.arc(178, 325, 34, 0, Math.PI * 2);
      ctx.arc(622, 325, 34, 0, Math.PI * 2);
      ctx.fill();
      ellipse(340, 195, 52, 24, 'rgba(255,255,255,0.85)');
      ctx.strokeStyle = '#facc15';
      line(500, 115, 500, 165);
      line(475, 140, 525, 140);
      ctx.strokeStyle = '#302039';
      ellipse(320, 315, 34, 46, '#ffffff', '#302039');
      ellipse(480, 315, 34, 46, '#ffffff', '#302039');
      ellipse(320, 318, 16, 22, '#111827');
      ellipse(480, 318, 16, 22, '#111827');
      ellipse(400, 455, 44, 58, '#7f1d1d', '#302039');
      break;
    }

    case 'roast_burn': {
      // Savage confident angled brows & glowing eyes
      line(270, 248, 360, 276);
      line(530, 248, 440, 276);
      ellipse(320, 314, 30, 24, '#fef08a', '#302039');
      ellipse(480, 314, 30, 24, '#fef08a', '#302039');
      ellipse(326, 314, 12, 14, '#1e1b2e');
      ellipse(486, 314, 12, 14, '#1e1b2e');
      // Cheeky savage smirk
      ctx.beginPath();
      ctx.moveTo(318, 445);
      ctx.quadraticCurveTo(420, 476, 500, 412);
      ctx.stroke();
      // Foreground comic flame licks
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(220, 560);
      ctx.quadraticCurveTo(255, 465, 295, 545);
      ctx.quadraticCurveTo(335, 490, 365, 565);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(435, 565);
      ctx.quadraticCurveTo(475, 480, 515, 545);
      ctx.quadraticCurveTo(550, 465, 585, 560);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'popat_clown': {
      // Goofy arched brows & wide eyes
      ctx.beginPath();
      ctx.arc(320, 255, 34, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(480, 255, 34, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ellipse(320, 308, 28, 34, '#302039');
      ellipse(480, 308, 28, 34, '#302039');
      ellipse(314, 296, 9, 10, '#ffffff');
      ellipse(474, 296, 9, 10, '#ffffff');
      // Big red clown nose
      ellipse(400, 372, 42, 40, '#dc2626', '#302039');
      ellipse(386, 358, 12, 10, 'rgba(255,255,255,0.65)');
      // Painted red clown smile
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.arc(400, 392, 106, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
      ctx.strokeStyle = '#302039';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(400, 392, 106, 0.22 * Math.PI, 0.78 * Math.PI);
      ctx.stroke();
      ctx.lineWidth = 14;
      break;
    }

    case 'gossip_popcorn': {
      // Wide gleeful eyes watching drama
      ellipse(320, 280, 36, 44, '#ffffff', '#302039');
      ellipse(480, 280, 36, 44, '#ffffff', '#302039');
      ellipse(330, 282, 16, 20, '#1e1b2e');
      ellipse(490, 282, 16, 20, '#1e1b2e');
      // Striped red-and-white popcorn tub in front of lower face
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(295, 425);
      ctx.lineTo(505, 425);
      ctx.lineTo(476, 585);
      ctx.lineTo(324, 585);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(342, 428, 36, 152);
      ctx.fillRect(422, 428, 36, 152);
      ctx.stroke();
      // Fluffy yellow popcorn puffs
      for (const [px, py] of [[322, 412], [362, 396], [400, 388], [438, 396], [478, 412]]) {
        ellipse(px, py, 28, 24, '#fef08a', '#302039');
      }
      break;
    }

    case 'dimag_hang': {
      // Spiral dizzy eyes
      drawSpiral(ctx, 316, 308, 44, '#302039');
      drawSpiral(ctx, 484, 308, 44, '#302039');
      // Wobbly confused mouth
      ctx.beginPath();
      ctx.moveTo(332, 448);
      ctx.bezierCurveTo(366, 420, 386, 476, 418, 448);
      ctx.bezierCurveTo(444, 426, 456, 464, 476, 444);
      ctx.stroke();
      // Buffering ring badge above head
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const alpha = 0.25 + (i / 8) * 0.75;
        ellipse(400 + Math.cos(a) * 44, 96 + Math.sin(a) * 44, 10, 10, `rgba(56, 189, 248, ${alpha.toFixed(2)})`);
      }
      break;
    }

    case 'khatam_tata': {
      // Comic X knockout eyes
      line(284, 274, 356, 346);
      line(356, 274, 284, 346);
      line(444, 274, 516, 346);
      line(516, 274, 444, 346);
      // Gritted comic skull teeth box
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(322, 422, 156, 72, 22);
      ctx.fill();
      ctx.stroke();
      line(362, 422, 362, 494);
      line(400, 422, 400, 494);
      line(438, 422, 438, 494);
      break;
    }

    case 'emotional_damage': {
      // Flowing blue tear waterfalls
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(286, 332, 58, 222);
      ctx.fillRect(456, 332, 58, 222);
      // Squeezed closed crying eyes
      line(276, 286, 352, 316);
      line(276, 336, 352, 316);
      line(524, 286, 448, 316);
      line(524, 336, 448, 316);
      // Big wailing mouth
      ctx.beginPath();
      ctx.moveTo(324, 480);
      ctx.quadraticCurveTo(400, 392, 476, 480);
      ctx.closePath();
      ctx.fillStyle = '#7f1d1d';
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'facepalm': {
      line(285, 290, 350, 290);
      line(450, 290, 515, 290);
      ellipse(400, 445, 36, 22, '#302039');
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(330, 145, 145, 165, 48);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'swag_shades': {
      // Bold sunglasses with white diagonal shine
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(225, 260, 158, 96, 20);
      ctx.roundRect(417, 260, 158, 96, 20);
      ctx.fill();
      ctx.stroke();
      // Bridge
      ctx.lineWidth = 18;
      line(382, 294, 418, 294);
      // Glossy diagonal glare stripes
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 12;
      line(255, 336, 295, 280);
      line(447, 336, 487, 280);
      ctx.strokeStyle = '#302039';
      ctx.lineWidth = 14;
      // Confident half-smirk
      ctx.beginPath();
      ctx.moveTo(332, 446);
      ctx.quadraticCurveTo(418, 470, 492, 418);
      ctx.stroke();
      drawStar(ctx, 592, 232, 30, 10, 4, '#fde047', '#ca8a04');
      break;
    }

    case 'sus_side_eye': {
      // Left flat brow, right arched brow
      line(276, 250, 354, 258);
      ctx.beginPath();
      ctx.arc(482, 245, 38, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      // Eyes looking sideways right
      ellipse(320, 312, 36, 30, '#ffffff', '#302039');
      ellipse(480, 312, 36, 30, '#ffffff', '#302039');
      ellipse(336, 314, 15, 17, '#111827');
      ellipse(496, 314, 15, 17, '#111827');
      // Golden monocle around right eye
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(482, 312, 56, 0, Math.PI * 2);
      ctx.stroke();
      line(538, 324, 558, 495);
      ctx.strokeStyle = '#302039';
      ctx.lineWidth = 14;
      // Skeptical flat mouth
      line(348, 452, 452, 440);
      break;
    }

    case 'evil_scheme': {
      line(266, 236, 358, 274);
      line(534, 236, 442, 274);
      ellipse(320, 312, 26, 30, '#fef08a', '#302039');
      ellipse(480, 312, 26, 30, '#fef08a', '#302039');
      ellipse(322, 312, 11, 16, '#1e1b2e');
      ellipse(482, 312, 11, 16, '#1e1b2e');
      // Wide wicked grin
      ctx.beginPath();
      ctx.moveTo(290, 412);
      ctx.quadraticCurveTo(400, 520, 510, 412);
      ctx.quadraticCurveTo(400, 452, 290, 412);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'dizzy_bonk': {
      // Spiral dazed eyes + open dizzy mouth
      drawSpiral(ctx, 316, 316, 38, '#302039');
      drawSpiral(ctx, 484, 316, 38, '#302039');
      ellipse(400, 452, 36, 44, '#7d263a', '#302039');
      // Orbiting halo ring & golden bonk stars above head
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(400, 128, 175, 42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#302039';
      ctx.lineWidth = 14;
      drawStar(ctx, 235, 132, 32, 14, 5, '#fde047', '#b45309');
      drawStar(ctx, 400, 88, 36, 15, 5, '#fbbf24', '#b45309');
      drawStar(ctx, 565, 132, 32, 14, 5, '#fde047', '#b45309');
      break;
    }

    case 'panic_scream': {
      ellipse(320, 294, 36, 48, '#ffffff', '#302039');
      ellipse(480, 294, 36, 48, '#ffffff', '#302039');
      ellipse(320, 294, 12, 16, '#111827');
      ellipse(480, 294, 12, 16, '#111827');
      ellipse(400, 452, 54, 78, '#7f1d1d', '#302039');
      // Hands pressed on cheeks
      ellipse(212, 438, 42, 68, '#fde68a', '#302039');
      ellipse(588, 438, 42, 68, '#fde68a', '#302039');
      break;
    }

    case 'sweat_nervous': {
      // Worried angled brows + tight eyes
      line(272, 246, 344, 224);
      line(528, 246, 456, 224);
      ctx.beginPath();
      ctx.arc(320, 314, 32, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(480, 314, 32, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      // Forced nervous clenched teeth grin
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(306, 412, 188, 64, 28);
      ctx.fill();
      ctx.stroke();
      line(306, 444, 494, 444);
      // Giant cartoon sweat drop on forehead
      drawTearDrop(ctx, 545, 228, 46, '#38bdf8', 0.14);
      break;
    }

    case 'money_eyes': {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 104px sans-serif';
      ctx.fillStyle = '#15803d';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 8;
      ctx.strokeText('₹', 318, 308);
      ctx.fillText('₹', 318, 308);
      ctx.strokeText('$', 484, 308);
      ctx.fillText('$', 484, 308);
      ctx.strokeStyle = '#302039';
      ctx.lineWidth = 14;
      // Wide greedy grin + green money tongue
      ctx.beginPath();
      ctx.moveTo(304, 412);
      ctx.quadraticCurveTo(400, 526, 496, 412);
      ctx.closePath();
      ctx.fillStyle = '#7d263a';
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.roundRect(364, 448, 72, 74, [8, 8, 34, 34]);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'whisper_secret': {
      // Raised curious brows + side-glancing eyes
      line(276, 236, 348, 224);
      line(524, 236, 452, 224);
      ellipse(320, 304, 26, 30, '#302039');
      ellipse(480, 304, 26, 30, '#302039');
      ellipse(314, 294, 8, 8, '#ffffff');
      ellipse(474, 294, 8, 8, '#ffffff');
      // Small "oo" mouth
      ellipse(400, 442, 24, 26, '#7d263a', '#302039');
      // Shushing index finger over lips
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.roundRect(374, 396, 52, 165, 26);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'sleepy_bored': {
      // Closed sleepy U-eyes
      ctx.beginPath();
      ctx.arc(320, 314, 34, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(480, 314, 34, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.stroke();
      // Small open snore mouth + translucent sleep bubble
      ellipse(400, 448, 26, 32, '#7d263a', '#302039');
      ellipse(462, 434, 38, 34, 'rgba(186, 230, 253, 0.72)', '#0284c7');
      // Floating Zzz
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#0c4a6e';
      ctx.lineWidth = 8;
      ctx.textAlign = 'center';
      ctx.font = '900 58px sans-serif';
      ctx.strokeText('Z', 562, 206);
      ctx.fillText('Z', 562, 206);
      ctx.font = '900 76px sans-serif';
      ctx.strokeText('Z', 626, 134);
      ctx.fillText('Z', 626, 134);
      ctx.strokeStyle = '#302039';
      ctx.lineWidth = 14;
      break;
    }

    case 'adaab': {
      ctx.beginPath();
      ctx.arc(400, 350, 198, 0, Math.PI * 2);
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#fbbf24';
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 168px sans-serif';
      ctx.fillStyle = '#fef3c7';
      ctx.fillText('🙏', 400, 348);
      break;
    }

    case 'hero_crown': {
      // Golden royal crown atop head
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(270, 178);
      ctx.lineTo(292, 64);
      ctx.lineTo(354, 126);
      ctx.lineTo(400, 46);
      ctx.lineTo(446, 126);
      ctx.lineTo(508, 64);
      ctx.lineTo(530, 178);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ellipse(400, 132, 14, 14, '#dc2626');
      ellipse(322, 142, 11, 11, '#2563eb');
      ellipse(478, 142, 11, 11, '#2563eb');
      // Star eyes + proud grin
      drawStar(ctx, 320, 308, 42, 19, 5, '#ea580c', '#302039');
      drawStar(ctx, 480, 308, 42, 19, 5, '#ea580c', '#302039');
      ctx.beginPath();
      ctx.moveTo(310, 418);
      ctx.quadraticCurveTo(400, 520, 490, 418);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.stroke();
      break;
    }

    default: {
      // surprised, mindblown, confused, unimpressed
      ellipse(320, 305, 24, expression === 'surprised' || expression === 'mindblown' ? 40 : 28, '#302039');
      ellipse(480, 305, 24, expression === 'surprised' || expression === 'mindblown' ? 40 : 28, '#302039');
      if (expression === 'surprised' || expression === 'mindblown') {
        ellipse(400, 445, 46, 62, '#7d263a', '#302039');
        line(285, 225, 350, 210);
        line(450, 210, 515, 225);
      } else if (expression === 'confused') {
        line(275, 225, 350, 245);
        line(450, 245, 515, 220);
        ctx.beginPath();
        ctx.moveTo(355, 455);
        ctx.quadraticCurveTo(400, 415, 450, 455);
        ctx.stroke();
        // Floating question marks
        ctx.fillStyle = '#a855f7';
        ctx.strokeStyle = '#3b0764';
        ctx.lineWidth = 8;
        ctx.textAlign = 'center';
        ctx.font = '900 84px sans-serif';
        ctx.strokeText('?', 635, 195);
        ctx.fillText('?', 635, 195);
        ctx.strokeStyle = '#302039';
        ctx.lineWidth = 14;
      } else {
        line(280, 245, 355, 245);
        line(445, 245, 520, 245);
        line(355, 440, 445, 440);
      }
      break;
    }
  }

  ctx.restore();

  if (caption.trim()) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 58px sans-serif';
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#1e1b2e';
    ctx.fillStyle = '#ffffff';
    ctx.strokeText(caption.trim(), 400, 690, 740);
    ctx.fillText(caption.trim(), 400, 690, 740);
  }
}

export function generateReactionFile(expression: ReactionExpression, caption: string): File {
  const canvas = document.createElement('canvas');
  drawReaction(canvas, expression, caption);
  const dataUrl = canvas.toDataURL('image/png');
  if (!dataUrl.startsWith('data:image/png;base64,')) {
    throw new Error('PNG encoding failed in this browser.');
  }
  const bytes = Uint8Array.from(atob(dataUrl.split(',')[1]), (ch) => ch.charCodeAt(0));
  return new File([bytes], `reaction-${expression}.png`, { type: 'image/png' });
}
