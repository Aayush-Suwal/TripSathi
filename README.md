# TripSathi: Upper Mustang

Static HTML, CSS and vanilla JavaScript. No build step.

## Replace the old site
Unzip and use this `tripsathi` folder in place of the old one (keep a copy of the old one).
`index.html`, `css/`, `js/` and `assets/` must stay together.

## Test on your computer
In the folder run `py -m http.server 8000` (Windows), then open http://localhost:8000.
Double-clicking `index.html` also works, but a local server scrubs more reliably.

## Test on a phone
Use the same Wi-Fi. Run `ipconfig`, find the IPv4 address, open `http://THAT-ADDRESS:8000` on the phone.

## Deploy
Drag the folder onto https://app.netlify.com/drop.

## Tuning
`CONFIG` at the top of `js/hero.js`: zoom, focal point, crossfade, video range, title timing, smoothing.
Scroll length of each scene: `data-len` in `index.html`. Phone framing of each video: `data-pan`.

## Destination photos
Each place uses `assets/dest/NAME-800.webp` and `NAME-1600.webp`. Replace both, then adjust `pos` (crop focus) and `tall` (portrait photo) in `js/destinations.js`.

## Video encoding
Already done. To replace a clip (keyframe every 6 frames keeps scrubbing smooth):
`ffmpeg -i in.mp4 -an -vf scale=-2:1080 -c:v libx264 -crf 25 -g 6 -pix_fmt yuv420p -movflags +faststart assets/zoom-1080.mp4`
Repeat with `scale=-2:720` for `zoom-720.mp4`. Posters: `assets/*-poster.jpg`.

## Limitations
- The photo is 2576 px wide, so the closest zoom is soft on large screens. Lower `zoomStart` or use a larger original.
- Phones crop wide video heavily.
- Older or low-power phones may scrub less smoothly. The whole clip downloads before it can be scrubbed; a still shows until then.
- Destination text is still sample content. Check that each photo shows the named place.
