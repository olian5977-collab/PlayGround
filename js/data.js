// CHAOSSCAPES: THE LAST REALITY — Content database
// All worlds, levels, bosses, powers, achievements and sanctuary content.

export const GAME_TITLE = 'CHAOSSCAPES';
export const GAME_SUBTITLE = 'THE LAST REALITY';

export const GEM_NAMES = ['Ember', 'Solar', 'Tide', 'Frost', 'Verdant', 'Void'];
export const GEM_LETTERS = ['E', 'S', 'T', 'F', 'V', 'X'];

// Six crystal families, coloured per dimension in art.js.
export const COLORS = [
  { id: 0, name: 'Ember', hex: '#ff5a3c', light: '#ffc37a', dark: '#8c1616' },
  { id: 1, name: 'Solar', hex: '#ffc23c', light: '#fff3b0', dark: '#9c5a08' },
  { id: 2, name: 'Tide', hex: '#3cc8ff', light: '#c7f5ff', dark: '#0a4f85' },
  { id: 3, name: 'Frost', hex: '#9b8cff', light: '#e0dbff', dark: '#3e2d92' },
  { id: 4, name: 'Verdant', hex: '#48e08a', light: '#c9ffd9', dark: '#0c6a3a' },
  { id: 5, name: 'Void', hex: '#e06bff', light: '#ffc9ff', dark: '#651b83' }
];

export const POWERS = {
  rocket: {
    id: 'rocket', name: 'Rocket', short: 'ROW BLASTER', cost: 35, unlock: 1,
    desc: 'A precision warhead clears a single row. No chain reaction.',
    color: '#ff9d4a', icon: 'rocket'
  },
  mega: {
    id: 'mega', name: 'Mega Bomb', short: 'AREA BLAST', cost: 55, unlock: 1,
    desc: 'Detonates a compact 3x3 crater. Aim it where it matters.',
    color: '#ff4d6d', icon: 'bomb'
  },
  lightning: {
    id: 'lightning', name: 'Lightning Storm', short: 'CHAIN STRIKE', cost: 65, unlock: 4,
    desc: 'Calls down six bolts. Devastating to the board, resisted by bosses.',
    color: '#63d9ff', icon: 'bolt'
  },
  blackhole: {
    id: 'blackhole', name: 'Black Hole', short: 'GRAVITY WELL', cost: 75, unlock: 8,
    desc: 'Collapses a 3x3 gravity well, pulling nearby crystals toward the centre.',
    color: '#b48cff', icon: 'hole'
  },
  meteor: {
    id: 'meteor', name: 'Meteor Strike', short: 'ORBITAL HIT', cost: 90, unlock: 16, charges: 2,
    desc: 'One heavy meteor plus two stray impacts. Two charges per level.',
    color: '#ff7a3c', icon: 'meteor'
  },
  reality: {
    id: 'reality', name: 'Reality Breaker', short: 'ULTIMATE', cost: 100, unlock: 30,
    desc: 'The last engineer rewrites the board. Shatters everything. Once per level.',
    color: '#ffe37a', icon: 'reality'
  }
};

export const WORLD_IDS = ['inferno', 'frostbite', 'cyberwar', 'losteden', 'void', 'shadow', 'reality'];

