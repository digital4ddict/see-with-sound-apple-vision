# See With Sound

An accessibility experiment for Apple Vision Pro and iPhone. You throw a ball of sound at a wall, and it keeps calling from where it lands.

![The room drawn in light, with the ball on the wall](pictures/v4/5_ball_on_the_wall_from_4_metres.png)

> **Safety:** this is an art and research prototype, not a mobility aid. The room goes completely black, so you can't see real furniture, people or stairs. Clear your space first.

## The idea

It started with a videogame and the street crossings in Australia: the ones that make a sound, so people who can't see know where the other side is.

## How it works

1. **Throw.** One line of text tells you what to do: "to see, stick your hand out". Bend your arm and push your hand away from you. A ball flies from your palm, and you hear it travel. The hand that pushes first is the one that throws. The other hand does nothing.
2. **Hit.** It sticks to the real wall, floor or furniture with a thump. The pitch tells you what it hit.
3. **Listen.** It beats like an Australian crossing signal. The closer you get, the faster it beats.
4. **Call it back.** Push again and it flies back to your hand.

Rings of light show the sound moving over the scanned room. A glowing strip marks where the walls meet the floor. It stays visible even when it's quiet.

| The one text | Ball in the hand | Glowing strip |
|---|---|---|
| ![The text at the start](pictures/v4/1_the_one_text.png) | ![The ball in the hand](pictures/v4/2_ball_in_the_hand.png) | ![Glowing strip where wall and floor meet](pictures/v4/9_glowing_strip.png) |

## Use it

- **Vision Pro:** open the experience in Scenery and allow hand tracking and the room scan. Bloom, the extra glow, needs visionOS 27.
- **iPhone:** allow the camera, point the phone at a wall and tap to throw. Tap again to call it back. Models without LiDAR have sound and vibration, but no room lines.

## Load it into Scenery

1. Make a new immersive experience with the real room visible, People Occlusion on, and Placement set to "Start Without Placing".
2. In Library > Shaders, make four material shaders from `See_With_Sound_Room_v4.metal`, `See_With_Sound_Heart_v4.metal`, `See_With_Sound_Ball_v3.metal` and `See_With_Sound_Glow_v2.metal`. Use unlit lighting and turn tone mapping off.
3. Put the ids of your four shaders in the `SHADER_ROOM` line near the top of `See_With_Sound.js`.
4. Add an event On Experience Start with two actions: Set Surroundings Effect (Color Multiply, `#14171F`), then Run Script with `See_With_Sound.js`.

## Settings

They are at the top of `See_With_Sound.js`. `HANDOVER.md` lists them all.

| Setting | Default | What it does |
|---|---|---|
| `HAND` | 'first' | The hand that pushes first throws. Or 'right' or 'left' |
| `GUIDE` | true | The line of text at the start |
| `BLACK` | true | `false` shows your real room |
| `SKIRTING`, `SKIRTING_LEVEL` | 0.1, 0.5 | Height in metres and brightness of the glowing strip |
| `GRID` | 0.3 | Metres between the grid lines |
| `DIP`, `DIP_TIME` | 0.6, 0.55 | How much the grid dims behind a ring, and for how long |
| `GLOW` | 0.45 | Bloom |
| `VOLUME` | 1.5 | Loudness, 0 to 4 |
| `PULSE_GAP` | 0.38 | Seconds between rings. Never go below 0.35, because fast flashing can trigger seizures |

## What is tested

- Version 4 runs without errors in Scenery's Mac Preview, with pretend hands.
- In a computer test with a pretend body, 160 of 160 pushes counted, and 0 of 520 other movements threw by accident (version 3: 62 of 520).
- Versions 2 and 3 were tried on a Vision Pro. Version 4 has not been yet, so real hands, the ball on a real wall and the strip on a real room scan still need checking.
- Nothing has been tried on an iPhone.

Run the tests with Node:

```bash
node tools/test_script.js See_With_Sound.js
node tools/test_reach.js See_With_Sound.js
```

## Made by

RAF, with Claude and Scenery. The push and the aim come from [kamehameha-vision-pro](https://github.com/digital4ddict/kamehameha-vision-pro).
