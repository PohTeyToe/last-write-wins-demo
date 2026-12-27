# Two edits, one walrus

[The turbopuffer quickstart](https://turbopuffer.com/docs/quickstart#conditional-writes) accepts an edit when its timestamp is newer or the stored timestamp is absent. The page starts with a row that already has a timestamp. Can an edit from a second later lose?

Choose **NY laptop**, then **Declare datetime**. The switch replays both writes from the start. It leaves the timestamps alone and changes the type declared on the first write. An [existing attribute’s type](https://turbopuffer.com/docs/schema#change-the-schema) is fixed. To use a different type, write to a new attribute or export and rewrite the data in another namespace.

## What runs

The browser compares the strings, then compares their UTC times. The lens magnifies the first two characters that differ. The stamp follows the selected comparison. All edits stay in this tab. The page needs no account and makes no database calls.

The April value for A comes from the guide. The other timestamps are examples. The [schema documentation](https://turbopuffer.com/docs/schema#attributes) says that strings can be inferred and datetimes require a declaration. The [less-than filter](https://turbopuffer.com/docs/filtering#param-Lt) orders strings lexicographically and datetimes by their millisecond values. Treating an undeclared ISO timestamp as a string is a deduction from those rules. Neither path was tried on a live namespace.

- **NY laptop** starts on April 16, 2024 at 09:27:32Z. In New York the next 14,400 whole-second timestamps sort earlier, through 09:27:32−04:00 inclusive. At 09:27:33−04:00 B wins. Even 09:27:32.500−04:00 still sorts earlier, so the count is about whole seconds.
- **Go** uses the [RFC3339Nano format](https://pkg.go.dev/time#RFC3339Nano), which removes trailing zeros. The later ending `.51Z` sorts before `.5Z` because the digit 1 comes before Z.
- **NY November** starts at the same UTC clock time on November 16, 2024. With New York five hours behind UTC, the next 18,000 whole-second timestamps sort earlier.

Enter a date, uppercase T, time through seconds, an optional fraction of one to nine digits and either uppercase Z or a signed HH:mm offset. Surrounding spaces are removed. Two different instants can share one millisecond. The page still gives the text result and leaves the datetime result open because the docs do not specify rounding. Exactly equal instants fail the strict time comparison.

## What the buttons copy

**Copy JSON** gives the guide’s request with one schema line added. **Copy diff** marks that line with a plus. **Copy repro** uses the timestamps on screen in two pairs of HTTP requests. Each pair writes A, then B, to the same ID in its own fresh namespace. Only the first write in the datetime pair sets the schema. The examples omit vectors and include a short edit label so you can tell the versions apart.

The comments give expected [rows_affected](https://turbopuffer.com/docs/write#responsefield-rows_affected) counts. For the April preset they are 1 then 0 with inferred text, and 1 then 1 with declared datetime. The scratch file leaves the regional host, authentication and two unused namespace names to the reader. The page only copies the requests. If the clipboard is unavailable it selects the text for manual copying.

## Run locally

From this folder run `python3 -m http.server 5318 --bind 127.0.0.1` and open [the local page](http://127.0.0.1:5318/). The checked-in HTML includes the first example even when JavaScript is off. Edit the words in `copy.mjs` and the illustration in `walrus.svg`, then run `node build.mjs` to regenerate the page. The canonical URL and preview metadata use the intended public address.

## Checks

Use Node and Python 3.11+ with timezone data. Run `node build.mjs --check` for the static page and `python3 compare_test.py` to compare the JavaScript results with Python datetime and America/New_York. The optional `--review` flag limits the run to the examples, both time windows, validation, precision, formatting and copied requests.

With the local server running and Playwright for Node available, `node ui_test.cjs` runs Chromium, Firefox and WebKit in sequence. The tests cover the switch, date inputs, keyboard use, motion, copy actions, small screens and the static fallback. Use `node ui_test.cjs shots --review` for the focused Chromium checks. The folder argument saves screenshots and, in review mode, refreshes the 1200 × 630 link image in `preview.png`.