export const WORLDS = {
  inferno: {
    id: 'inferno', index: 0, name: 'INFERNO', subtitle: 'The Cinder Throne',
    chapter: 'I', levelRange: [1, 10], boss: 'ignar',
    tagline: 'A kingdom drowned in fire. Its dragon king remembers when the sky was whole.',
    palette: {
      deep: '#1a0808', mid: '#3d0f0d', glow: '#ff5a2a', accent: '#ffb347',
      tint: '#ff7a45', ink: '#2a0a08', star: '#ffd27a'
    },
    colors: ['#ff5a3c', '#ffc23c', '#ff9d4a', '#ff7f8c', '#e04cff', '#8be0ff'],
    weather: 'embers', music: 'inferno',
    emblem: 'flame'
  },
  frostbite: {
    id: 'frostbite', index: 1, name: 'FROSTBITE', subtitle: 'The Frozen Court',
    chapter: 'II', levelRange: [11, 17], boss: 'iceking',
    tagline: 'An endless winter hides a court of glass. The Ice King has not forgiven the sun.',
    palette: {
      deep: '#06131f', mid: '#0d2b45', glow: '#66d9ff', accent: '#c9f3ff',
      tint: '#7bdcff', ink: '#07141f', star: '#d8f6ff'
    },
    colors: ['#5ad8ff', '#c7e9ff', '#9b8cff', '#4b89ff', '#7df0d0', '#e28cff'],
    weather: 'snow', music: 'frostbite',
    emblem: 'snowflake'
  },
  cyberwar: {
    id: 'cyberwar', index: 2, name: 'CYBER WAR', subtitle: 'Neon Uprising',
    chapter: 'III', levelRange: [18, 24], boss: 'titanx',
    tagline: 'The machine city still runs. Its warden rewrites every soul into code.',
    palette: {
      deep: '#070a18', mid: '#0e1c3a', glow: '#26f0d0', accent: '#7a8cff',
      tint: '#2ff5c8', ink: '#060a16', star: '#8fffe8'
    },
    colors: ['#26f0d0', '#4f8dff', '#c06bff', '#ff4f9a', '#ffe14f', '#7dff5c'],
    weather: 'circuits', music: 'cyberwar',
    emblem: 'circuit'
  },
  losteden: {
    id: 'losteden', index: 3, name: 'LOST EDEN', subtitle: 'The Verdant Age',
    chapter: 'IV', levelRange: [25, 31], boss: 'kingrex',
    tagline: 'A jungle from before time. King Rex guards the first heartbeat of the world.',
    palette: {
      deep: '#0a1608', mid: '#172d12', glow: '#8ee64a', accent: '#ffd35c',
      tint: '#b6ff6b', ink: '#0a1508', star: '#eaff9a'
    },
    colors: ['#8ee64a', '#ffd35c', '#37c9a0', '#e8853a', '#e05cff', '#5ac8ff'],
    weather: 'leaves', music: 'losteden',
    emblem: 'claw'
  },
  void: {
    id: 'void', index: 4, name: 'THE VOID', subtitle: 'Hunger Between Stars',
    chapter: 'V', levelRange: [32, 38], boss: 'devourer',
    tagline: 'Not a place. A mouth. THE DEVOURER eats the light between dimensions.',
    palette: {
      deep: '#08050f', mid: '#1a1030', glow: '#b56bff', accent: '#ff6fd8',
      tint: '#c78bff', ink: '#06040c', star: '#ffb8f4'
    },
    colors: ['#b56bff', '#ff6fd8', '#6b8cff', '#5affd8', '#ffe36b', '#ff7a5a'],
    weather: 'stars', music: 'void',
    emblem: 'eye'
  },
  shadow: {
    id: 'shadow', index: 5, name: 'SHADOW REALM', subtitle: 'The Dread Crown',
    chapter: 'VI', levelRange: [39, 45], boss: 'shadowemperor',
    tagline: 'A kingdom of beautiful nightmares. Its emperor wears the dark like a crown.',
    palette: {
      deep: '#0b0710', mid: '#22122c', glow: '#c44bff', accent: '#ff5470',
      tint: '#a75bff', ink: '#08050d', star: '#ff9acb'
    },
    colors: ['#c44bff', '#ff5470', '#8a6bff', '#4bffc4', '#ffd05a', '#5aa8ff'],
    weather: 'shadows', music: 'shadow',
    emblem: 'crown'
  },
  reality: {
    id: 'reality', index: 6, name: 'END OF REALITY', subtitle: 'The Last Equation',
    chapter: 'VII', levelRange: [46, 50], boss: 'architect',
    tagline: 'The edge of everything. THE ARCHITECT is drawing the final line.',
    palette: {
      deep: '#0a0806', mid: '#272116', glow: '#ffe08a', accent: '#ffffff',
      tint: '#ffdf9a', ink: '#080604', star: '#fff6d8'
    },
    colors: ['#ffe08a', '#ffffff', '#9ac8ff', '#ff9a5a', '#9affc8', '#d0a0ff'],
    weather: 'shatter', music: 'reality',
    emblem: 'rune'
  }
};

