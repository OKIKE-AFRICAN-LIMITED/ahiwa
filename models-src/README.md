# Blender models

The 3D models in `public/models` are built by these scripts with Blender's
Python module (`pip install bpy`), no hand editing:

    python fountain.py     # fountain.glb and a test picture
    python lamps.py        # street-lamp.glb, bollard-lamp.glb, paper-lantern.glb
    python showcase1.py day|dusk   # pictures of set 1 together
    python stall.py        # stall-frame.glb (platform, posts, braces, counter, crates)
    python showcase2.py    # a picture of a street with stalls, verges and lamps
    python people.py       # people.glb: body parts for the crowd, each in a unit box
    python showcase3.py    # a picture of a few people posed as the site poses them
    python goods.py        # goods.glb (fabric, shirts, baskets, bottles, carvings, pictures, phones, radios, jars, books, pots, mats, crates) and a picture

They write to `out/` beside the scripts (change the paths at the top if needed).
Each model keeps a material name per part (stone, water, water_fall,
metal_green, lamp_glow, lantern_paper...) so the site can give each part its
own look and animate the water.
