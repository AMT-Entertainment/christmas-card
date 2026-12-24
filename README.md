# Christmas Post

A Christmas card that opens with an upward swipe, tap, click, scroll, or Enter. The envelope turns over, opens its wax-sealed flap, and slides the photo out. The controls below the photo return to the envelope, enlarge the card, and save the full-resolution JPEG. The page follows the device’s reduced-motion preference.

## Make a link

Open [the link maker](send.html) on the hosted site. Enter a first and last name, preview the envelope, and choose **Copy link**. The first and last names go on separate address lines. Leaving either field empty leaves that line blank.

You can also append `?firstName=Anna&lastName=Kowalska` to the site URL. Use `+` for spaces, as in `?firstName=Mary+Jane&lastName=de+Vries`. The link maker handles accents, ampersands and other special characters automatically.

The names are visible in the URL, including to anyone who receives the link. The page uses local assets and has no analytics, mailing list, or database.

## GitHub Pages

In the repository’s **Settings → Pages**, choose **Deploy from a branch**, select **main** and **/(root)**, and save. See [GitHub’s publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). Once published, use the URL shown in Pages. Append `send.html` to its trailing slash to open the link maker.

For local preview, run `python3 -m http.server 8000 --bind 127.0.0.1` from this folder and open [the card](http://127.0.0.1:8000/) or [the link maker](http://127.0.0.1:8000/send.html).

## Files

- `index.html`, `style.css`, and `scripts/card.js` control the folds, reveal, gestures and viewer.
- `scripts/paper.js` draws the paper and airmail printing. The postage, seal, lining and holly are SVGs.
- `send.html` and `scripts/send.js` create links. Both pages use `scripts/address.js` for the address.
- `assets/card.webp` is the lightweight display copy. `assets/card.jpg` is the full-size download with the camera metadata removed.
- [Great Vibes](assets/font-license.txt) is bundled under the SIL Open Font License.
