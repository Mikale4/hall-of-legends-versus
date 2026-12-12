# Universal combat system and control scheme (project-wide spec)

Supplied by the project owner. This is the standing design specification for the
game: apply it to every character, moveset, mechanic, animation, input and combo
system unless the owner explicitly overrides it. Verbatim below.

---

For the fighting game we are developing, I want the universal combat system and control scheme to be a hybrid between Guilty Gear Strive and Melty Blood Actress Again Current Code (MBAACC).

Keep this in mind throughout the entire development process, especially when implementing new characters, movesets, combat mechanics, animations, input detection, and combo systems.

Every character must function within the same underlying combat engine, while retaining their individual gameplay identity, strengths, weaknesses, and unique mechanics.

## 1. UNIVERSAL CONTROL SCHEME

Use the following as our proposed universal button layout:

A = Light Attack
B = Medium Attack
C = Heavy Attack
D = Shield / Defensive Action
E = Dust / Unique Character Action

A+B = Dash
B+C = Throw
A+B+C = Roman Cancel
A+D = Burst

Directional notation follows traditional fighting game numpad notation, assuming the character is facing right:

```
7  8  9
4  5  6
1  2  3
```

7 = Up-Back
8 = Up
9 = Up-Forward
4 = Back
5 = Neutral
6 = Forward
1 = Down-Back
2 = Down
3 = Down-Forward

Additional notation:

j. = Airborne
c. = Close proximity
f. = Far proximity
[Button] = Hold button
[Direction] = Charge direction
\> = Chain or cancel
~ = Immediate follow-up
CH = Counter Hit
EX = Enhanced special move

All directional inputs must automatically reverse depending on which direction the character is facing.

## 2. GUILTY GEAR STRIVE INFLUENCES

Incorporate the following gameplay concepts:

- Roman Cancels
- Red Roman Cancel
- Blue Roman Cancel
- Purple Roman Cancel
- Yellow Roman Cancel
- Psych Burst
- Faultless Defense
- Counter-hit slowdown
- Dramatic counter-hit effects
- Wall breaks
- Wall splats
- Charged Dust attacks
- Command normals
- Overdrives
- High-impact attacks
- Character-specific movement options
- Character-specific movement restrictions
- Strike/throw pressure
- Guard crush
- Armor mechanics
- Unique character resources
- Meaningful hitstop
- Heavy visual and audio feedback
- Distinct character archetypes
- High-risk, high-reward decision-making

## 3. MELTY BLOOD ACTRESS AGAIN CURRENT CODE INFLUENCES

Incorporate the following gameplay concepts:

- Reverse Beat
- Flexible normal attack chains
- Ground-to-air combo transitions
- Aerial combo chains
- Aerial recovery
- Ground recovery
- Air throws
- Air blocking
- Double jumps
- Super jumps
- Air dashes
- Shielding
- Shield counters
- EX special moves
- Multiple special move strengths
- Jump-cancelable normal attacks
- Fast and responsive movement
- Flexible combo routing
- Character-specific cancel properties
- Technical pressure sequences
- Air-to-air combat
- Dynamic offensive and defensive interactions

Take inspiration from MBAACC's different Moon Styles where appropriate, while maintaining a coherent universal combat system.

## 4. CHARACTER ADAPTATION RULES

Whenever I provide a character description, moveset, reference, or command list, adapt that character to our game's universal combat system.

Do not assume that the original character's controls will automatically work within our engine.

If a move, mechanic, command, or ability would ordinarily be impossible because of our control scheme or existing systems, find a functional way to make it possible.

Do not remove important character abilities simply because they are difficult to implement.

Instead:

- Remap commands.
- Introduce directional normals.
- Introduce proximity-based normals.
- Introduce context-sensitive attacks.
- Introduce hold and release mechanics.
- Introduce charge inputs.
- Introduce follow-up inputs.
- Introduce stance-specific commands.
- Introduce character-specific mechanics.
- Introduce additional cancel windows.
- Expand the combat engine when genuinely necessary.

Preserve the character's intended gameplay identity throughout the adaptation.

Characters should have access to the appropriate mechanics for their archetype. Universal mechanics may have deliberate character-specific exceptions.

For example, a heavyweight grappler with intentionally restricted mobility should retain those restrictions even if other characters have access to universal air dashes and forward runs.

