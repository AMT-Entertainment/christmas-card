# Christmas Post

[Open the card](https://amt-entertainment.github.io/christmas-card/) · [Make a personalized link](https://amt-entertainment.github.io/christmas-card/send.html)

Swipe up, tap, click, scroll, or press Enter to turn over the envelope and open its wax-sealed flap. Choose 3D or a still photo before the animation starts. The buttons below the photo switch motion on or off, return to the envelope, enlarge the card, and save a personalized JPEG. The page respects the device’s reduced-motion preference.

## Send a card

1. Open the [link maker](https://amt-entertainment.github.io/christmas-card/send.html) and enter a first and last name. Both are optional.
2. Select **Deutsch**, **Polski**, or **English**. The language changes the greeting on the envelope, the text on the photo, and the recipient’s controls.
3. Choose **Preview card** to see what your friend will receive. Use **Copy link** to share it.

The envelope shows the first and last names on separate address lines. The photo uses the first name exactly as entered on a new line. With no first name, only the greeting appears.

| Language | Example | Greeting on the photo |
| --- | --- | --- |
| German | [`?lang=de&firstName=Anna&lastName=Schmidt`](https://amt-entertainment.github.io/christmas-card/?lang=de&firstName=Anna&lastName=Schmidt) | Frohe Weihnachten,<br>Anna! |
| Polish | [`?lang=pl&firstName=Ola&lastName=Kowalska`](https://amt-entertainment.github.io/christmas-card/?lang=pl&firstName=Ola&lastName=Kowalska) | Wesołych Świąt,<br>Ola! |
| English | [`?lang=en&firstName=Alex`](https://amt-entertainment.github.io/christmas-card/?lang=en&firstName=Alex) | Merry Christmas,<br>Alex! |

The link maker starts in German. Existing links without a language still open in English. Use the link maker to encode accents, spaces, and other special characters automatically.

Anyone with the URL can see the names. The site has no tracking, database, or external fonts. The browser prepares the personalized download on the recipient’s device.

## Photo and fonts

The display uses a separate text overlay. The full-resolution download includes **© Antoni Barański**. The download combines the full-size image and greeting into a single 4032 × 2577 JPEG. The greeting and credit use white Playfair Display. The greeting and credit stay fixed while the scene moves. Downloads are flat.

## Spatial view

- Move the mouse or drag on a touchscreen. The arrow keys move the view and Home centers it.
- On a phone, use HTTPS for orientation sensors. Choosing 3D requests motion access on browsers that require permission. If the browser requires a separate tap, use **Enable tilt**. Dragging still works if you decline. Rotating the device resets the center.
- The **3D** control toggles motion. Reduced motion puts initial focus on the still option.

The inverse depth map in `assets/depth.png` is specific to this photo. It was estimated locally with [Depth Anything V2 Small](https://huggingface.co/onnx-community/depth-anything-v2-small) at three resolutions and refined around the toys. The browser only needs the finished map and the photo. Replacing the photo requires a matching map.

`scripts/spatial.js` projects depth samples into a new view with WebGL 2, blends their depth using Gaussian footprints, and uses the photograph to resolve the colors. The camera has a small travel range because one photograph cannot show everything behind an object. A lower-resolution Canvas fallback also uses the map when WebGL is unavailable.

[Great Vibes](assets/font-license.txt) and [Playfair Display](assets/playfair-license.txt) are bundled under the SIL Open Font License.

## Local preview and GitHub Pages

Run `python3 -m http.server 8000 --bind 127.0.0.1` from this folder, then open [the card](http://127.0.0.1:8000/) or [the link maker](http://127.0.0.1:8000/send.html).

GitHub Pages publishes the root of `main` directly. No build step or secrets are required. See [GitHub’s publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
