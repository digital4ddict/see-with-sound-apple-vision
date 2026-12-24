# See With Sound

I built this because of two things: a video game, and the pedestrian crossings in Australia, the ones that make a sound so people who can't see know where the other side is. I also knew someone who couldn't see well, and I believe this kind of technology could help people like him so much.

So this is an accessibility experiment for Apple Vision Pro and iPhone. Throw a sound at the wall, and listen to where it lands.

![Throwing the ball of sound into the dark. It hits the wall, and rings of light draw the whole room](pictures/throw.gif)

*Recorded on Apple Vision Pro, in a real room. It has sound in the headset: you hear the ball fly, hit the wall and beat from there.*

**Try it:** [open See With Sound in Scenery](https://scnry.app/Fn9CRAlT78b)

> **You need the Scenery beta.** This is still in beta, because it uses Scenery's newest room scanning. Without the beta you may see "Incompatible App Version". You can ask for access in [Scenery's Discord](https://discord.gg/KJCK4d8F9y).

> **Safety:** this is an experiment, not a mobility aid. The room goes completely black, so you can't see furniture, people or stairs. Clear your space first.

## What it does

1. **Stick your hand out.** Bend your arm and push your hand away from you. A ball of sound flies off, and you hear it travel. The hand you push first is the one that throws.
2. **It hits the wall and stays there.** You hear a thump. The pitch tells you what it hit: low for the floor, higher for furniture, highest for doors and windows.
3. **It calls you.** The ball beats like a crossing signal, slower when you're far away and quicker when you're near.
4. **Push again** and it flies back to your hand.

The sound also draws the room. Rings of light run from the ball over your real walls, floor and furniture.

![Rings of light run over the floor and walls, then the ball flies back to the hand](pictures/call_back.gif)

**The glowing floor strip** marks where the walls meet the floor. It's based on the contrasting strips some buildings have along the bottom of the walls, which make the edge of a room easier to see. It stays on when everything is quiet.

![The floor strip up close, in the Mac Preview](pictures/v4/9_glowing_strip.png)

## Using it

- **Vision Pro:** allow hand tracking and the room scan. Bloom, the extra glow, needs visionOS 27.
- **iPhone:** allow the camera, point the phone at a wall and tap to throw. Tap again to call the ball back. Models without LiDAR should have sound and vibration, but no room lines.

## Load it into Scenery yourself

1. Make a new immersive experience with the real room visible, People Occlusion on, and Placement set to "Start Without Placing".
2. In Library > Shaders, make four material shaders from the four `.metal` files whose names end in `Room_v4`, `Heart_v4`, `Ball_v3` and `Glow_v2`. The top lines of each file list its parameters and blend mode. Use unlit lighting and turn tone mapping off.
3. Put the ids of your four shaders in the `SHADER_ROOM` line near the top of `See_With_Sound.js`.
4. Add an event On Experience Start with two actions: Set Surroundings Effect (Color Multiply, `#14171F`), then Run Script with `See_With_Sound.js`.

## Settings

They are all at the top of `See_With_Sound.js`, each with a short explanation. The main ones:

| Setting | Default | What it does |
|---|---|---|
| `HAND` | 'first' | The hand that pushes first throws. Or 'right' or 'left' |
| `GUIDE` | true | The line of text at the start |
| `BLACK` | true | `false` shows your real room |
| `SKIRTING`, `SKIRTING_LEVEL` | 0.1, 0.5 | Height in metres and brightness of the floor strip |
| `GRID` | 0.3 | Metres between the grid lines |
| `SLOW`, `FAST` | 0.52, 2.5 | Beats per second, far away and up close |
| `GLOW` | 0.45 | Bloom |
| `VOLUME` | 1.5 | Loudness, 0 to 4 |
| `PULSE_GAP` | 0.38 | Seconds between rings. Never go below 0.35, because fast flashing can trigger seizures |

## What is tested, and what isn't

- This version runs without errors in Scenery's Mac Preview, with pretend hands.
- In a computer test with a pretend body, 160 of 160 pushes counted, and 0 of 520 other movements threw by accident.
- RAF has tried this version on a Vision Pro, and it works well.
- It hasn't been tried on an iPhone.
- It hasn't been tested with blind or low vision people.

Run the tests with Node:

```bash
node tools/test_script.js See_With_Sound.js
node tools/test_reach.js See_With_Sound.js
```

## Made by

RAF ([@digital4ddict](https://github.com/digital4ddict)), with Claude and [Scenery](https://scenery.app). The push and the aim come from my own [kamehameha-vision-pro](https://github.com/digital4ddict/kamehameha-vision-pro).
