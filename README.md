# Focus Lab

Focus Lab is an offline calculator for a dressage photographer. Set the camera, the lens, how far you are standing, and the angle of the horse. It tells you whether the nose, the horse's eye, the rider, and the hindquarters fall inside the sharp zone — and what to change when they do not.

Plain TypeScript on Vite keeps that optics math in a module tests can run directly, with no UI framework; a manifest and a generated service worker make the same build installable and usable with no network.

No accounts, no analytics, no ads, and no paid services. Shutter speed and ISO do not change the focus result. The gait table and the lighting estimate use them.

## Run it

```bash
npm install
npm test
npm run dev
```

The dev server is at [http://127.0.0.1:4178/focus-lab/](http://127.0.0.1:4178/focus-lab/).

```bash
npm run build
npm run preview
```

The preview server uses port 4189, still under `/focus-lab/`. The production build precaches its files in a service worker, so a home-screen install opens with no connection. Add it from the browser's install / Add to Home Screen action. `vite.config.ts` sets `base` to `/focus-lab/`. The manifest `start_url`, `scope`, and icon paths, and the service worker scope, use that same prefix, so a home-screen install of the GitHub Pages site stays inside `https://devilscowboy.github.io/focus-lab/` and still opens offline.

GitHub Pages is built by `.github/workflows/pages.yml` (test, Vite build, `actions/upload-pages-artifact`, `actions/deploy-pages`). In the repo settings, set Pages to deploy from GitHub Actions. The site is [https://devilscowboy.github.io/focus-lab/](https://devilscowboy.github.io/focus-lab/).

## What you can set

- **Body.** DSLR or mirrorless, then manufacturer, then model. The default is the Nikon D850. The list covers current and popular bodies from Canon, Nikon, Sony, Fujifilm, Panasonic, OM System, Pentax, Leica, Hasselblad, and Sigma, plus a custom sensor. Circle of confusion is the sensor diagonal divided by 1,500. A 35.9 × 23.9 mm full-frame sensor is about 0.029 mm. The D500's 23.5 × 15.7 mm sensor is about 0.019 mm. Printed charts often round those to 0.030 mm and 0.020 mm.
- **Lens.** Mount, then manufacturer, then lens. The default is the Nikon AF-S 70–200mm f/2.8E FL ED VR. Focal length stays inside the lens range. Aperture is full stops and 1/3 stops, and it will not open wider than the lens allows at that focal length (variable zooms tighten toward the long end). A custom lens is still there.
- **Shutter and ISO.** Used by the gait table and the lighting estimate. They do not change the focus result.
- **Depth-of-field table.** Live rows for f/2.8, 4, 5.6, 8, 11, and 16, clamped to the lens maximum aperture. Columns are near limit, far limit, total depth, and whether nose, eye, rider, and hindquarters are all sharp at the current angle. The current f-stop row is highlighted. Tap a row to set that f-stop. Feet and meters follow the distance toggle.
- **Shutter by gait.** Halt, walk, trot, canter, and extended. Each row is the shutter that keeps motion blur inside the circle of confusion, plus whether the current shutter is OK or too slow. The 1/focal-length handheld rule is shown above the table.
- **Lighting.** Full sun, partial shade, full shade, overcast, or indoor arena, plus none, partial, or full shadows. The card suggests a starting ISO for the current f-stop and shutter. The label reads **Estimate, check your meter.**
- **Distance.** Feet by default, with a meters toggle. The math stays in meters. This is the distance from the camera to the point you focus on.
- **Focus.** Horse's eye, rider's eye, or an offset along the body from the horse's eye.
- **Angle.** Head-on (0°), off-center (45°), perpendicular (90°), or any angle from 0° to 180°. The horse pivots around the focus point. 180° is from behind. On the top-down view, drag the horse to change distance and angle, and drag the ring by the nose to turn it. The shaded band is the sharp zone between the near and far limits, drawn square to the camera's sight line.
- **Horse and rider size.** Closed by default. Body length and rider setback start at the cited warmblood and dressage-seat values. Reset defaults restores them.
- **Arena.** Open field, or a 20×40 m or 20×60 m dressage arena drawn to scale. The photographer drags along the rail and stays aimed at the horse. The horse stays inside the arena. Arena size labels follow the feet or meters toggle.

## Arena letters

The competition arena is 60 m long and 20 m wide, measured inside the enclosure. [FEI Dressage Rules](https://inside.fei.org/sites/default/files/FEI_Dressage_Rules_2026_Clean_Version.pdf), 26th edition with updates effective 1 January 2026, Article 411 and Annex 1. Annex 1 places the long-side letters 6 m from the short sides and 12 m apart: K, V, E, S, H on one side and F, P, B, R, M on the other, with A and C at the centers of the short sides. The center line carries D, L, X, I, and G.

The 20×40 m small arena, used for USEF introductory and other lower-level tests, keeps the 6 m corner offset. E and B sit at the 20 m midpoint, 14 m from the neighboring letters. Its letters are A, K, E, H, C, M, B, F, with D, X, and G on the center line.

## Formulas

Distances inside the math are millimeters. Subject distance is entered in meters and converted.

Circle of confusion:

```
c = sensor diagonal / 1500
```

Hyperfocal distance (the definition that includes one focal length):

```
H = f² / (N c) + f
```

Near and far limits of acceptable sharpness. Far is infinity when the subject is at or beyond H:

```
near = s (H − f) / (H + s − 2f)
far  = s (H − f) / (H − s)
```

`f` is focal length, `N` is the f-number, `c` is the circle of confusion, `s` is subject distance. These are the same limits as the form that uses `H′ = f² / (N c)` without the added focal length:

```
near = H′ s / (H′ + s − f)
far  = H′ s / (H′ − (s − f))
```

The two forms agree to well under a millimeter. `src/math/dof.test.ts` checks both, against values computed from the formulas for eight cases. The table is in [docs/verification.md](docs/verification.md).

### Angle

Landmarks sit on a straight horizontal axis from the muzzle toward the tail. The camera stays a distance `s` from the focus point and walks around it. `θ` is 0° head-on (nose closest), 90° perpendicular, 180° from behind.

```
z = s + (x − xFocus) · cos θ
```

A point is in focus when `z` lies between the near and far limits (and is still in front of the camera). The rider is also set up above the withers. That height changes the straight-line distance by about a centimeter or two at show distances, so the in-focus check uses `z`, the distance along the camera axis. Slant range is computed and tested, and it is not what the badges use.

When something is outside the sharp zone, Focus Lab searches for the widest f-stop that gets all four points in, a distance that does it at the current f-stop, and a better focus point when one exists. If the sharp zone is shorter than the gap from the eye to the rider, it says so instead of inventing a focus point.

The depth-of-field table reuses the same near and far limits, then runs the axis-depth check at each listed f-stop. One reference row is the default shot: Nikon D850, 200 mm, f/2.8, 49.2 ft, circle of confusion = diagonal / 1500. That row reads 47.8–50.7 ft.

### Shutter and motion blur

A point moving across the frame at speed `v` (m/s), subject distance `s` (m), and focal length `f` (mm) moves on the sensor at about `(f / (s × 1000)) × v × 1000` mm/s. Blur stays inside the circle of confusion `c` when

```
t ≤ c × s / (f × v_blur)
```

`t` is the shutter in seconds. Angle 0° is head-on, so body travel is toward or away from the camera. Angle 90° is side-on, so the full speed crosses the frame:

```
v_across = v × |sin θ|
```

Motion toward the camera changes the subject's size more than it streaks the picture, so the table uses the across-frame part. Legs move faster than the body. Hilary Clayton has said the peak speed of the hoof is about twice the horse's speed, so the blur speed is

```
v_blur = 2 × v × max(|sin θ|, 0.4)
```

The 0.4 floor keeps hoof rise and fall in the budget when the horse comes straight at the camera. Halt is 0 m/s, so any shutter is OK for subject motion. The handheld rule is separate: stay at `1/f` seconds or faster, with `f` in millimeters.

Approximate body speeds used in the table:

| Gait | Speed |
| --- | --- |
| Halt | 0 m/s |
| Walk | 1.7 m/s |
| Trot | 4.0 m/s |
| Canter | 5.5 m/s |
| Extended | 7.0 m/s |

These sit inside the measured dressage ranges. Clayton measured medium walk at 1.73 m/s and extended walk at 1.82 m/s. Working trot was 3.61 m/s, medium trot 4.47 m/s, and extended trot 4.93 m/s. Extended canter was about 5.97 m/s. The 7 m/s extended row is a fast gallop above that dressage canter.

### Exposure estimate

Exposure value at ISO 100:

```
EV_100 = log2(N² / t)
```

A scene EV and the current f-stop and shutter imply a starting ISO:

```
ISO = 100 × 2^(EV_settings − EV_scene)
```

The suggested ISO is the nearest value on the camera list. Scene EV comes from the Wikipedia / ANSI table, then a shadow drop:

| Light | EV_100 |
| --- | --- |
| Full sun | 15 |
| Partial shade | 14 |
| Full shade | 12 |
| Overcast | 12 |
| Indoor arena | 8 |

Sunny 16 is the full-sun row: f/16 at 1/ISO seconds. Full sun with full shadows is treated as open shade, EV 12 (a 3-stop drop). Partial shadows take 1 stop off a sunlit scene. Overcast and indoor arenas already have weak sun shadows, so those drops are 0.5 and 1 stop. Indoor arena EV 8 is the low end of Wikipedia's indoor sports row. A club arena can be darker, and a broadcast arena can be brighter: EN 12193 indoor Class II is 300 lux, and the FEI broadcast manual asks for 1,600 lux. The card is labeled **Estimate, check your meter.**

## Horse and rider

All of the lengths live in `src/model/dimensions.ts`.

| Point | From the muzzle | Height |
| --- | --- | --- |
| Nose | 0 | 1.45 m |
| Horse's eye | 0.38 m along the face from the muzzle | 1.70 m |
| Withers (used to place the rider) | 1.10 m | 1.65 m |
| Rider's eye | 1.30 m | 2.40 m |
| Hindquarters (point of buttock) | 2.45 m | 1.50 m |

- **1.65 m at the withers** is about 16.1 hands. One hand is 4 inches, 0.1016 m ([Hand (unit)](https://en.wikipedia.org/wiki/Hand_(unit))). That sits in the 16–17 hh dressage range this tool is for.
- **2.45 m from muzzle to point of buttock** is the brief's 2.4–2.5 m nose-to-tail length. Conformation teaching takes point of shoulder to point of buttock as about equal to withers height (see the British Horse Society conformation notes, and the same proportion in riding manuals). The extra length here is the head plus the neck's forward reach.
- **Head length 0.64 m** is a bit under two-fifths of withers height, the proportion usually quoted for a riding horse. The eye-to-muzzle distance along the face is 0.38 m, in the rear half of that face (Peter Goody, *Horse Anatomy*, Dover: the orbit sits well behind a long muzzle). Head carriage turns that face length into a horizontal gap, `0.38 × sin(angle from vertical)`. On the bit, about 10° from vertical, the nose sits about 0.066 m (0.22 ft) ahead of the eye. The camera-axis distance still multiplies that horizontal gap by `cos(angle)`.
- **Rider.** The eye/torso mark is 0.20 m behind the withers, in the saddle rather than over the withers. The aligned ear–shoulder–hip–heel seat is the one described in the German National Equestrian Federation's *The Principles of Riding*. Seated eye height above a seat for an average adult is on the order of 0.74–0.80 m (Stephen Pheasant and Christine Haslegrave, *Bodyspace*). The model uses 0.75 m above the withers, treating saddle thickness and the dip of the back as a wash. The 0.20 m setback is a model distance, not a published mean.

Sensor sizes and lens formulas live in `src/model/catalog.ts`. They follow the maker spec sheets: Nikon Imaging (FX 35.9 × 23.9 mm, DX 23.5 × 15.7 mm, and the D750's 35.9 × 24.0 mm), Canon (full-frame 36 × 24 mm, with the 6D Mark II, R6 Mark II, and R8 at 35.9 × 23.9 or 35.9 × 24.0 mm, and APS-C at 22.3 × 14.8 or 22.3 × 14.9 mm), Sony (α7 IV and α7C II 35.9 × 23.9 mm, α7R V 35.7 × 23.8 mm, α1 35.9 × 24.0 mm, α9 III 35.6 × 23.8 mm, α6700 23.3 × 15.5 mm), Fujifilm (X-series 23.5 × 15.6 mm, GFX 43.8 × 32.9 mm), Panasonic (S-series 35.6 × 23.8 mm, Micro Four Thirds 17.3 × 13.0 mm), OM System (17.4 × 13.0 mm), Ricoh Imaging Pentax (K-1 Mark II 35.9 × 24.0 mm, K-3 Mark III 23.5 × 15.6 mm), Leica (M11, SL3, and Q3 at 36 × 24 mm), and Hasselblad (X2D 100C 43.8 × 32.9 mm). The same pages list the focal ranges and maximum apertures used for each lens. Wikipedia's camera and lens specification tables match these figures.

## Sources for the optics

- Sidney F. Ray, *Applied Photographic Optics*, 3rd ed. (Focal Press, 2002). Geometric depth of field and hyperfocal distance.
- Allen R. Greenleaf, *Photographic Optics* (Macmillan, 1950), pp. 25–27, as cited on the [DOFMaster equations page](https://www.dofmaster.com/equations.html).
- Wikipedia, [Hyperfocal distance](https://en.wikipedia.org/wiki/Hyperfocal_distance). Definition 1 is `H = f² / (N c) + f`, one focal length longer than definition 2.
- Wikipedia, [Depth of field](https://en.wikipedia.org/wiki/Depth_of_field). Near and far limits from the hyperfocal distance.
- DOFMaster's common full-frame circle of confusion is 0.030 mm. One row in the verification table uses that value so it can be typed into a DOFMaster-style calculator. Rows for a real camera use diagonal / 1500 instead, so they will not match a calculator that is still set to 0.030 mm.

## Sources for shutter and exposure

- Hilary M. Clayton, [Comparison of the stride kinematics of the collected, medium, and extended walks in horses](https://avmajournals.avma.org/view/journals/ajvr/56/7/ajvr.1995.56.07.849.xml), *American Journal of Veterinary Research* 56(7), 1995. Collected walk 1.37 m/s, medium walk 1.73 m/s, extended walk 1.82 m/s.
- Hilary M. Clayton, [Comparison of the stride kinematics of the collected, working, medium and extended trot in horses](https://doi.org/10.1111/j.2042-3306.1994.tb04375.x), *Equine Veterinary Journal* 26, 1994. Collected 3.20 m/s, working 3.61 m/s, medium 4.47 m/s, extended 4.93 m/s.
- Hilary M. Clayton, [Comparison of the collected, working, medium and extended canters](https://doi.org/10.1111/j.2042-3306.1994.tb04866.x), *Equine Veterinary Journal* 26, 1994. Extended canter about 5.97 m/s, as tabulated from that study in later gait reviews.
- Hilary M. Clayton and Sarah Jane Hobbs, [A Review of Biomechanical Gait Classification with Reference to Collected Trot, Passage and Piaffe in Dressage Horses](https://doi.org/10.3390/ani9100763), *Animals* 9(10):763, 2019. Dressage walk 1.4–1.8 m/s, trot 3.2–4.9 m/s, canter 3.3–6.0 m/s.
- Hilary Clayton, quoted in [The Horse, Bluegrass Laminitis Symposium](https://thehorse.com/151331/lower-limb-research-at-the-bluegrass-laminitis-symposium/), 2003: the maximum velocity of the hoof is about double the horse's speed.
- Wikipedia, [Exposure value](https://en.wikipedia.org/wiki/Exposure_value). EV_100 = log2(N² / t). Table 2 lighting values, from ANSI PH2.7: full sun 15, hazy sun 14, heavy overcast 12, open shade 12, indoor sports 8–9.
- Wikipedia, [Sunny 16 rule](https://en.wikipedia.org/wiki/Sunny_16_rule). Full sun: f/16 at 1/ISO seconds.
- EN 12193 sports lighting, indoor equestrian Class I / II / III at 500 / 300 / 200 lux. The [FEI Broadcast Production Manual](https://inside.fei.org/system/files/FEI%20Broadcast%20Manual%20June%202026_final.pdf) asks for at least 1,600 lux on indoor competition arenas.

## Credits

The side-view horse and rider is traced from [Marlies van Baalen with "Kigali"](https://commons.wikimedia.org/wiki/File:Marlies_van_Baalen_with_%22Kigali%22.jpg) on Wikimedia Commons, released into the public domain by the photographer Fotoimage ([public-domain dedication](https://commons.wikimedia.org/wiki/File:Marlies_van_Baalen_with_%22Kigali%22.jpg)). The photo was thresholded, the rider’s face profile was completed from the same frame, and the outline was traced with potrace. Focus dots sit on the muzzle, the horse’s eye, the rider’s eye, and the croup.

No usable public-domain or CC0 photograph of a standing horse from directly above turned up for the plan. [Mare and colt from directly above](https://commons.wikimedia.org/wiki/File:Mare_and_colt_from_directly_above.jpg) is [CC0](https://creativecommons.org/publicdomain/zero/1.0/), but the mare is lying on her side. [Wild Horses in Swasey Mountain HMA (50116832301)](https://commons.wikimedia.org/wiki/File:Wild_Horses_in_Swasey_Mountain_HMA_(50116832301).jpg) is a public-domain BLM aerial, and the horses are small, oblique, and merged with their shadows. The top-down drawing is a plan scaled to the app’s horse: head 0.64 m, shoulders 0.60 m wide, croup at 2.45 m, with the rider’s head over the saddle. Focus dots sit on the muzzle, the near eye, the rider’s head, and the croup.

## Not in this version

The lighting card is a starting estimate, not a meter reading. Club arenas vary, and a horse half in sun and half in shade still needs a meter on the part you care about.
