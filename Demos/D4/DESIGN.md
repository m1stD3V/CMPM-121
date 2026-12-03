# Design

Fill this in as you go. Your partner, future teammates, and the review bot read it
to learn where your project is headed. Replace each _italic prompt_.

## Target

The player takes control of a dragon, looking to reclaim it's lost treasure by moving around the map and picking up various treasure items. Everytime the dragon collects and item, it grows in size, making it increasingly more difficult for the dragon not to run into any walls or itself.

## Menu choices

Two items from two different groups (see the D4 guide's "The menu" tab).

| Item          | Group   | Done when (in your words)                                                                                                                                                                                                  |
| ------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Powerups      | System  | 3 power ups are in the game and working and the code contains tests for all 3 powerups. Architecture for powerups is well designed and easily allows for a 4th powerup to be implemented with little code changes.         |
| Sound as Code | Content | Sound effects occurn when the dragon collects coins/jewels and grows in size, collects powerups, and runs into itself or game walls. These sounds effects are made in tools/build_sfx.py and and played in app/main.gd. |


## Words we use

Each word your project uses, what it means, and where it lives in code. A few are
already here from the starter; keep them accurate as you change things.

| Word      | Meaning                                                                               | In code                                        |
| --------- | ------------------------------------------------------------------------------------- | ---------------------------------------------- |
| cell      | one square of the grid                                                                | `Vector2i`                                     |
| session   | one run at the game, from the first tick until it ends; owns the board and the dragon | `Session` in `core/session.gd`                 |
| tick      | one step of the rules; the dragon moves one cell                                      | `Session.tick()`, `Dragon.tick()`              |
| tile kind | what a cell is made of, such as `floor` or `wall`                                     | `Board.TILES`, `TILES` in `tools/build_art.py` |
| piece     | one model in the kit: head, straight, turn, tail                                      | `Kit.Piece`, `PIECES` in `tools/build_art.py`  |
| food      | the items the dragon collects in order to 
|power up| give dragon special ability or stat boost |core/session.gd|
|signal| event admitted when something happened| core/session.gd, app/main.gd|
|sfx| sound effect generated through code| tools/build_sfx.py, app/main.gd
grow                                        | session.gd, main.gd                            |

## Where things live

Game rules live within the core folder, with Dragon.gd containing movement and Sessions.gd handling everything else such as food, score, and map mechanics. The drawing happens in main.gd located in the app folder. Main.gd within the app folder calls an update function called tick() at gameplay tick intervals, and this update function calls functions within the core folder.

## Adding a tile kind

Define the tile in board.gd located in the core folder, change it's appearing in build_art.py located in the tools file, add tile design to stage.gd so the game knows which mesh to use when creating the tile, add any functionality for the tile in main.gd, nad lastly create tests for the tile in board_test.gd and/or session_test.gd depending on the functionality.

## Patterns, and what they bought us

_Each pattern you used on purpose, where it is, and what it made easier (or harder).
Where a SOLID principle explains why it helped (for example, open/closed: a new tile
kind or powerup is added, not edited in), say which one._

observe: session emmits signal when gameplay happened, main.gd listen and play sound effect. allow us ot change
"Fly weight": dragon section share meshes instead of create meshes everytime, reduce resources overtime

## One idea we carried over

_Pick one idea you used earlier this quarter in TypeScript (for example a Command queue,
a core kept apart from the framework, data-driven content, or a boundary gate) and
describe its transfer at three levels:_

- _**The problem:** missing game logic with graphic and sound which make the game harder to playtest._
- _**The practice:** seperate game rule from presentation
- _**The mechanism:** In D3 we used typescript, d4 gdscript weiht serpate core. let us test the mechanic without running the mechanic

## Sources we relied on

Claims about how Godot or Blender behaves, checked against the documentation for the
versions we run (Godot 4.7, Blender 5.2). Add a row when a decision depends on one.

| Claim                                                                                                                                                                    | Source (link)                                                                                                             | How we checked it                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Metallic set on a Principled BSDF is copied into the exported glTF (`metallicFactor`), so the dragon's gold spikes reach the game as metal rather than painted-on colour | [glTF 2.0, "Exported Materials → Metallic and Roughness"](https://docs.blender.org/manual/en/5.2/addons/scene_gltf2.html) | Set `DragonGold` (`*`) to metallic 0, rebuilt with `deno task art`, and rebuilt the dragon in `deno task dev`: the flank and head spikes went flat and tan. Back at 1.0 they caught the sky light again. Godot's imported material for `art/dragon_kit.glb` reports Metallic 1.0, Roughness 0.28. |

[Ember Dragon](https://github.com/rndmcnlly/ember-dragon) professor sound code for reference for sound implement