## 5. NORMAL ATTACK STRUCTURE

Each character should support an appropriate selection of the following attacks:

STANDING NORMALS:

5A = Standing Light
5B = Standing Medium
5C = Standing Heavy
5E = Dust / Unique Attack

CROUCHING NORMALS:

2A = Crouching Light
2B = Crouching Medium
2C = Crouching Heavy
2E = Sweep / Unique Low Attack

JUMPING NORMALS:

j.A = Jumping Light
j.B = Jumping Medium
j.C = Jumping Heavy
j.E = Jumping Unique Attack

COMMAND NORMALS:

6A = Forward Light / Anti-Air
6B = Forward Medium
6C = Forward Heavy
6E = Forward Unique Attack

Additional directional normals may include:

4A, 4B, 4C, 4E
3A, 3B, 3C, 3E
1A, 1B, 1C, 1E
j.2A, j.2B, j.2C, j.2E
j.6A, j.6B, j.6C, j.6E

PROXIMITY NORMALS:

c.A, c.B, c.C
f.A, f.B, f.C

Use these additional inputs whenever necessary to accommodate a character's complete moveset.

Not every character needs every possible normal attack.

## 6. SPECIAL MOVE STRUCTURE

Support traditional fighting game motion inputs, including:

236 = Quarter-circle forward
214 = Quarter-circle backward
623 = Dragon punch forward
421 = Dragon punch backward
41236 = Half-circle forward
63214 = Half-circle backward
632146 = Half-circle backward, forward
412364 = Half-circle forward, backward
22 = Double down
66 = Forward dash
44 = Backdash
[4]6 = Horizontal charge
[2]8 = Vertical charge
360 = Full rotation
720 = Double rotation
236236 = Double quarter-circle forward
214214 = Double quarter-circle backward

Support additional motions when required.

Special moves may have multiple strengths:

A = Light version
B = Medium version
C = Heavy version
A+C = EX version

Different strengths may affect:

- Startup
- Active frames
- Recovery
- Damage
- Range
- Movement distance
- Projectile speed
- Launch height
- Knockback
- Armor
- Invulnerability
- Frame advantage
- Combo potential
- Resource consumption

Only introduce multiple strengths when they make sense for the character.

## 7. INPUT DETECTION AND COMMAND PRIORITY

Build a reliable fighting game input parser that supports:

- Input buffering
- Motion leniency
- Charge inputs
- Button holds
- Button releases
- Negative-edge inputs where appropriate
- Simultaneous button inputs
- Directional input correction
- Cross-up protection where appropriate
- Input shortcuts
- Kara cancels
- Special cancels
- Super cancels
- Jump cancels
- Dash cancels
- Follow-up attacks
- Stance-specific inputs

Ensure overlapping commands do not accidentally activate the wrong move.

More specific valid commands should take priority over simpler commands.

For example, a completed 632146A command should take priority over an overlapping 236A command when both are detected and the character can legally perform either move.

The input parser must also distinguish between universal mechanics, special moves, EX moves, throws, and normal attacks.

Every move must be physically executable using the available controls.

## 8. COMBO AND CANCEL SYSTEM

The combo system should combine the flexibility of MBAACC with the impact and structured decision-making of Guilty Gear Strive.

Support:

- Light-to-medium-to-heavy chains
- Reverse Beat
- Heavy-to-light cancels where permitted
- Special cancels
- Super cancels
- Jump cancels
- Air combos
- Air-to-ground conversions
- Ground-to-air conversions
- Launcher attacks
- Ground bounces
- Wall bounces
- Wall splats
- Wall breaks
- Rejumps
- Air throws
- Roman Cancel extensions
- Character-specific combo routes
- Character-specific cancel restrictions

Implement appropriate safeguards against unintended infinite combos, including:

- Damage scaling
- Hitstun deterioration
- Gravity scaling
- Repeated-move restrictions
- Reverse Beat penalties
- Combo-specific resource management

Every character should have meaningful combo freedom without making every attack universally cancelable.

## 9. CHARACTER-SPECIFIC MECHANICS

The combat engine must be modular enough to support substantially different character archetypes.

Examples include:

- Grapplers
- Rushdown characters
- Zoners
- Puppet characters
- Trap characters
- Stance characters
- Charge characters
- Rekka characters
- Install characters
- Resource-management characters
- Setplay characters
- Counter-based characters
- Aerial specialists
- Heavyweight characters
- Glass cannons
- Technical all-rounders

Characters may possess unique mechanics such as:

- Armor
- Super armor
- Command grabs
- Projectile reflection
- Flight
- Teleportation
- Summons
- Stance switching
- Transformations
- Unique meters
- Ammunition
- Weapon switching
- Install states
- Special movement
- Additional air actions
- Restricted movement
- Character-specific defensive mechanics

Avoid hardcoding the entire combat engine around a single character's requirements.

## 10. MOVE DATA REQUIREMENTS

Every implemented attack should have clearly defined data for the following properties wherever applicable:

- Move name
- Input command
- Attack category
- Startup frames
- Active frames
- Recovery frames
- Total frames
- Damage
- Chip damage
- Hitstun
- Blockstun
- Hitstop
- Frame advantage on hit
- Frame advantage on block
- Counter-hit properties
- Attack level
- Hitbox
- Hurtbox
- Throwbox
- Pushbox
- Knockback
- Launch velocity
- Gravity
- Ground bounce
- Wall bounce
- Wall damage
- Knockdown type
- Invulnerability
- Armor
- Guard type
- Air-block properties
- Cancel windows
- Resource cost
- Resource gain
- Damage scaling
- Animation timing
- Sound effects
- Visual effects
- Screen shake

Use a consistent 60 FPS combat simulation unless our existing engine has another established standard.

Frame data should be configurable through character and move data rather than scattered throughout unrelated code.

## 11. CHARACTER IMPLEMENTATION REQUIREMENTS

Whenever I provide a new character, account for all of the following:

1. Physical appearance
2. Personality
3. Fighting archetype
4. Gameplay identity
5. Strengths and weaknesses
6. Movement mechanics
7. Standing normals
8. Crouching normals
9. Jumping normals
10. Command normals
11. Proximity normals
12. Ground throws
13. Air throws
14. Special moves
15. EX special moves
16. Super moves
17. Ultimate attacks
18. Unique character mechanics
19. Character-specific resources
20. Armor and invulnerability
21. Cancel routes
22. Combo structures
23. Offensive pressure
24. Defensive options
25. Advanced techniques
26. Animation requirements
27. Visual effects
28. Sound design
29. Frame data
30. Balancing considerations
31. Complete command list
32. Input compatibility
33. Implementation requirements

## 12. IMPLEMENTATION AND VALIDATION

Before considering a character complete, verify that:

- Every assigned command is executable.
- No unintended command conflicts exist.
- All attacks have working hit detection.
- All animations transition correctly.
- All special moves function as intended.
- All resources are consumed and generated correctly.
- All cancel windows work correctly.
- Throws respect appropriate throw immunity.
- Armor and invulnerability behave correctly.
- Grounded and airborne states are handled correctly.
- The character functions on both sides of the screen.
- The character can interact correctly with every existing fighter.
- The character retains their intended strengths and weaknesses.
- The character does not introduce unintended infinite combos.
- The character's complete command list matches their actual implementation.

When adapting a character, clearly distinguish between supplied mechanics, necessary control adaptations, and newly proposed balancing decisions.

Inspect our existing codebase before making architectural changes. Preserve working systems and integrate new functionality into the existing project wherever possible.

## 13. OVERALL DESIGN PHILOSOPHY

Our goal is to create a technically deep, expressive, fast-paced, anime-style fighting game that combines the fluidity, aerial freedom, defensive mechanics, and combo creativity of Melty Blood Actress Again Current Code with the impactful attacks, character individuality, resource management, and dramatic presentation of Guilty Gear Strive.

Every character should feel distinct.

Every character should have meaningful strengths and weaknesses.

Every character should have accessible fundamentals and room for advanced mastery.

Every character should be capable of functioning within our shared combat system without sacrificing the mechanics that define their playstyle.

Treat these instructions as an ongoing project-wide design specification. Apply them to all future characters, movesets, combat mechanics, and gameplay systems I provide unless I explicitly override them.

If something cannot currently be achieved within our existing framework, determine what needs to be added or modified to make it achievable, then implement the appropriate solution while preserving compatibility with the rest of the game.