export const BOSSES = {
  ignar: {
    id: 'ignar', world: 'inferno', name: 'IGNAR', title: 'THE CINDER TYRANT',
    lore: 'First king of the burning court. He swallowed the sun to keep his people warm, then forgot how to stop.',
    arena: 'The Cinder Throne',
    phases: [
      { name: 'Molten Wake', line: 'You dare step into my furnace, little engineer?' },
      { name: 'Wings of Ash', line: 'The fire remembers every world it burned.' },
      { name: 'Heart of the Inferno', line: 'Then let us finish this. Ashes to ashes.' }
    ],
    attacks: ['eruption', 'cinderwall', 'wingstorm'],
    art: 'dragon', tint: '#ff5a2a', accent: '#ffc23c'
  },
  iceking: {
    id: 'iceking', world: 'frostbite', name: 'THE ICE KING', title: 'SOVEREIGN OF THE FROZEN COURT',
    lore: 'A king who froze his own heart so grief could never touch him. His court waits, perfectly preserved.',
    arena: 'The Glass Throne',
    phases: [
      { name: 'Cold Reception', line: 'Kneel, or become part of the architecture.' },
      { name: 'Absolute Zero', line: 'I gave you a choice. You chose warmth. How vulgar.' },
      { name: 'The Long Winter', line: 'Let the last sun go out. Let it all be still.' }
    ],
    attacks: ['deepfreeze', 'glacier', 'shatterglass'],
    art: 'iceking', tint: '#66d9ff', accent: '#e4f8ff'
  },
  titanx: {
    id: 'titanx', world: 'cyberwar', name: 'TITAN X', title: 'PRIME WARDEN OF THE GRID',
    lore: 'The city\u2019s protector, rebuilt into its jailer. Somewhere inside him is a recording of a human voice.',
    arena: 'Neon Spire',
    phases: [
      { name: 'Boot Sequence', line: 'INTRUDER. YOUR WORLD IS UNSCHEDULED.' },
      { name: 'Overclock', line: 'I have run this battle 4,096,000 times. You lose in all of them.' },
      { name: 'Kernel Panic', line: 'ERROR. ERROR. I CAN STILL HEAR THEM. I CAN STILL HEAR THEM.' }
    ],
    attacks: ['jamgrid', 'emp', 'firewall'],
    art: 'robot', tint: '#26f0d0', accent: '#7a8cff'
  },
  kingrex: {
    id: 'kingrex', world: 'losteden', name: 'KING REX', title: 'FIRST HUNTER OF EDEN',
    lore: 'The oldest predator. He does not hate you; to him you are simply the smallest thing on the food chain.',
    arena: 'The Amber Temple',
    phases: [
      { name: 'The First Roar', line: 'The little engineers come again. The jungle always wins.' },
      { name: 'Apex', line: 'RUN. It makes the hunt worth remembering.' },
      { name: 'Extinction', line: 'I was here before your stars learned to shine.' }
    ],
    attacks: ['stampede', 'fossilize', 'ambertrap'],
    art: 'rex', tint: '#8ee64a', accent: '#ffd35c'
  },
  devourer: {
    id: 'devourer', world: 'void', name: 'THE DEVOURER', title: 'HUNGER BETWEEN STARS',
    lore: 'It ate the space between dimensions and found it delicious. It has already eaten the ending of this story.',
    arena: 'The Event Horizon',
    phases: [
      { name: 'First Bite', line: 'I.\u00a0Taste.\u00a0Time.' },
      { name: 'The Feeding', line: 'Your future is a flavour. I am learning it.' },
      { name: 'Everything Is Food', line: 'There is no last reality. There is only\u00a0me.' }
    ],
    attacks: ['eventhorizon', 'gravitycrush', 'starfeed'],
    art: 'devourer', tint: '#b56bff', accent: '#ff6fd8'
  },
  shadowemperor: {
    id: 'shadowemperor', world: 'shadow', name: 'SHADOW EMPEROR', title: 'WEARER OF THE DREAD CROWN',
    lore: 'Every bad dream needed a king. He is the crown all nightmares crown themselves with.',
    arena: 'The Black Cathedral',
    phases: [
      { name: 'The Invitation', line: 'Dear Axel. You are the nightmare that refuses to wake.' },
      { name: 'The Crown', line: 'I am not the dark. I am what the dark imagines itself to be.' },
      { name: 'Endless Night', line: 'Let me show you the universe with its eyes closed.' }
    ],
    attacks: ['nightfall', 'dreadknights', 'eclipse'],
    art: 'shadow', tint: '#c44bff', accent: '#ff5470'
  },
  architect: {
    id: 'architect', world: 'reality', name: 'THE ARCHITECT', title: 'DRAFTSMAN OF THE LAST EQUATION',
    lore: 'The one who drew the seven worlds. He decided the story was finished. You are the revision.',
    arena: 'The White Room',
    phases: [
      { name: 'First Draft', line: 'You were a margin note. I admire the persistence.' },
      { name: 'Red Ink', line: 'Every world is a guess. I am correcting the mistakes.' },
      { name: 'The Final Line', line: 'Let us finish the drawing, Axel. One clean line.' }
    ],
    attacks: ['rewrite', 'erasure', 'finaldraft'],
    art: 'architect', tint: '#ffe08a', accent: '#ffffff'
  }
};

const G = (type, target, color) => ({ type, target, color });

