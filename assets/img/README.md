# Images

`profile.jpg` — the hero portrait, referenced by `avatar` in
`assets/data/profile.json`.

It is displayed at 240px (176px on mobile) and cropped to a circle by
`border-radius: 50%`, so the subject should sit inside the inscribed circle;
the corners are never visible. Keep it square and around **480×480** — that is
2× the display size, which covers high-DPI screens without shipping a photo
far larger than anything the page can show.

To replace it, drop in a new square image, re-optimise, and raise the `?v=` number
on `avatar` in `profile.json`. Without that, browsers keep showing the old photo
from their cache:

```sh
npx sharp-cli -i original.png -o profile.jpg \
  resize 480 480 --fit cover -- flatten --background '#ffffff' -- \
  jpeg --quality 86 --mozjpeg
```

The current file is a 620px square cut from a 1800×2400 photo, framed to keep both
the face and the stone statue inside the circle, then reduced to 480×480. Strip
metadata when replacing it: phone photos can carry a location.

If this file is missing the hero falls back to a circle showing the `initials`
from `assets/data/profile.json`, so a broken image never appears.

`og-card.png` — 1200×630 Open Graph / Twitter share card referenced by
`og:image` and `twitter:image` across the site pages.
