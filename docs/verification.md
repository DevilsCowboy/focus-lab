# Depth-of-field check

Focus Lab's near, far, and hyperfocal distances are checked against the published formulas, not against a second call into the same function. The expected numbers below were calculated independently (Python, `math.hypot` for the circle of confusion, then the expressions in the README) and frozen in `src/math/dof.test.ts`. The test fails if the TypeScript module drifts by more than half a millimeter.

```
c = diagonal / 1500
H = f² / (N c) + f
near = s (H − f) / (H + s − 2f)
far  = s (H − f) / (H − s)     (infinity when s ≥ H)
```

`f` and `c` are millimeters. `s` is the subject distance. `H` in the table is meters.

The same limits written with `H′ = f² / (N c)` (no added focal length) are:

```
near = H′ s / (H′ + s − f)
far  = H′ s / (H′ − (s − f))
```

A separate test checks that both published forms agree to well under 0.001 mm on the D850, 200 mm, f/2.8, 15 m case.

## Comparison

| Case | CoC (mm) | Hyperfocal (m) | Near (m) | Far (m) |
| --- | ---: | ---: | ---: | ---: |
| Nikon D850, 200 mm, f/2.8, 15 m | 0.028752 | 497.060 | 14.566 | 15.461 |
| Nikon D850, 70 mm, f/5.6, 10 m | 0.028752 | 30.503 | 7.540 | 14.843 |
| Nikon D850, 135 mm, f/4, 20 m | 0.028752 | 158.602 | 17.772 | 22.866 |
| Nikon D500 DX, 200 mm, f/2.8, 15 m | 0.018841 | 758.412 | 14.713 | 15.299 |
| Canon R5, 85 mm, f/1.8, 8 m | 0.028844 | 139.242 | 7.569 | 8.482 |
| Nikon D850, 35 mm, f/16, 20 m | 0.028752 | 2.698 | 2.354 | infinity |
| CoC 0.030 mm (DOFMaster full-frame default), 200 mm, f/2.8, 15 m | 0.030000 | 476.390 | 14.548 | 15.481 |
| CoC 0.030 mm, 50 mm, f/8, 5 m | 0.030000 | 10.467 | 3.389 | 9.527 |

The app column is the reference column: `npm test` asserts these figures. The D500 row is the DX case. Its circle of confusion is diagonal / 1500 ≈ 0.019 mm, a little under the 0.020 mm many charts print for DX. The 0.030 mm rows are the ones to type into a DOFMaster-style calculator that is set to a 0.030 mm circle of confusion. A D850 row will not match that calculator until the circle of confusion is set to 0.030 mm, because this app uses the sensor diagonal divided by 1,500 (0.028752 mm for 35.9 × 23.9 mm).

Worked example, first DOFMaster-style row, so the arithmetic can be repeated by hand:

```
f = 200 mm, N = 2.8, c = 0.030 mm, s = 15000 mm
H = 200² / (2.8 × 0.030) + 200 = 476390.476 mm = 476.390 m
near = 15000 × (H − 200) / (H + 15000 − 400) = 14.548 m
far  = 15000 × (H − 200) / (H − 15000) = 15.481 m
```

Sensor sizes used for the circles of confusion: Nikon D850 (and Z9, Z8, Z6 III, D780, Sony A7 IV) 35.9 × 23.9 mm; Nikon D500 23.5 × 15.7 mm; Canon R5 36 × 24 mm.