// 50 hand-tuned levels. seed keeps obstacle layouts deterministic.
export const LEVELS = [
  // ── I. INFERNO (1–10) ─────────────────────────────────────────────
  { id: 1, world: 'inferno', name: 'First Spark', moves: 20, colors: 5, seed: 101,
    goals: [G('score', 1200)], layout: 'none',
    intro: 'Mira: The Reality Core is waking up. Make three-in-a-row to feed it. Bring the light back, Axel.' },
  { id: 2, world: 'inferno', name: 'Ashfall', moves: 18, colors: 5, seed: 102,
    goals: [G('collect', 14, 0)], layout: 'scatterIce',
    intro: 'Mira: Ember crystals are scattered across the ash. Free them from the ice.' },
  { id: 3, world: 'inferno', name: 'Cinder Path', moves: 20, colors: 5, seed: 103,
    goals: [G('blockers', 6)], layout: 'iceCorners',
    intro: 'Axel: The road is sealed in living ice. Break the seals with nearby matches.' },
  { id: 4, world: 'inferno', name: 'Forge of Souls', moves: 22, colors: 5, seed: 104,
    goals: [G('score', 2800)], layout: 'crates',
    intro: 'Mira: The old forge is jammed with slag crates. Power through the noise.' },
  { id: 5, world: 'inferno', name: 'Molten Chains', moves: 22, colors: 6, seed: 105,
    goals: [G('blockers', 6), G('collect', 10, 1)], layout: 'locks',
    intro: 'Axel: These chains are not going to open themselves. Match beside them.' },
  { id: 6, world: 'inferno', name: "Dragon's Hoard", moves: 24, colors: 6, seed: 106,
    goals: [G('collect', 16, 0), G('collect', 12, 1)], layout: 'mixed',
    intro: 'Mira: Ignar\u2019s hoard is right here. Take back enough fire to relight the Core.' },
  { id: 7, world: 'inferno', name: 'Trial by Flame', moves: 24, colors: 6, seed: 107,
    goals: [G('score', 4200), G('blockers', 6)], layout: 'locks',
    intro: 'Axel: The throne room is protected. Break through and I will face the dragon.' },
  { id: 8, world: 'inferno', name: 'The Cinder Gate', moves: 25, colors: 6, seed: 108,
    goals: [G('totems', 4), G('score', 4500)], layout: 'totems',
    intro: 'Mira: Ignar\u2019s servants are anchored to the board. Destroy the totems to weaken the gate.' },
  { id: 9, world: 'inferno', name: 'Throne Approach', moves: 26, colors: 6, seed: 109,
    goals: [G('blockers', 12), G('score', 5000)], layout: 'bossfort',
    intro: 'Axel: One last barrier. The dragon is behind it. I can hear him breathing.' },
  { id: 10, world: 'inferno', name: 'IGNAR, THE CINDER TYRANT', moves: 28, colors: 6, seed: 110,
    boss: 'ignar', bossHp: 1500, attackEvery: 4, layout: 'bossfort',
    goals: [G('boss', 1500)], intro: 'IGNAR: You dare step into my furnace, little engineer?',
    bossIntro: true },

  // ── II. FROSTBITE (11–17) ────────────────────────────────────────
  { id: 11, world: 'frostbite', name: 'Frozen Gate', moves: 22, colors: 6, seed: 111,
    goals: [G('blockers', 12)], layout: 'iceField',
    intro: 'Mira: The gate is a single sheet of glacier. Its heart is brittle—hit it together.' },
  { id: 12, world: 'frostbite', name: 'Shattered Lake', moves: 23, colors: 6, seed: 112,
    goals: [G('score', 5200)], layout: 'mixed',
    intro: 'Axel: Frozen lightning under the lake. Don\u2019t let the ice settle.' },
  { id: 13, world: 'frostbite', name: 'Whiteout', moves: 23, colors: 6, seed: 113,
    goals: [G('collect', 18, 2), G('collect', 12, 3)], layout: 'scatterIce',
    intro: 'Mira: Tide and Frost crystals are buried in the storm. We need both for the Core.' },
  { id: 14, world: 'frostbite', name: 'Glacier Vault', moves: 24, colors: 6, seed: 114,
    goals: [G('blockers', 7), G('score', 4600)], layout: 'locks',
    intro: 'Axel: The vault\u2019s locks are two layers thick. Work the edges.' },
  { id: 15, world: 'frostbite', name: 'Frozen Legion', moves: 24, colors: 6, seed: 115,
    goals: [G('totems', 5)], layout: 'totems',
    intro: 'Mira: The Ice King\u2019s legion stands in perfect formation. Break the anchors.' },
  { id: 16, world: 'frostbite', name: 'Heart of Winter', moves: 26, colors: 6, seed: 116,
    goals: [G('blockers', 12), G('collect', 16, 1)], layout: 'bossfort',
    intro: 'Axel: I can see the throne. It\u2019s made of everyone who ever said no to him.' },
  { id: 17, world: 'frostbite', name: 'THE ICE KING', moves: 30, colors: 6, seed: 117,
    boss: 'iceking', bossHp: 2300, attackEvery: 4, layout: 'bossfort',
    goals: [G('boss', 2300)], intro: 'THE ICE KING: Kneel, or become part of the architecture.',
    bossIntro: true },

  // ── III. CYBER WAR (18–24) ───────────────────────────────────────
  { id: 18, world: 'cyberwar', name: 'Neon Grid', moves: 23, colors: 6, seed: 118,
    goals: [G('collect', 18, 4)], layout: 'scatterIce',
    intro: 'Mira: The city\u2019s grid is still alive. Verdant code runs through everything.' },
  { id: 19, world: 'cyberwar', name: 'Data Breach', moves: 24, colors: 6, seed: 119,
    goals: [G('blockers', 7)], layout: 'crates',
    intro: 'Axel: Slag crates are choking the data conduits. Clear them out.' },
  { id: 20, world: 'cyberwar', name: 'Firewall', moves: 24, colors: 6, seed: 120,
    goals: [G('blockers', 7), G('score', 6000)], layout: 'locks',
    intro: 'Mira: A firewall is not a wall. It\u2019s a promise with teeth.' },
  { id: 21, world: 'cyberwar', name: 'Overclock', moves: 25, colors: 6, seed: 121,
    goals: [G('score', 7200)], layout: 'mixed',
    intro: 'Axel: The whole sector is overclocking. Keep the board moving!' },
  { id: 22, world: 'cyberwar', name: 'Viral Swarm', moves: 25, colors: 6, seed: 122,
    goals: [G('totems', 5), G('blockers', 6)], layout: 'totems',
    intro: 'Mira: Viral anchors. Destroy them before the swarm rewrites the board.' },
  { id: 23, world: 'cyberwar', name: 'Mainframe', moves: 26, colors: 6, seed: 123,
    goals: [G('blockers', 12), G('collect', 15, 2)], layout: 'bossfort',
    intro: 'Axel: TITAN X is through that door. He has been watching us the whole time.' },
  { id: 24, world: 'cyberwar', name: 'TITAN X', moves: 32, colors: 6, seed: 124,
    boss: 'titanx', bossHp: 3200, attackEvery: 4, layout: 'bossfort',
    goals: [G('boss', 3200)], intro: 'TITAN X: INTRUDER. YOUR WORLD IS UNSCHEDULED.',
    bossIntro: true },

  // ── IV. LOST EDEN (25–31) ────────────────────────────────────────
  { id: 25, world: 'losteden', name: 'Primordial', moves: 24, colors: 6, seed: 125,
    goals: [G('collect', 20, 4)], layout: 'scatterIce',
    intro: 'Mira: Eden\u2019s green is older than language. It remembers being a seed.' },
  { id: 26, world: 'losteden', name: 'Ancient Roots', moves: 24, colors: 6, seed: 126,
    goals: [G('blockers', 7)], layout: 'crates',
    intro: 'Axel: The roots have grown through the old machines. Cut them free.' },
  { id: 27, world: 'losteden', name: 'Amber Cave', moves: 25, colors: 6, seed: 127,
    goals: [G('score', 8000)], layout: 'locks',
    intro: 'Mira: The cave is full of amber. Something in it is still moving.' },
  { id: 28, world: 'losteden', name: 'Raptor Nest', moves: 25, colors: 6, seed: 128,
    goals: [G('totems', 5)], layout: 'totems',
    intro: 'Axel: Nests everywhere. The whole jungle is watching.' },
  { id: 29, world: 'losteden', name: 'Wild Growth', moves: 26, colors: 6, seed: 129,
    goals: [G('blockers', 10), G('collect', 16, 5)], layout: 'mixed',
    intro: 'Mira: The jungle is mutating around us. Keep the Void crystals stable.' },
  { id: 30, world: 'losteden', name: 'Temple of Rex', moves: 27, colors: 6, seed: 130,
    goals: [G('score', 9000), G('collect', 18, 1)], layout: 'bossfort',
    intro: 'Axel: The temple doors are carved with a warning. I can\u2019t read it, but I agree with it.' },
  { id: 31, world: 'losteden', name: 'KING REX', moves: 34, colors: 6, seed: 131,
    boss: 'kingrex', bossHp: 4100, attackEvery: 4, layout: 'bossfort',
    goals: [G('boss', 4100)], intro: 'KING REX: The little engineers come again. The jungle always wins.',
    bossIntro: true },

  // ── V. THE VOID (32–38) ─────────────────────────────────────────
  { id: 32, world: 'void', name: 'Event Horizon', moves: 25, colors: 6, seed: 132,
    goals: [G('collect', 20, 5)], layout: 'scatterIce',
    intro: 'Mira: We are inside a thought the universe had and forgot. Collect its light.' },
  { id: 33, world: 'void', name: 'Null Space', moves: 26, colors: 6, seed: 133,
    goals: [G('blockers', 14)], layout: 'iceField',
    intro: 'Axel: There is no up here. Only ice and the sound of breathing.' },
  { id: 34, world: 'void', name: 'Cosmic Dust', moves: 26, colors: 6, seed: 134,
    goals: [G('score', 9500)], layout: 'mixed',
    intro: 'Mira: Dust from dead stars. Every match is a small funeral.' },
  { id: 35, world: 'void', name: 'Gravity Well', moves: 27, colors: 6, seed: 135,
    goals: [G('blockers', 7), G('score', 7000)], layout: 'locks',
    intro: 'Axel: The gravity is pulling the board apart. Keep your feet.' },
  { id: 36, world: 'void', name: 'Star Eater', moves: 27, colors: 6, seed: 136,
    goals: [G('totems', 5), G('blockers', 6)], layout: 'totems',
    intro: 'Mira: It leaves feeding anchors. Destroy them before it finishes its meal.' },
  { id: 37, world: 'void', name: 'Singularity', moves: 28, colors: 6, seed: 137,
    goals: [G('score', 11000), G('blockers', 12)], layout: 'bossfort',
    intro: 'Axel: The Devourer is just ahead. I think it has already eaten this conversation.' },
  { id: 38, world: 'void', name: 'THE DEVOURER', moves: 36, colors: 6, seed: 138,
    boss: 'devourer', bossHp: 5100, attackEvery: 4, layout: 'bossfort',
    goals: [G('boss', 5100)], intro: 'THE DEVOURER: I.\u00a0Taste.\u00a0Time.',
    bossIntro: true },

  // ── VI. SHADOW REALM (39–45) ────────────────────────────────────
  { id: 39, world: 'shadow', name: 'Umbral Gate', moves: 26, colors: 6, seed: 139,
    goals: [G('collect', 22, 0), G('collect', 14, 2)], layout: 'scatterIce',
    intro: 'Mira: The gate is a memory of a door. It opens for grief.' },
  { id: 40, world: 'shadow', name: 'Cursed Halls', moves: 27, colors: 6, seed: 140,
    goals: [G('blockers', 7)], layout: 'locks',
    intro: 'Axel: Every portrait in this hall has my face. I hate it here.' },
  { id: 41, world: 'shadow', name: 'Dread Knights', moves: 27, colors: 6, seed: 141,
    goals: [G('totems', 5)], layout: 'totems',
    intro: 'Mira: They kneel to the Emperor. Break the anchors and they will forget how.' },
  { id: 42, world: 'shadow', name: 'Nightmare', moves: 28, colors: 6, seed: 142,
    goals: [G('score', 12000)], layout: 'mixed',
    intro: 'Axel: I keep matching the same crystals. Is this a loop? Mira? Mira!' },
  { id: 43, world: 'shadow', name: 'Black Cathedral', moves: 28, colors: 6, seed: 143,
    goals: [G('blockers', 12), G('collect', 20, 3)], layout: 'bossfort',
    intro: 'Mira: The cathedral is built from frozen screams. Do not listen to the choir.' },
  { id: 44, world: 'shadow', name: 'Throne of Dread', moves: 29, colors: 6, seed: 144,
    goals: [G('score', 13500), G('collect', 20, 1)], layout: 'bossfort',
    intro: 'Axel: I can see the crown. It\u2019s looking back at me.' },
  { id: 45, world: 'shadow', name: 'THE SHADOW EMPEROR', moves: 38, colors: 6, seed: 145,
    boss: 'shadowemperor', bossHp: 6200, attackEvery: 4, layout: 'bossfort',
    goals: [G('boss', 6200)], intro: 'THE SHADOW EMPEROR: Dear Axel. You are the nightmare that refuses to wake.',
    bossIntro: true },

  // ── VII. END OF REALITY (46–50) ─────────────────────────────────
  { id: 46, world: 'reality', name: 'Fractured Sky', moves: 28, colors: 6, seed: 146,
    goals: [G('blockers', 14)], layout: 'iceField',
    intro: 'Mira: The sky is falling in pieces. Each piece is a world that almost was.' },
  { id: 47, world: 'reality', name: 'Rift Storm', moves: 29, colors: 6, seed: 147,
    goals: [G('totems', 5), G('blockers', 6)], layout: 'totems',
    intro: 'Axel: The Architect is throwing failed drafts at us. Do not let them land.' },
  { id: 48, world: 'reality', name: 'Final Geometry', moves: 29, colors: 6, seed: 148,
    goals: [G('score', 15000)], layout: 'mixed',
    intro: 'Mira: Everything is measurement now. Make something he cannot calculate.' },
  { id: 49, world: 'reality', name: 'The Last Engineer', moves: 30, colors: 6, seed: 149,
    goals: [G('blockers', 12), G('collect', 24, 4)], layout: 'bossfort',
    intro: 'Axel: One door left. Whatever happens, Mira—thank you for staying on the line.' },
  { id: 50, world: 'reality', name: 'THE ARCHITECT', moves: 42, colors: 6, seed: 150,
    boss: 'architect', bossHp: 8000, attackEvery: 3, layout: 'bossfort',
    goals: [G('boss', 8000)], intro: 'THE ARCHITECT: You were a margin note. I admire the persistence.',
    bossIntro: true, final: true }
];

