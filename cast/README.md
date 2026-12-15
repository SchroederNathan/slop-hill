# The Bell Below • Character library

The Clerk, the Creel, the Toller and Kit Vale are the four performances in [The Bell Below](https://the-bell-below.pages.dev/). Distances are in metres. The clips play at 30 frames per second.

## Editing a performance

1. Open a Blender file. It contains the highest detail body, its armature, packed textures, and a separate collection of lights, slate and a camera for portraits. The files were tested in Blender 5.2.3. Press Space to play the opening action. F12 renders the portrait.
2. Press Shift + Alt + Z to toggle viewport overlays. Select **Performance** in the Outliner and enter Pose Mode. Use the armature's Bone Collections to isolate the body, feet, head, arms, digits or moving fittings.
3. Switch a panel to the Dope Sheet and select **Action Editor**. Choose an action and set the end frame to the length shown below. The actions are baked onto the deform bones, so save a copy before changing the keys.
4. To inspect individual weights, select the body mesh and choose Weight Paint. Vertex group names match the joints. The portrait collection can be removed without touching the rig.

The Blender materials use the same hand-authored surface fields and colour information as the game. They approximate the real-time lighting in Cycles. The portable glTF files contain the rig, vertex colours and sampled motion. They open on the highest detail level. Alternate meshes share the same skeleton and are available to a loader through the glTF mesh array.

| Character | Bones | Closest | Near | Middle | Far |
| --- | ---: | ---: | ---: | ---: | ---: |
| Clerk | 63 | 271,210 | 83,132 | 22,048 | 8,358 |
| Creel | 74 | 332,336 | 90,216 | 16,628 | 5,610 |
| Toller | 71 | 439,142 | 137,122 | 37,420 | 11,514 |
| Kit | 58 | 204,352 | 65,750 | 16,866 | 8,982 |

Triangle counts are per mesh. Each character uses one mesh at a time. Kit's hood is hollow for the first-person view. The game keeps it in reflections and shadows.

| Character | Actions and last frames |
| --- | --- |
| Clerk, Creel, Toller | Listen 165, Walk 180, Reach 102, Recoil 59, Recover 132 |
| Kit | Listen 165, Run 90, Reach 60, Brace 72, Watch 102 |

## Motion in the browser

The game solves the pose from the terrain, movement, sight lines and contact on every frame. It also moves the jaws, the five masks, the bell clapper, coat tails, fingers and watch hands. The exported actions sample those controllers under repeatable conditions and keep world travel separate. The browser adds the live foot planting, steering, reaching, impact and recovery appropriate to each encounter.

The mesh carries a four-channel attribute named `_SURFACE`. Red identifies the material slot in units of 1/255. Green carries baked visibility, blue controls transmission, and alpha stores local details. The `Tailor` attribute in the Blender files preserves the unposed coordinates for projection. This keeps woven and worn detail on the moving fabric.
