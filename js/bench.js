/* ============================================================================
   bench.js -- the ten tester legends, benched. They were built to test the
   fighting engine and are out of the game: nothing imports this file.
   Every one is whole here, in the same format as roster.js, and their looks
   are still in gear.js and people.js. To bring one back, add it to ROSTER in
   roster.js, e.g.  import { BENCH } from './bench.js';  then  samurai: BENCH.samurai
   ========================================================================== */
export const BENCH = {
  samurai: {
    name: 'Renji Asagiri', title: 'The Samurai', role: 'Duelist', hue: '#c8343c', stance: 'katana', reach: 'melee',
    ai: 'all', quote: 'A blade drawn in anger is already dull. Mine was drawn in calm.',
    norm: { lf: 'reel', hf: 'gbounce', up: 'rise', sweep: 'hard', ov: { fL: { name: 'Dash Cut', lunge: 1.5 }, fH: { name: 'Iai Overhead', wind: 'iaiReady', pose: 'chop' } } },
    hp: 1150, atk: 140, def: 36, ini: 116, crit: 0.12,
    kit: {
      move: { walk: 2.05, jump: 7.4, grav: 22, jumps: 1, dash: 'step', dashV: 15, back: 'hop', air: 0, guard: 'normal', traits: ['Ground dash: a long, fast step', 'Backstep'] },
      sp: {
        n: { name: 'Iai Draw', type: 'hit', dmg: 0.5, state: 'lift', st: 0.16, ac: 0.08, rc: 0.34, reach: 0.4, lunge: 1.4, wind: 'iaiReady', pose: 'slashOut', arc: 0xe8f0ff, desc: 'A dashing draw-cut that pops them off their feet.' },
        f: { name: 'Swallow Rush', type: 'hit', dmg: 0.42, state: 'reel', st: 0.18, ac: 0.12, rc: 0.4, reach: 0.2, lunge: 3.0, wind: 'charge', pose: 'slashIn', desc: 'Crosses half the stage in one cut and knocks them back.' },
        b: { name: 'Still Water', type: 'counter', window: 0.4, st: 0.05, rc: 0.42, dmg: 0.55, state: 'launch', wind: 'iaiReady', pose: 'upper', desc: 'Parry stance. A hit on it is answered with a launching cut.' },
        u: { name: 'Rising Crescent', type: 'hit', dmg: 0.45, state: 'launch', st: 0.07, ac: 0.2, rc: 0.36, rise: 8.2, inv: 0.14, yHi: 2.7, air: true, wind: 'low', pose: 'upper', desc: 'An invincible rising slash. Beats jump-ins.' },
        d: { name: 'Low Reap', type: 'hit', dmg: 0.38, state: 'down', st: 0.14, ac: 0.08, rc: 0.38, reach: 0.35, lunge: 0.6, yHi: 0.9, wind: 'low', pose: 'slashOut', desc: 'A sweeping cut at the ankles that floors them.' },
      },
    },
    art: { name: 'Crescent Moon Cut', cost: 40, target: 'col', mult: 0.62, hits: 3, state: 'launch', move: 'crescent', desc: 'Three cuts, then a rising slash that launches the opponent.' },
    chase: [{ on: 'launch', name: 'Swallow Return', mult: 0.78, hits: 2, to: 'down', move: 'airSpike' }],
    assist: { name: 'Crossing Cut', type: 'rush', dmg: 0.3, state: 'lift', lunge: 3.6, reach: 1.3, pose: 'slashOut', wind: 'iaiReady', desc: 'Dashes in from behind you and cuts clean through, popping them up.' },
  },
  knight: {
    name: 'Sir Corvin Hale', title: 'The Knight', role: 'Guardian', hue: '#3a6ad8', stance: 'sword', reach: 'melee',
    ai: 'tank', shield: true, quote: 'I held the line. I always hold the line.',
    norm: { lf: 'reel', hf: 'crumple', up: 'pop', sweep: 'hard', armorH: 1, ov: { fH: { name: 'Shield Charge', oh: false, spikeAir: false, lunge: 1.5, armor: 1, fin: 'reel', ender: true, wind: 'charge', pose: 'bash', noArc: true } } },
    hp: 1600, atk: 104, def: 62, ini: 90, crit: 0.08,
    kit: {
      move: { walk: 1.55, jump: 6.8, grav: 22, jumps: 1, dash: null, back: 'hop', air: 0, guard: 'strong', traits: ['Shield guard: half the chip, the guard lasts longer', 'Backstep', 'No dash'] },
      sp: {
        n: { name: 'Oath Cleave', type: 'hit', dmg: 0.56, state: 'down', st: 0.28, ac: 0.1, rc: 0.4, reach: 0.25, armor: 1, wind: 'raise', pose: 'chop', tilt: 1.3, desc: 'An overhead that walks through one hit and floors them.' },
        f: { name: 'Shield Bash', type: 'hit', dmg: 0.46, state: 'reel', st: 0.2, ac: 0.14, rc: 0.42, reach: 0.1, lunge: 2.2, armor: 1, wind: 'charge', pose: 'bash', noArc: true, desc: 'An armoured rush behind the shield that knocks them back.' },
        b: { name: 'Shield Riposte', type: 'counter', window: 0.45, st: 0.05, rc: 0.45, dmg: 0.45, state: 'down', proj: true, wind: 'bash', pose: 'chop', desc: 'Takes a hit or a shot on the shield and cuts back, flooring them.' },
        u: { name: 'Rising Shield', type: 'hit', dmg: 0.4, state: 'lift', st: 0.08, ac: 0.16, rc: 0.38, rise: 4.5, inv: 0.14, yHi: 2.6, wind: 'crouch', pose: 'bash', noArc: true, desc: 'An invincible shield uppercut against jumps.' },
        d: { name: 'Stand Firm', type: 'buff', st: 0.3, ac: 0.05, rc: 0.3, dur: 4, armor: 2, guardFill: true, cd: 9, wind: 'bash', pose: 'bash', desc: 'Two hits of armour for 4 seconds and a full guard. Recharges in 9.' },
      },
    },
    art: { name: 'Bulwark Oath', cost: 40, target: 'front', mult: 1.5, hits: 1, state: 'down', move: 'oath', shieldAll: 0.16, desc: 'Raises a shield of 16% of your HP, then a slam that floors the opponent.' },
    chase: [{ on: 'down', name: 'Shield Drive', mult: 0.72, hits: 1, to: 'reel', move: 'scoop' }],
    assist: { name: 'Shield Charge', type: 'rush', dmg: 0.26, state: 'reel', lunge: 2.4, reach: 1.1, shield: 0.06, pose: 'bash', wind: 'charge', desc: 'Charges in behind the shield, knocks them back and leaves you a 6% shield.' },
  },
  archer: {
    name: 'Wren Ashwood', title: 'The Archer', role: 'Marksman', hue: '#4f9a3a', stance: 'bow', reach: 'ranged',
    ai: 'ranged', quote: 'I had you marked before you took your first step.',
    norm: { lf: 'reel', hf: 'blast', up: 'rise', sweep: 'hard', shotH: 'arrow', airShot: 'arrow', ov: { fH: { name: 'Hunter Kick', wind: 'leap', pose: 'kick' }, bH: { name: 'Power Shot', type: 'shot', proj: 'arrow', speed: 18, life: 0.6, wind: 'draw', pose: 'loose' } } },
    hp: 1000, atk: 138, def: 28, ini: 120, crit: 0.15,
    kit: {
      move: { walk: 1.9, jump: 7.9, grav: 21, jumps: 1, dash: null, back: 'flip', air: 0, guard: 'normal', zoner: true, traits: ['Backflip: a long leap away', 'High jump', 'Her heavy is a point-blank arrow'] },
      sp: {
        n: { name: 'Longshot', type: 'shot', proj: 'arrow', speed: 17, dmg: 0.4, state: 'reel', st: 0.22, rc: 0.3, air: true, wind: 'draw', pose: 'loose', desc: 'A heavy arrow across the stage that knocks them back.' },
        f: { name: "Hunter's Volley", type: 'shot', proj: 'arrow', speed: 19, n: 3, gap: 0.09, dmg: 0.15, st: 0.18, rc: 0.42, wind: 'draw', pose: 'loose', desc: 'Three quick arrows, for chip and to keep them out.' },
        b: { name: 'Disengage', type: 'shot', proj: 'arrow', speed: 16, dmg: 0.28, hop: [6.5, 5.5], inv: 0.16, st: 0.12, rc: 0.3, wind: 'leap', pose: 'loose', desc: 'Backflips away and shoots on the way out.' },
        u: { name: 'Sky Volley', type: 'drop', fx: 'arrows', delay: 0.55, w: 1.3, dmg: 0.4, state: 'down', st: 0.24, rc: 0.36, wind: 'drawUp', pose: 'drawUp', desc: 'Arrows come down where they stand a beat later and floor them.' },
        d: { name: 'Spring Snare', type: 'trap', dmg: 0.24, state: 'launch', life: 7, place: 1.6, st: 0.24, rc: 0.3, wind: 'crouch', pose: 'crouch', desc: 'Sets a snare on the floor. Step on it and it throws you high.' },
      },
    },
    art: { name: 'Rain of Arrows', cost: 50, target: 'all', fx: 'arrows', pose: 'drawUp', mult: 0.85, hits: 1, state: 'down', move: 'rain', desc: 'A volley of arrows rains onto the opponent and floors them.' },
    chase: [{ on: 'launch', name: 'Skewer Shot', mult: 0.8, hits: 1, to: 'reel', move: 'shootAir' }],
    assist: { name: 'Arrow Volley', type: 'shot', proj: 'arrow', n: 3, gap: 0.12, speed: 17, dmg: 0.13, pose: 'loose', wind: 'draw', desc: 'Three arrows across the stage from behind you.' },
  },
  monk: {
    name: 'Brother Bao', title: 'The Monk', role: 'Striker', hue: '#e88a2a', stance: 'fists', reach: 'melee',
    ai: 'all', quote: 'Your strength was real. Your balance was not.',
    norm: { lf: 'reel', hf: 'gbounce', up: 'rise', sweep: 'slide', lN: 5, ov: { bL: { name: 'Palm Pull', pull: 5.5 }, uL: { name: 'Rising Knee', pop: 5.2, pose: 'kick' }, fH: { name: 'Axe Kick', wind: 'leap', pose: 'kick' } } },
    hp: 1180, atk: 122, def: 40, ini: 124, crit: 0.12, chases: 2,
    kit: {
      move: { walk: 2.1, jump: 8.2, grav: 23, jumps: 1, dash: 'run', runV: 6.4, back: 'hop', air: 0, guard: 'normal', traits: ['Run: double-tap forward and hold', 'High jump', 'Command grab'] },
      sp: {
        n: { name: 'Hundred Fists', type: 'hit', dmg: 0.1, hits: 5, state: 'reel', st: 0.12, ac: 0.4, rc: 0.32, reach: 0.15, wind: 'crouch', pose: 'punchR', alt: 'punchL', noArc: true, desc: 'A five-hit flurry that ends in a knockback.' },
        f: { name: 'Mountain Throw', type: 'grab', dmg: 0.6, state: 'down', st: 0.1, ac: 0.06, rc: 0.55, reach: 1.05, lunge: 0.9, wind: 'charge', pose: 'scoop', desc: 'Command grab: goes through a block. Whiffs on anyone in the air.' },
        b: { name: 'Flowing Palm', type: 'counter', window: 0.35, st: 0.04, rc: 0.4, dmg: 0.42, state: 'lift', wind: 'palmLow', pose: 'palmUp', desc: 'Turns a hit aside and pops them up with a palm.' },
        u: { name: 'Dragon Kick', type: 'hit', dmg: 0.44, state: 'launch', st: 0.06, ac: 0.2, rc: 0.38, rise: 9, inv: 0.14, yHi: 2.8, air: true, wind: 'crouch', pose: 'kick', noArc: true, desc: 'An invincible rising kick that launches.' },
        d: { name: 'Earth Palm', type: 'shot', proj: 'wave', speed: 7.5, life: 0.42, dmg: 0.34, state: 'lift', st: 0.14, rc: 0.36, wind: 'crouch', pose: 'palmLow', desc: 'A palm to the floor sends a short shock along it that lifts them.' },
      },
    },
    art: { name: 'Hundred Fists', cost: 40, target: 'front', mult: 0.3, hits: 6, state: 'reel', daze: 1, move: 'flurry', desc: 'A blur of blows; the opponent reels back Dazed, staggered for longer (and can\'t tech the landing).' },
    chase: [
      { on: 'lift', name: 'Dragon Kick', mult: 0.7, hits: 1, to: 'launch', move: 'kickUp' },
      { on: 'reel', name: 'Flow Palm', mult: 0.62, hits: 1, to: 'lift', move: 'palmChase' },
    ],
    assist: { name: 'Rising Palm', type: 'rise', dmg: 0.3, state: 'launch', reach: 1.0, otg: true, pose: 'palmUp', wind: 'crouch', desc: 'Appears in front of you with a rising palm that launches. Stops jump-ins, and scoops them off the floor (OTG).' },
  },
  viking: {
    name: 'Sigrun Halvard', title: 'The Shieldmaiden', role: 'Bruiser', hue: '#b8462a', stance: 'axe', reach: 'melee',
    ai: 'all', shield: true, quote: 'Ha! Get up. Again! The saga needs a longer verse.',
    norm: { lf: 'blast', hf: 'pound', up: 'pop', sweep: 'hard', armorH: 1, ov: { fH: { name: 'Skull Crack', armor: 1 } } },
    hp: 1380, atk: 134, def: 44, ini: 100, crit: 0.1,
    kit: {
      move: { walk: 1.75, jump: 7.0, grav: 23, jumps: 1, dash: null, back: 'hop', air: 0, guard: 'normal', heavyArmor: 1, traits: ['Armoured heavy: walks through one hit', 'Backstep', 'No dash'] },
      sp: {
        n: { name: 'Skull Splitter', type: 'hit', dmg: 0.6, state: 'down', st: 0.3, ac: 0.1, rc: 0.42, reach: 0.25, armor: 1, wind: 'raise', pose: 'chop', tilt: 1.3, desc: 'An armoured overhead that drives them into the floor.' },
        f: { name: 'Berserk Charge', type: 'hit', dmg: 0.44, state: 'reel', st: 0.22, ac: 0.22, rc: 0.42, lunge: 2.8, armor: 2, wind: 'charge', pose: 'bash', noArc: true, desc: 'Charges through two hits and knocks them back.' },
        b: { name: 'War Howl', type: 'buff', st: 0.4, ac: 0.05, rc: 0.25, dur: 6, pow: 1.25, armor: 1, cd: 12, wind: 'raise', pose: 'victory', desc: '+25% damage and one hit of armour for 6 seconds. Recharges in 12.' },
        u: { name: 'Whirlwind', type: 'hit', dmg: 0.17, hits: 3, state: 'launch', st: 0.1, ac: 0.3, rc: 0.4, rise: 6, both: true, yHi: 2.4, air: true, wind: 'charge', pose: 'spin', desc: 'A rising spin that hits on both sides and launches.' },
        d: { name: 'Earthshaker', type: 'shot', proj: 'wave', speed: 7, life: 0.75, dmg: 0.34, state: 'lift', st: 0.26, rc: 0.4, wind: 'raise', pose: 'chop', desc: 'Splits the floor; the crack runs at them and throws them up.' },
      },
    },
    art: { name: 'Whirlwind', cost: 50, target: 'col', mult: 0.7, hits: 2, state: 'reel', move: 'whirl', desc: 'Spins through the opponent twice and knocks them back.' },
    chase: [{ on: 'lift', name: 'Axe Drop', mult: 0.82, hits: 1, to: 'down', move: 'chopChase' }],
    assist: { name: 'Axe Toss', type: 'shot', proj: 'axe', speed: 11, dmg: 0.3, state: 'down', otg: true, pose: 'toss', wind: 'raise', desc: 'Hurls an axe in an arc that knocks them flat. Hits them on the floor too (OTG).' },
  },
  shinobi: {
    name: 'Yoru', title: 'The Shinobi', role: 'Assassin', hue: '#6a5ad0', stance: 'tanto', reach: 'melee',
    ai: 'all', quote: 'You watched the shadow. You never saw the blade.',
    norm: { lf: 'launch', hf: 'blast', up: 'rise', sweep: 'slide', airL: 4, ov: { fL: { name: 'Shadow Step', lunge: 1.8 }, adL: { name: 'Dive Kick', dive: [4.5, -9], pose: 'kick', spike: true, ender: true, yLo: -1.4, yHi: 0.9 } } },
    hp: 980, atk: 135, def: 30, ini: 132, crit: 0.15,
    kit: {
      move: { walk: 2.3, jump: 7.4, grav: 23, jumps: 2, dash: 'step', dashV: 12, back: 'blink', air: 0, guard: 'normal', traits: ['Double jump', 'Ground dash', 'Vanish: teleports back'] },
      sp: {
        n: { name: 'Kunai', type: 'shot', proj: 'kunai', speed: 19, dmg: 0.2, st: 0.1, rc: 0.24, air: true, wind: 'raise', pose: 'toss', desc: 'A fast kunai, from the ground or the air.' },
        f: { name: 'Shadow Step', type: 'blink', to: 'behind', dmg: 0.42, state: 'reel', st: 0.14, ac: 0.08, rc: 0.38, inv: 0.26, reach: 0.3, air: true, wind: 'low', pose: 'slashOut', arc: 0xb0a0ff, desc: 'Vanishes, appears behind them and cuts them away.' },
        b: { name: 'Substitution', type: 'counter', window: 0.35, st: 0.04, rc: 0.4, dmg: 0.4, state: 'down', tele: true, wind: 'low', pose: 'slashIn', desc: 'A log takes the hit; Yoru appears behind them and floors them.' },
        u: { name: 'Rising Fang', type: 'hit', dmg: 0.42, state: 'launch', st: 0.06, ac: 0.18, rc: 0.34, rise: 8.6, inv: 0.12, yHi: 2.7, air: true, wind: 'low', pose: 'upper', desc: 'An invincible rising cut that launches.' },
        d: { name: 'Shadow Drop', type: 'hit', dmg: 0.36, state: 'down', st: 0.1, ac: 0.24, rc: 0.34, lunge: 2.4, yHi: 1.0, dive: [7, -11], air: true, wind: 'low', pose: 'kick', noArc: true, desc: 'A sliding kick on the ground; from the air, a dive kick.' },
      },
    },
    art: { name: 'Thousand Shadows', cost: 40, target: 'rand3', mult: 0.95, hits: 1, state: 'launch', move: 'shadows', desc: 'Shadow clones cut the opponent from every side, then launch them.' },
    chase: [{ on: 'down', name: 'Rising Fang', mult: 0.74, hits: 1, to: 'launch', move: 'fang' }],
    assist: { name: 'Shadow Trip', type: 'behind', dmg: 0.24, state: 'down', reach: 1.1, otg: true, pose: 'low', wind: 'crouch', desc: 'Appears behind the opponent and sweeps their legs: a cross-up knockdown that also hits them on the floor (OTG).' },
  },
  sorceress: {
    name: 'Isolde Vey', title: 'The Sorceress', role: 'Mage', hue: '#9a5cf0', stance: 'staff', reach: 'ranged',
    ai: 'ranged', quote: 'The stars told me how this ends. They are rarely wrong.',
    norm: { lf: 'reel', hf: 'pillar', up: 'pop', sweep: 'hard', airShot: 'orb', ov: { bH: { name: 'Gust', reach: 2.1, wind: 'castHigh', pose: 'cast', fx: 'gust', noArc: true } } },
    hp: 960, atk: 150, def: 26, ini: 104, crit: 0.1, burn: 0.3,
    kit: {
      move: { walk: 1.6, jump: 6.9, grav: 15, jumps: 1, dash: 'blink', back: 'blink', air: 0, guard: 'normal', zoner: true, traits: ['Teleports both ways', 'Floaty jump'] },
      sp: {
        n: { name: 'Arcane Orb', type: 'shot', proj: 'orb', speed: 6.5, life: 2.4, dmg: 0.36, burns: true, st: 0.2, rc: 0.34, air: true, wind: 'cast', pose: 'cast', desc: 'A slow orb that burns. Hard to get past.' },
        f: { name: 'Arc Bolt', type: 'drop', fx: 'bolt', delay: 0.45, w: 1.1, dmg: 0.42, state: 'lift', burns: true, st: 0.22, rc: 0.4, wind: 'castHigh', pose: 'cast', desc: 'Lightning strikes where they stand, lifts them and burns.' },
        b: { name: 'Blink', type: 'blink', to: 'back', dist: 3.2, st: 0.05, ac: 0.05, rc: 0.2, inv: 0.32, air: true, wind: 'cast', pose: 'castHigh', desc: 'Teleports well away.' },
        u: { name: 'Updraft', type: 'hit', dmg: 0.38, state: 'launch', st: 0.12, ac: 0.18, rc: 0.4, reach: 0.4, both: true, yHi: 3.2, inv: 0.08, wind: 'cast', pose: 'castHigh', noArc: true, fx: 'gust', desc: 'A column of wind around her that launches. Her answer to jumps.' },
        d: { name: 'Flame Ward', type: 'hit', dmg: 0.34, state: 'reel', burns: true, st: 0.16, ac: 0.14, rc: 0.42, reach: 0.6, both: true, yHi: 1.6, wind: 'cast', pose: 'castHigh', noArc: true, fx: 'flame', desc: 'Fire bursts around her and drives them back, burning.' },
      },
    },
    art: { name: 'Starfall', cost: 60, target: 'all', mult: 0.9, hits: 1, state: 'launch', move: 'starfall', desc: 'Stars fall on the opponent, set them Burning and launch them.' },
    chase: [{ on: 'reel', name: 'Updraft', mult: 0.66, hits: 1, to: 'lift', move: 'gust' }],
    assist: { name: 'Arc Bolt', type: 'drop', fx: 'bolt', delay: 0.4, w: 1.2, dmg: 0.3, state: 'lift', burns: true, pose: 'cast', wind: 'castHigh', desc: 'A bolt falls where the opponent stands, lifting and burning them.' },
  },
  paladin: {
    name: 'Dame Maren', title: 'The Paladin', role: 'Healer', hue: '#e8c25a', stance: 'hammer', reach: 'melee',
    ai: 'tank', quote: 'Rise, friend. There is no shame in learning.',
    norm: { lf: 'reel', hf: 'gbounce', up: 'pop', sweep: 'hard', ohH: true, ov: { fH: { name: 'Dawn Hammer', share: true } } },
    hp: 1350, atk: 100, def: 52, ini: 96, crit: 0.08, lifeShare: 0.6,
    kit: {
      move: { walk: 1.7, jump: 7.1, grav: 18, jumps: 1, dash: null, back: 'hop', air: 0, guard: 'normal', traits: ['Floaty jump', 'Backstep', 'Her Smite heals her'] },
      sp: {
        n: { name: 'Smite', type: 'hit', dmg: 0.52, state: 'down', st: 0.26, ac: 0.1, rc: 0.4, reach: 0.2, share: true, wind: 'raise', pose: 'chop', tilt: 1.3, arc: 0xffe8a0, desc: 'A hammer blow that floors them, and heals her a little.' },
        f: { name: 'Judgment Charge', type: 'hit', dmg: 0.44, state: 'reel', st: 0.22, ac: 0.18, rc: 0.42, lunge: 2.2, armor: 1, wind: 'charge', pose: 'chop', arc: 0xffe8a0, desc: 'An armoured charge that knocks them back.' },
        b: { name: 'Aegis', type: 'counter', window: 0.45, st: 0.05, rc: 0.42, dmg: 0.36, state: 'reel', heal: 0.03, proj: true, wind: 'bash', pose: 'chop', desc: 'A holy guard: catches a hit or a shot, heals 3% and strikes back.' },
        u: { name: 'Dawnrise', type: 'hit', dmg: 0.4, state: 'launch', st: 0.08, ac: 0.18, rc: 0.4, rise: 6.5, inv: 0.14, yHi: 2.7, air: true, wind: 'low', pose: 'upper', arc: 0xffe8a0, desc: 'An invincible rising hammer that launches.' },
        d: { name: 'Consecrate', type: 'buff', st: 0.4, ac: 0.05, rc: 0.3, heal: 0.06, cd: 12, wind: 'raise', pose: 'castHigh', desc: 'Heals 6% of her HP. Recharges in 12 seconds.' },
      },
    },
    art: { name: "Dawn's Mercy", cost: 50, target: 'allies', mult: 0, heal: 0.25, move: 'mercy', desc: 'She heals 25% of her HP, and Burning is lifted.' },
    chase: [{ on: 'reel', name: 'Hallowed Strike', mult: 0.66, hits: 1, to: 'down', move: 'chopChase' }],
    assist: { name: 'Blessing', type: 'heal', heal: 0.07, pose: 'raise', wind: 'raise', desc: 'Heals you 7% and clears Burn.' },
  },
  hoplite: {
    name: 'Kassos', title: 'The Hoplite', role: 'Vanguard', hue: '#c8902a', stance: 'spear', reach: 'melee',
    ai: 'tank', shield: true, quote: 'Shield, spear, step. You forgot the step.',
    norm: { lf: 'reel', hf: 'blast', up: 'pop', sweep: 'pin', ov: { fH: { name: 'Long Thrust', oh: false, spikeAir: false, reach: 2.75, fin: 'reel', ender: true, wind: 'charge', pose: 'thrust' } } },
    hp: 1500, atk: 112, def: 56, ini: 98, crit: 0.1,
    kit: {
      move: { walk: 1.65, jump: 6.9, grav: 22, jumps: 1, dash: null, back: 'hop', air: 0, guard: 'strong', traits: ['Shield guard', 'Longest reach', 'Backstep', 'No dash'] },
      sp: {
        n: { name: 'Phalanx Thrust', type: 'hit', dmg: 0.46, state: 'reel', st: 0.2, ac: 0.1, rc: 0.4, reach: 0.9, wind: 'charge', pose: 'thrust', noArc: true, desc: 'A long thrust from outside their reach that knocks them back.' },
        f: { name: 'Shield Rush', type: 'hit', dmg: 0.4, state: 'down', st: 0.2, ac: 0.18, rc: 0.42, lunge: 2.0, armor: 1, wind: 'charge', pose: 'bash', noArc: true, desc: 'Runs them over behind the shield and floors them.' },
        b: { name: 'Brace', type: 'counter', window: 0.5, st: 0.05, rc: 0.45, dmg: 0.42, state: 'lift', proj: true, wind: 'bash', pose: 'thrust', desc: 'Braces the spear: a hit or a shot is met with a lifting thrust.' },
        u: { name: 'Spear Vault', type: 'hit', dmg: 0.4, state: 'lift', st: 0.1, ac: 0.24, rc: 0.38, rise: 7.5, vx: 3, inv: 0.1, yHi: 2.6, wind: 'charge', pose: 'leap', desc: 'Vaults up and forward on the spear, lifting anyone above.' },
        d: { name: 'Javelin', type: 'shot', proj: 'javelin', speed: 13, dmg: 0.42, state: 'down', st: 0.26, rc: 0.4, cd: 2.5, wind: 'raise', pose: 'toss', desc: 'Throws a javelin that floors them. Recharges in 2.5 seconds.' },
      },
    },
    art: { name: 'Last Stand Charge', cost: 50, target: 'front', mult: 1.7, hits: 1, state: 'launch', shieldSelf: 0.25, move: 'charge', desc: 'Raises a 25% shield, then charges and tosses the opponent high.' },
    chase: [{ on: 'down', name: 'Spear Vault', mult: 0.72, hits: 1, to: 'lift', move: 'vault' }],
    assist: { name: 'Spear Wall', type: 'rush', dmg: 0.28, state: 'reel', lunge: 0.9, reach: 2.3, pose: 'thrust', wind: 'charge', desc: 'Steps in front of you with a long thrust that knocks them back.' },
  },
  musketeer: {
    name: 'Ondine Lacroix', title: 'The Musketeer', role: 'Fencer', hue: '#3a7ad0', stance: 'rapier', reach: 'melee',
    ai: 'all', quote: 'Touché. Shall we call it a lesson?',
    norm: { lf: 'reel', hf: 'blast', up: 'rise', sweep: 'slide', shotHf: 'pistol', airShot: 'pistol', ov: { fH: { name: 'Lunge', oh: false, spikeAir: false, lunge: 2.2, fin: 'reel', ender: true, wind: 'charge', pose: 'thrust' }, bH: { name: 'Point Blank', type: 'shot', proj: 'pistol', speed: 22, life: 0.35, wind: 'aim', pose: 'aim' } } },
    hp: 1060, atk: 132, def: 32, ini: 112, crit: 0.15,
    kit: {
      move: { walk: 2.1, jump: 7.4, grav: 22, jumps: 1, dash: 'step', dashV: 12, back: 'hop', air: 1, guard: 'normal', traits: ['Air dash', 'Ground dash', 'Backstep'] },
      sp: {
        n: { name: 'Pistol Shot', type: 'shot', proj: 'pistol', speed: 26, dmg: 0.32, st: 0.26, rc: 0.3, cd: 1.4, air: true, wind: 'aim', pose: 'aim', desc: 'A fast pistol shot, with a short reload between shots.' },
        f: { name: 'Fleche', type: 'hit', dmg: 0.44, state: 'lift', st: 0.14, ac: 0.12, rc: 0.4, reach: 0.3, lunge: 3.2, wind: 'charge', pose: 'thrust', noArc: true, desc: 'A running lunge from long range that lifts them on the blade.' },
        b: { name: 'Riposte', type: 'counter', window: 0.3, st: 0.03, rc: 0.38, dmg: 0.55, state: 'reel', wind: 'charge', pose: 'thrust', desc: 'The tightest parry window, and the hardest counter.' },
        u: { name: 'Flourish', type: 'hit', dmg: 0.2, hits: 2, state: 'launch', st: 0.08, ac: 0.22, rc: 0.36, rise: 7.5, inv: 0.1, yHi: 2.6, air: true, wind: 'low', pose: 'upper', alt: 'slashOut', desc: 'Two rising cuts that launch.' },
        d: { name: 'Low Line', type: 'hit', dmg: 0.36, state: 'down', st: 0.12, ac: 0.1, rc: 0.38, reach: 0.7, lunge: 0.7, yHi: 0.9, wind: 'low', pose: 'thrust', noArc: true, desc: 'A low thrust at the knee that floors them.' },
      },
    },
    art: { name: 'Coup de Grace', cost: 40, target: 'front', mult: 0.42, hits: 4, state: 'down', move: 'coup', desc: 'Four lightning thrusts and a pistol shot that floors the opponent.' },
    chase: [{ on: 'lift', name: 'Point Blank', mult: 0.78, hits: 1, to: 'reel', move: 'pistol' }],
    assist: { name: 'Covering Fire', type: 'shot', proj: 'pistol', speed: 24, dmg: 0.24, pose: 'aim', wind: 'aim', desc: 'A fast pistol shot from behind you.' },
  },
};