export const LEVEL_BY_ID = Object.fromEntries(LEVELS.map(l => [l.id, l]));

export const ACHIEVEMENTS = [
  { id: 'first_match', name: 'First Contact', desc: 'Match 3 crystals.', icon: 'spark', reward: 50,
    test: s => s.stats.matches >= 1, prog: s => [s.stats.matches, 1] },
  { id: 'cascade', name: 'Chain Reaction', desc: 'Trigger a 4x cascade.', icon: 'chain', reward: 120,
    test: s => s.stats.bestCascade >= 4, prog: s => [s.stats.bestCascade, 4] },
  { id: 'boss1', name: 'Dragonfall', desc: 'Defeat Ignar.', icon: 'dragon', reward: 250,
    test: s => s.bosses.ignar, prog: s => [s.bosses.ignar ? 1 : 0, 1] },
  { id: 'stars9', name: 'Constellation', desc: 'Earn 9 stars.', icon: 'star', reward: 200,
    test: s => s.totalStars >= 9, prog: s => [s.totalStars, 9] },
  { id: 'level20', name: 'Reality Tourist', desc: 'Reach level 20.', icon: 'map', reward: 300,
    test: s => s.unlockedLevel >= 20, prog: s => [s.unlockedLevel, 20] },
  { id: 'collector', name: 'Fragment Keeper', desc: 'Recover 3 world fragments.', icon: 'artifact', reward: 350,
    test: s => s.artifacts.length >= 3, prog: s => [s.artifacts.length, 3] },
  { id: 'sanctuary', name: 'Home Again', desc: 'Finish a Sanctuary restoration.', icon: 'home', reward: 200,
    test: s => s.restoredTasks >= 1, prog: s => [s.restoredTasks, 1] },
  { id: 'daily3', name: 'Devoted', desc: 'Claim 3 daily rewards.', icon: 'calendar', reward: 200,
    test: s => s.stats.dailyClaims >= 3, prog: s => [s.stats.dailyClaims, 3] },
  { id: 'bossfinal', name: 'The Last Reality', desc: 'Defeat The Architect.', icon: 'eye', reward: 1000,
    test: s => s.bosses.architect, prog: s => [s.bosses.architect ? 1 : 0, 1] },
  { id: 'perfect10', name: 'Flawless Engineer', desc: 'Earn 10 three-star ratings.', icon: 'crown', reward: 500,
    test: s => Object.values(s.levels).filter(l => l.stars === 3).length >= 10,
    prog: s => [Object.values(s.levels).filter(l => l.stars === 3).length, 10] }
];

