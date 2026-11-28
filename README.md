# Focus Lab

Focus Lab is an offline calculator for a dressage photographer. Set the camera, the lens, how far you are standing, and the angle of the horse. It tells you whether the nose, the horse's eye, the rider, and the hindquarters fall inside the sharp zone — and what to change when they do not.

Plain TypeScript on Vite keeps that optics math in a module tests can run directly, with no UI framework; a manifest and a generated service worker make the same build installable and usable with no network.

No accounts, no analytics, no ads, and no paid services. Shutter speed and ISO are stored on the phone for a later check. They do not affect the focus result yet.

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

The preview server uses port 4189, still under `/focus-lab/`. The production build precaches its files in a service worker, so a home-screen install opens with no connection. Add it from the browser's install / Add to Home Screen action. `vite.config.ts` sets `base` to `/focus-lab/` for a later subpath host such as GitHub Pages. The manifest `start_url`, `scope`, and icon paths use that same prefix; change them together if the subpath changes.

## What you can set

- **Body.** Nikon D850 (default), Z9, Z8, Z6 III, D780, D500 (DX, 1.5×), Canon R5, Sony A7 IV, or a custom sensor. Circle of confusion is the sensor diagonal divided by 1,500. A 35.9 × 23.9 mm full-frame sensor is about 0.029 mm. The D500's 23.5 × 15.7 mm sensor is about 0.019 mm. Printed charts often round those to 0.030 mm and 0.020 mm. Custom bodies can edit the width, height, and circle of confusion.
- **Lens.** 70–200 mm f/2.8, or a custom focal-length range and maximum aperture. Focal length stays inside that range. Aperture is full stops and 1/3 stops, and it will not open wider than the lens allows.
- **Shutter and ISO.** Saved for a later milestone.
- **Distance.** Meters, with a feet toggle. This is the distance from the camera to the point you focus on.
- **Focus.** Horse's eye, rider's eye, or an offset along the body from the horse's eye.
- **Angle.** Head-on (0°), off-center (45°), perpendicular (90°), or any angle from 0° to 180°. The horse pivots around the focus point. 180° is from behind.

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

## Horse and rider

All of the lengths live in `src/model/dimensions.ts`.

| Point | From the muzzle | Height |
| --- | --- | --- |
| Nose | 0 | 1.45 m |
| Horse's eye | 0.38 m | 1.70 m |
| Withers (used to place the rider) | 1.10 m | 1.65 m |
| Rider's eye | 1.30 m | 2.40 m |
| Hindquarters (point of buttock) | 2.45 m | 1.50 m |

- **1.65 m at the withers** is about 16.1 hands. One hand is 4 inches, 0.1016 m ([Hand (unit)](https://en.wikipedia.org/wiki/Hand_(unit))). That sits in the 16–17 hh dressage range this tool is for.
- **2.45 m from muzzle to point of buttock** is the brief's 2.4–2.5 m nose-to-tail length. Conformation teaching takes point of shoulder to point of buttock as about equal to withers height (see the British Horse Society conformation notes, and the same proportion in riding manuals). The extra length here is the head plus the neck's forward reach.
- **Head length 0.64 m** is a bit under two-fifths of withers height, the proportion usually quoted for a riding horse. The eye is placed 0.38 m back from the muzzle, in the rear half of that face (Peter Goody, *Horse Anatomy*, Dover, for the orbit sitting well behind a long muzzle).
- **Rider.** The eye/torso mark is 0.20 m behind the withers, in the saddle rather than over the withers. The aligned ear–shoulder–hip–heel seat is the one described in the German National Equestrian Federation's *The Principles of Riding*. Seated eye height above a seat for an average adult is on the order of 0.74–0.80 m (Stephen Pheasant and Christine Haslegrave, *Bodyspace*). The model uses 0.75 m above the withers, treating saddle thickness and the dip of the back as a wash. The 0.20 m setback is a model distance, not a published mean.

Sensor sizes follow the manufacturer figures reported for each body: Nikon D850, Z9, Z8, Z6 III, and D780 are 35.9 × 23.9 mm; the D500 is 23.5 × 15.7 mm DX; the Canon R5 is 36 × 24 mm; the Sony A7 IV is 35.9 × 23.9 mm.

## Sources for the optics

- Sidney F. Ray, *Applied Photographic Optics*, 3rd ed. (Focal Press, 2002). Geometric depth of field and hyperfocal distance.
- Allen R. Greenleaf, *Photographic Optics* (Macmillan, 1950), pp. 25–27, as cited on the [DOFMaster equations page](https://www.dofmaster.com/equations.html).
- Wikipedia, [Hyperfocal distance](https://en.wikipedia.org/wiki/Hyperfocal_distance). Definition 1 is `H = f² / (N c) + f`, one focal length longer than definition 2.
- Wikipedia, [Depth of field](https://en.wikipedia.org/wiki/Depth_of_field). Near and far limits from the hyperfocal distance.
- DOFMaster's common full-frame circle of confusion is 0.030 mm. One row in the verification table uses that value so it can be typed into a DOFMaster-style calculator. Rows for a real camera use diagonal / 1500 instead, so they will not match a calculator that is still set to 0.030 mm.

## Not in this version

Milestone 2 is a draggable top-down view: drag the camera around the horse, and drag the focus point along the body, using the geometry module already here. Also still open: editing the horse and rider dimensions, and using the stored shutter speed and ISO for a motion-blur note.
