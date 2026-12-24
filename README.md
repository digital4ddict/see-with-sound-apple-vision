# See With Sound

An accessibility experiment for Apple Vision Pro and iPhone. You throw a ball of sound at a wall, and it keeps calling from where it lands.

![The room drawn in light, with the ball on the wall](pictures/v3/9_white_band_and_ring.png)

> **Safety:** this is an art and research prototype, not a mobility aid. The room goes completely black, so you can't see real furniture, people or stairs. Clear your space first.

## The story

This is the text of the opening screen:

> this started with a videogame and the street crossings in australia. the ones that make a sound, so people who can't see know where the other side is.
>
> i also knew someone who couldn't see well. i reckon this kinda tech could help people like him so much.
>
> so this is an experiment. throw a sound at the wall and listen to where it lands.

## How it works

1. **Opening.** The title appears, then the buttons "the story" and "start". Look at a button and pinch.
2. **Throw.** Bend your arm and push your hand out, in any direction. A ball flies from your palm, and you hear it travel.
3. **Hit.** It sticks to the real wall, floor or furniture with a thump. The pitch tells you what it hit.
4. **Listen.** It beats like an Australian crossing signal. The closer you get, the faster it beats.
5. **Call it back.** Push again and it flies back to your hand.

Rings of light show the sound moving over the scanned room. A solid white band marks where the walls meet the floor, like the strips in accessible buildings. It stays visible even when it's quiet.

| Opening | White band | Ball |
|---|---|---|
| ![Opening screen](pictures/v3/1_opening.png) | ![White band where wall and floor meet](pictures/v3/8_white_band_close_up.png) | ![The ball close up](pictures/v3/7_ball_close_up.png) |

## Use it

- **Vision Pro:** open the experience in Scenery and allow hand tracking and the room scan. Bloom, the extra glow, needs visionOS 27.
- **iPhone:** allow the camera, point the phone at a wall and tap to throw. Tap again to call it back. Models without LiDAR have sound and vibration, but no room lines.

## Load it into Scenery

1. Make a new immersive experience with the real room visible, People Occlusion on, and Placement set to "Start Without Placing".
2. In Library > Shaders, make three material shaders from `See_With_Sound_Room_v3.metal`, `See_With_Sound_Ball_v3.metal` and `See_With_Sound_Glow_v2.metal`. Use unlit lighting and turn tone mapping off.
3. Put the ids of your three shaders in the `SHADER_ROOM` line near the top of `See_With_Sound.js`.
4. Add an event On Experience Start with two actions: Set Surroundings Effect (Color Multiply, `#14171F`), then Run Script with `See_With_Sound.js`.

## Settings

They are at the top of `See_With_Sound.js`. `HANDOVER.md` lists them all.

| Setting | Default | What it does |
|---|---|---|
| `INTRO` | true | The opening screen |
| `GUIDE` | true | The step-by-step texts |
| `BLACK` | true | `false` shows your real room |
| `SKIRTING`, `SKIRTING_LEVEL` | 0.1, 0.5 | Height in metres and brightness of the white band |
| `GRID` | 0.3 | Metres between the grid lines |
| `DIP`, `DIP_TIME` | 0.6, 0.55 | How much the grid dims behind a ring, and for how long |
| `GLOW` | 0.45 | Bloom |
| `VOLUME` | 1.5 | Loudness, 0 to 4 |
| `PULSE_GAP` | 0.38 | Seconds between rings. Never go below 0.35, because fast flashing can trigger seizures |

## What is tested

- Version 3 runs without errors in Scenery's Mac Preview, with pretend hands.
- In a computer test with a pretend body, 160 of 160 pushes counted, and 1 of 120 other movements threw by accident.
- Version 2 was tried on a Vision Pro. Version 3 has not been yet, so real hands, gaze and pinch, the darkened arms and the white band on a real room scan still need checking.
- Nothing has been tried on an iPhone.

Run the tests with Node:

```bash
node tools/test_script.js See_With_Sound.js
node tools/test_reach.js See_With_Sound.js
```

## Made by

RAF, with Claude and Scenery. The push and the aim come from [kamehameha-vision-pro](https://github.com/digital4ddict/kamehameha-vision-pro).