export const SANCTUARY = {
  name: 'THE REALITY SANCTUARY',
  intro: 'A mansion built at the seam of seven worlds. Every star you bring home repairs another piece of it.',
  rooms: [
    {
      id: 'hall', name: 'Grand Hall', subtitle: 'The first room to remember itself.',
      icon: 'hall', requiredStars: 0,
      tasks: [
        { id: 'hall-lights', name: 'Relight the Reality Lamps', cost: 1, coins: 40, x: 26, y: 38,
          desc: 'Seven lamps for seven worlds. They have been dark a long time.' },
        { id: 'hall-stairs', name: 'Rebuild the Sky Stairs', cost: 2, coins: 80, x: 63, y: 55,
          desc: 'Stairs that once climbed into any dimension you could name.' },
        { id: 'hall-garden', name: 'Plant the Last Garden', cost: 3, coins: 120, x: 46, y: 72,
          desc: 'A patch of living green at the centre of everything.' }
      ],
      story: 'Mira: You did it. The Hall remembers us. I forgot how warm it could be in here.'
    },
    {
      id: 'forge', name: 'The Forge Lab', subtitle: 'Where broken things become possible.',
      icon: 'forge', requiredStars: 6,
      tasks: [
        { id: 'forge-anvil', name: 'Restore the Star Anvil', cost: 3, coins: 150, x: 30, y: 62,
          desc: 'The anvil that forged the first Reality Core.' },
        { id: 'forge-armory', name: 'Rebuild the Power Armory', cost: 4, coins: 240, x: 58, y: 44,
          desc: 'Mounts for every ability you recover from the dimensions.' },
        { id: 'forge-core', name: 'Install the Core Regulator', cost: 5, coins: 400, x: 44, y: 28,
          desc: 'Stops the Core from dreaming things into the walls.' }
      ],
      story: 'Mira: The Forge is singing again. That means the Core can hear us.'
    },
    {
      id: 'archive', name: 'The Memory Archive', subtitle: 'Proof that the lost worlds existed.',
      icon: 'archive', requiredStars: 16,
      tasks: [
        { id: 'archive-shelves', name: 'Rebuild the World Shelves', cost: 5, coins: 320, x: 30, y: 36,
          desc: 'One shelf for each dimension, and one for the ones we save next.' },
        { id: 'archive-map', name: 'Restore the Chaos Map', cost: 6, coins: 450, x: 58, y: 45,
          desc: 'A map of every fracture you have closed.' },
        { id: 'archive-artifacts', name: 'Light the Artifact Vault', cost: 7, coins: 600, x: 44, y: 65,
          desc: 'World fragments belong somewhere they can be remembered.' }
      ],
      story: 'Axel: They were real. All of them. The Archive makes that true again.'
    },
    {
      id: 'lab', name: 'The Secret Laboratory', subtitle: 'For the questions the Core cannot answer.',
      icon: 'lab', requiredStars: 30,
      tasks: [
        { id: 'lab-door', name: 'Open the Sealed Wing', cost: 8, coins: 700, x: 34, y: 46,
          desc: 'A door that was sealed before you were born.' },
        { id: 'lab-tank', name: 'Grow a Reality Seed', cost: 9, coins: 900, x: 56, y: 38,
          desc: 'Not a child. More like a possibility with roots.' },
        { id: 'lab-observatory', name: 'Build the Rift Observatory', cost: 10, coins: 1200, x: 46, y: 63,
          desc: 'A window into the next story, whenever we are ready to write it.' }
      ],
      story: 'Mira: There is a version of the future where we win. I can almost see it from here.'
    },
    {
      id: 'core', name: 'The Reality Core', subtitle: 'The heart that refuses to stop beating.',
      icon: 'core', requiredStars: 48,
      tasks: [
        { id: 'core-cradle', name: 'Rebuild the Core Cradle', cost: 12, coins: 1500, x: 47, y: 55,
          desc: 'Hold the last reality gently enough that it stays.' },
        { id: 'core-sing', name: 'Teach the Core to Sing', cost: 14, coins: 1800, x: 33, y: 35,
          desc: 'The first sound it made was your name.' },
        { id: 'core-anchor', name: 'Anchor All Seven Worlds', cost: 16, coins: 2500, x: 60, y: 62,
          desc: 'Seven dimensions, one doorway, one home.' }
      ],
      story: 'Mira: Look at it, Axel. It is not a machine. It is a promise we kept.'
    }
  ],
  artifacts: {
    ignar: { name: 'Cinder Scale', desc: 'Still warm. It beats like a second heart.', icon: 'scale' },
    iceking: { name: 'Frozen Crown', desc: 'A crown for a king who forgot he was lonely.', icon: 'crown' },
    titanx: { name: 'Prime Core', desc: 'Inside: a recording of a human saying "good morning."', icon: 'core' },
    kingrex: { name: 'Amber Fang', desc: 'Older than the idea of time.', icon: 'fang' },
    devourer: { name: 'Hunger Shard', desc: 'It does not reflect light. It remembers it.', icon: 'shard' },
    shadowemperor: { name: 'Dread Diadem', desc: 'Wearing it makes you hear everyone else\u2019s nightmares.', icon: 'diadem' },
    architect: { name: 'The First Line', desc: 'The first mark ever drawn on the blank page.', icon: 'line' }
  }
};

