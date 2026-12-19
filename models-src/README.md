# Blender models

The 3D models in `public/models` are built by these scripts with Blender's
Python module (`pip install bpy`), no hand editing:

    python fountain.py     # fountain.glb and a test picture
    python lamps.py        # street-lamp.glb, bollard-lamp.glb, paper-lantern.glb
    python showcase1.py day|dusk   # pictures of the set together

They write to `out/` beside the scripts (change the paths at the top if needed).
Each model keeps a material name per part (stone, water, water_fall,
metal_green, lamp_glow, lantern_paper...) so the site can give each part its
own look and animate the water.
