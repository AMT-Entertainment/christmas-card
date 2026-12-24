# Christmas Post

[Open the card](https://amt-entertainment.github.io/christmas-card/) · [Make a personalized link](https://amt-entertainment.github.io/christmas-card/send.html)

Swipe up, tap, click, scroll, or press Enter to turn over the envelope and open its wax-sealed flap. The three buttons below the photo return to the envelope, enlarge the card, and save a personalized JPEG. The page respects the device’s reduced-motion preference.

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

The display image and full-resolution source both carry **© Antoni Barański**. The download combines the full-size image and greeting into a single 4032 × 2577 JPEG. The greeting and credit use white Playfair Display. The image is flat and uses no motion sensors.

[Great Vibes](assets/font-license.txt) and [Playfair Display](assets/playfair-license.txt) are bundled under the SIL Open Font License.

## Local preview and GitHub Pages

Run `python3 -m http.server 8000 --bind 127.0.0.1` from this folder, then open [the card](http://127.0.0.1:8000/) or [the link maker](http://127.0.0.1:8000/send.html).

GitHub Pages publishes the root of `main` directly. No build step or secrets are required. See [GitHub’s publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