export const DAILY_REWARDS = [
  { coins: 80, label: 'Pocket of Coins', icon: 'coin' },
  { coins: 120, label: 'Engineer\u2019s Stipend', icon: 'coin' },
  { coins: 160, stars: 1, label: 'Core Fragment', icon: 'star' },
  { coins: 220, label: 'Salvage Cache', icon: 'gear' },
  { coins: 280, label: 'Reality Bonus', icon: 'coin' },
  { coins: 350, stars: 1, label: 'Dimensional Stipend', icon: 'star' },
  { coins: 700, stars: 2, label: 'The Architect\u2019s Tip', icon: 'gem' }
];

export const TUTORIAL_TIPS = {
  1: [
    'Swap two neighbouring crystals to make a line of three.',
    'Four in a row forges a Rocket. Five calls a storm.',
    'Tap a special crystal to unleash it. Drag or tap to swap.'
  ],
  3: ['Ice cracks when you match beside it. Break every seal to clear the level.'],
  4: ['Crates block the board. Matches beside them smash them open.'],
  5: ['Gold locks need two hits. Chain your matches around them.'],
  10: ['Bosses are damaged by every crystal you clear. Keep the pressure on!'],
  11: ['The Ice King freezes your crystals. Break the ice before it spreads.'],
  18: ['TITAN X jams tiles. Use power-ups to cut through the grid.'],
  25: ['King Rex spawns totems. Shatter totems to wound him.'],
  32: ['The Void eats crystals. Do not give it time to feed.'],
  39: ['Shadows lock the board. Keep energy for the Black Hole.'],
  46: ['Reality is coming apart. Use everything you have.']
};

