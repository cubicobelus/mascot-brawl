# Mascot Brawl (working title)

A platform fighter in your browser with college football mascots. Knock the other mascot off the
stage: the more damage they have, the farther they fly. Plain HTML and JavaScript on a canvas, no build step,
no dependencies.

![Mascot Brawl character select: a grid of SEC and Big 12 mascots.](preview.jpg)

## Play

**[▶ Play in your browser](https://cubicobelus.github.io/mascot-brawl/)**: nothing to download or install. Needs a
keyboard.

To run it offline, download the repo and open `index.html` in a browser.

## Controls

| | Player 1 | Player 2 |
|---|---|---|
| Move | A / D | Left / Right |
| Jump (twice in the air for most) | W | Up |
| Down (drop through, fast fall) | S | Down |
| Attack | F | K or Numpad 1 |
| Special | G | L or Numpad 2 |

Attack and special both change with the direction held. Attack: neutral, sideways, up, down (a spike in the
air). Special: four moves unique to each mascot; up special is the way back to the stage. Landing and taking hits
fills the **Heisman meter**; when it is full, press attack and special together for that mascot's super move.
**C** on the select screen switches player 2 between CPU and human. **P** pauses, **Esc** goes back to the select
screen.

## Mascots

The first wave is every SEC and Big 12 mascot: all 32 are playable, from **Hairy Dawg** (Georgia) and **Mike the
Tiger** (LSU) to **Bevo** (Texas) and **Pistol Pete** (Oklahoma State).

## Stages

16 stages: a neutral Practice Field with no hazards, plus 15 home stadiums, each with its own hazard (switch hazards
off with **H** on the stage select). For example, at Boone Pickens Stadium (Oklahoma State) the Spirit Rider gallops
across the field after a KO, the O-S-U chant bumps anyone on the floating platforms, and a prairie wind sometimes
pushes everyone sideways.

## License

MIT, see [LICENSE](LICENSE).
