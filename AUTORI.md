# Credits and licences

These credits belong to the game. Keep them with the files.

## Car models from Sketchfab (converted and simplified for the game)

| Files in `auta` | Car | Author | Licence |
|---|---|---|---|
| `octRSl` | Skoda Octavia RS 2020 | [D_U (@DU1701)](https://sketchfab.com/3d-models/none-d567807ce57e415ba9a1ffdf07e0cf5b) | CC BY 4.0 |
| `pas` | VW Passat B8 | [D_U (@DU1701)](https://sketchfab.com/3d-models/none-de203c04b4da40c8beb9a460ffe3eb7e) | CC BY 4.0 |
| `fab` | Skoda Fabia Mk.2 | [barking_dogo](https://sketchfab.com/3d-models/none-e2e0be2c52994e3bb6cae225f3e7482d) | CC BY |
| `felic` | Skoda Felicia | [SimonStrikesBack](https://sketchfab.com/3d-models/none-1ff62fd01ecb4dd8bd01fd098b499c05) | CC BY |
| `ceed` | Kia Ceed | [JakobOlbracht](https://sketchfab.com/3d-models/none-2874517681bc475e904f81ecf5dcb1db) | CC BY |
| `dus` | Dacia Duster | [solid3DDD / Danut_Stanciu](https://sketchfab.com/3d-models/none-ea275644cd634593b6a97eacf0ede405) | CC BY |
| `t6` | VW T6 | [IrisProcess](https://sketchfab.com/3d-models/none-b36c0e9bf97b479f9193cce337f4d4c2) | CC BY |
| `duc` | Fiat Ducato | [razor24](https://sketchfab.com/3d-models/none-8a651ad182414bb0a8b6c6d8d5bd7c01) | CC BY |
| `m3` | BMW M3 G80 | [Cherk (@alex20010804)](https://sketchfab.com/3d-models/none-e7d8be35e2f34b7f84e0543fff7fda27) | CC BY |
| `p911` | Porsche 911 Turbo S (992) | [S.K. (@Streetsraker)](https://sketchfab.com/3d-models/none-b364d1710bc24c76ac0c613fbbaea8f0) | CC BY |
| `gtr` | Nissan GT-R | [iSteven (@OneSteven)](https://sketchfab.com/3d-models/none-5f5781614c6f4ff4b7cb1d3cff9d931c) | **CC BY-NC, non-commercial only** |

The other cars are built by the scripts in `modely/`.

## Map

- Roads, buildings, rivers, businesses: [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL)
- Terrain and road heights: airborne laser scanning, UGKK SR (DMR 5.0), via [Mapterhorn](https://mapterhorn.com/attribution/)
- Roof colours: Ortofoto, GKU Bratislava, NLC

## Skies (Ultra)

From [Poly Haven](https://polyhaven.com/), licence CC0. `nastroje/obloha.py` made `obloha/` from them: upper half only, turned to the sun of the game, sun disc removed, compressed.

- Day: [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) by Greg Zaal, sky edits Jarod Guest
- Evening: [Kloppenheim 06 (Pure Sky)](https://polyhaven.com/a/kloppenheim_06_puresky) by Greg Zaal, sky edits Jarod Guest; only the colours and brightness were changed to a sunset
- Night: [Qwantani Night (Pure Sky)](https://polyhaven.com/a/qwantani_night_puresky) by Greg Zaal, processing Jarod Guest
- Rain: [Overcast Soil (Pure Sky)](https://polyhaven.com/a/overcast_soil_puresky) by Sergej Majboroda, sky edits Jarod Guest

## Surface textures (Ultra)

From [Poly Haven](https://polyhaven.com/), licence CC0. `nastroje/textury.py` made `textury/` from them: roads, grass ground and pavements use the colours, bumps and roughness; walls and roofs keep the colour of each house from the game, the photo only adds detail, bumps and roughness.

- Main roads, car parks: [Asphalt 04](https://polyhaven.com/a/asphalt_04) by Sergej Majboroda (photography), Jenelle van Heerden (processing)
- Side roads: [Asphalt 02](https://polyhaven.com/a/asphalt_02) by Rob Tuytel
- Grass ground: [Leafy Grass](https://polyhaven.com/a/leafy_grass) by Charlotte Baglioni
- Forest floor: [Forrest Ground 01](https://polyhaven.com/a/forrest_ground_01) by Rob Tuytel
- River banks and river bed: [Ganges River Pebbles](https://polyhaven.com/a/ganges_river_pebbles) by Amal Kumar
- Plaster walls: [Painted Plaster Wall](https://polyhaven.com/a/painted_plaster_wall) by Amal Kumar
- Walls of a few old houses: [Worn Plaster Wall](https://polyhaven.com/a/worn_plaster_wall) by Dimitrios Savva
- Base of the walls and wooden gables: the concrete and planks listed under fences
- Brick walls and plinths: [Red Brick](https://polyhaven.com/a/red_brick) by Rob Tuytel
- Stone walls and plinths: [Stone Brick Wall 001](https://polyhaven.com/a/stone_brick_wall_001) by Dimitrios Savva (photography), Rico Cilliers (processing)
- Grey roofs: [Grey Roof Tiles 02](https://polyhaven.com/a/grey_roof_tiles_02) by Rob Tuytel
- Red roofs: [Clay Roof Tiles 03](https://polyhaven.com/a/clay_roof_tiles_03) by Amal Kumar
- Pavements: [Concrete Pavement](https://polyhaven.com/a/concrete_pavement) by Charlotte Baglioni

## Grass blades (Ultra)

From [ambientCG](https://ambientcg.com/) by Lennart Demes, licence CC0. `nastroje/trava.py` packed the scanned blades and seed heads into `textury/trava.webp`.

- Green blades: [Foliage 001](https://ambientcg.com/a/Foliage001)
- Dry seed heads: [Foliage 002](https://ambientcg.com/a/Foliage002)

## Tree and bush branches (Ultra)

From [Poly Haven](https://polyhaven.com/), licence CC0. `nastroje/vetvy.py` put single twigs of these models together in Blender and rendered them to `textury/vetvy_f.webp` and `vetvy_n.webp`; the models themselves are not in the game.

- [Searsia Lucida](https://polyhaven.com/a/searsia_lucida) by James Ray Cock (modelling), Jenelle van Heerden (photography)
- [Shrub 04](https://polyhaven.com/a/shrub_04) by Rico Cilliers
- [Fir Sapling Medium](https://polyhaven.com/a/fir_sapling_medium) by Rob Tuytel (photography), Rico Cilliers (modelling)
- [Island Tree 02](https://polyhaven.com/a/island_tree_02) by Rob Tuytel (scanning, processing), Rico Cilliers (cleanup, processing)

## Fences (Ultra)

From [Poly Haven](https://polyhaven.com/), licence CC0. `nastroje/textury.py` packed them into `textury/ploty_f.jpg` and `ploty_n.jpg`; every fence keeps its own colour from the game.

- Wood: [Weathered Brown Planks](https://polyhaven.com/a/weathered_brown_planks) by Dimitrios Savva (photography), Rico Cilliers (processing)
- Metal: [Green Metal Rust](https://polyhaven.com/a/green_metal_rust) by Rob Tuytel
- Walls and concrete bases: [Concrete Wall 008](https://polyhaven.com/a/concrete_wall_008) by Charlotte Baglioni (photography), Dario Barresi (processing)

## Building heights

The heights of the buildings and the flat roofs in `mapa.json` come from the airborne laser scanning of Slovakia. `nastroje/vysky_domov.py` matched them to the buildings of the game.

- Laser scanning data: **LLS: ÚGKK SR** (Úrad geodézie, kartografie a katastra Slovenskej republiky)
- Buildings made from it: [Freemap Slovakia](https://www.freemap.sk/) ([data](https://download.freemap.sk/lidar-budovy/))

## Sounds

The engine of the Audi RS 6 (`zvuk/rs6.mp3`, `rs6.json`) is made from recordings of a Ferrari F40 LM (1991). They were cut into loops, evened out and levelled by `nastroje/zvuk_auta.py`:

- Recording: `Ferrari_F40_LM_t5_Onbrd_Start_Fast_Drive_Various_Stop_Off_Turbo_Wastegate_DPA4061.wav`
- Author: Pole Position, from the [Sonniss GDC 2019 Game Audio Bundle](https://sonniss.com/gameaudiogdc) ([download](https://archive.org/details/GameAudioGDCPart5))
- Licence: Sonniss GDC bundle licence, royalty free, use in games allowed; the original recordings must not be shared on their own

All other sounds are generated by the code of the game (other engines in `zvuk.js`).

The game is not connected with any car maker or fuel company.