export function worldForLevel(id) {
  return Object.values(WORLDS).find(w => id >= w.levelRange[0] && id <= w.levelRange[1]);
}

export function levelStarsThresh(level) {
  const base = level.goals.find(g => g.type === 'score')?.target
    || level.goals.find(g => g.type === 'collect')?.target * 260
    || 3000;
  return [base, Math.round(base * 1.35), Math.round(base * 1.8)];
}

export function starsForScore(level, score) {
  const [a, b, c] = levelStarsThresh(level);
  return score >= c ? 3 : score >= b ? 2 : score >= a ? 1 : 1;
}

export function objectivesText(level) {
  return level.goals.map(g => {
    if (g.type === 'score') return `Reach ${g.target.toLocaleString()} points`;
    if (g.type === 'collect') return `Collect ${g.target} ${GEM_NAMES[g.color]} crystals`;
    if (g.type === 'blockers') return `Break ${g.target} seals & obstacles`;
    if (g.type === 'totems') return `Destroy ${g.target} enemy totems`;
    if (g.type === 'boss') return 'Defeat the boss';
    return g.type;
  });
}

export function totalCampaignStars() {
  return LEVELS.length * 3;
}

export const ENDINGS = [
  { if: s => s.levels[50]?.stars > 0, text: 'THE ARCHITECT is gone. The white room fills with colour.' },
  { if: s => s.bosses.ignar, text: 'The first world is breathing again.' }
];
