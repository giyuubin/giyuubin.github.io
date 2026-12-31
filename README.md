# giyuubin.github.io

Source for my personal site: **[giyuubin.github.io](https://giyuubin.github.io)**

Academic-style personal page: a home page with highlights plus one page per
collection, light/dark theme.

## Stack

Plain HTML/CSS/JS. No build step, no framework, no runtime dependencies —
Google Fonts is the only external request. Hosted on GitHub Pages, so pushing
to `main` deploys.

## Structure

```
index.html              home — hero with About, interests, publication and news highlights
news/ publications/ projects/    full listings
404.html  sitemap.xml  robots.txt
assets/
  css/style.css         all styles, incl. light/dark/auto theme
  js/theme.js           theme toggle (auto -> light -> dark)
  js/nav.js             mobile menu + scroll-spy (idle: no same-page nav links)
  js/render.js          JSON -> DOM
  data/*.json           all content  (see assets/data/README.md)
  img/profile.jpg       profile photo (optional)
```

## Editing content

**Never edit the HTML to change content.** Everything lives in
`assets/data/*.json`; the HTML files are empty shells. See
[assets/data/README.md](assets/data/README.md) for the field reference.

A collection whose JSON is empty disappears automatically — its home page section
*and* its nav link on every page. Adding one entry brings both back with no
HTML change.

Field names mirror [HugoBlox](https://hugoblox.com) (formerly Wowchemy / Hugo
Academic) front matter, so migrating to Hugo later is a conversion script
rather than a rewrite.

## Local preview

`fetch()` is blocked on `file://`, so opening `index.html` directly shows an
empty page. Serve it instead:

```sh
python -m http.server 8000
# then open http://localhost:8000
```
