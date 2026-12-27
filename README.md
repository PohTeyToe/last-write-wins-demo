# Two edits, one walrus

[The turbopuffer quickstart](https://turbopuffer.com/docs/quickstart#conditional-writes) accepts a replacement when its timestamp is newer or the previous timestamp is absent. This page starts just after that example has stored a timestamp. Can a later edit lose?

Try **New York**, then **Declare datetime**. The same two strings stay on screen. The switch replays the example from the first write that contains `updated_at`. It cannot change a type already assigned in place.

## What runs

The browser compares the original strings and separately compares their UTC millisecond values. The magnifier shows the first pair of characters that differ. The stamp follows the selected comparison. Both answers remain visible next to the inputs. Everything runs locally. No key, database connection, browser storage or analytics.

A comes from the guide. The three B values are examples. The page models [the documented types](https://turbopuffer.com/docs/schema#param-type) and [the less-than filter](https://turbopuffer.com/docs/filtering#param-Lt). The docs say the database infers strings and requires an explicit datetime type. The result for an undeclared ISO timestamp is a deduction from those rules. Neither path was tested against a live namespace.

- On April 16, 2024, New York used UTC−04:00. For A at 09:27:32Z, the next 14,400 whole-second New York timestamps sort earlier, through 09:27:32−04:00 inclusive. At 09:27:33−04:00 B wins. With fractional seconds even 09:27:32.500−04:00 still sorts earlier. The four-hour count applies to whole seconds.
- A dot sorts before Z. Java’s [Instant.toString()](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/time/Instant.html#toString()) uses [ISO_INSTANT](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/time/format/DateTimeFormatter.html#ISO_INSTANT). It can print a whole second with no fraction and a half second with three digits.
- 10:00:00+01:00 sorts later than A but means 09:00:00Z, 1,652 seconds earlier.

Enter a calendar date, T, time through seconds, an optional decimal fraction, and Z or a signed HH:mm offset. Nonexistent dates, missing zones and finer-than-millisecond values give an explanation. The page makes no guess about sub-millisecond rounding. This input format is narrower than the database’s.

The copy buttons use the original guide request with one added schema line. They never send a write. The diff marks that line with a plus. Copy JSON gives a complete body. If the browser blocks the clipboard, the selected text is available for manual copying. See [changing types](https://turbopuffer.com/docs/schema#change-the-schema) for an existing namespace and [rows_affected](https://turbopuffer.com/docs/write#responsefield-rows_affected) to verify a write.

## Run locally

From this folder, run `python3 -m http.server 5318 --bind 127.0.0.1` and open [the local page](http://127.0.0.1:5318/). The checked-in HTML includes the first example even when JavaScript is off. Edit the wording in `copy.mjs` and the illustration in `walrus.svg`, then run `node build.mjs` to regenerate the page.

## Checks

Run `node build.mjs --check` and `python3 compare_test.py` with Node and Python 3.11+ with timezone data. The Python check compares the browser module with datetime, including a full day at one-second intervals in America/New_York.

With a local server running and Playwright for Node plus Chromium, Firefox and WebKit available, run `node ui_test.cjs`. An optional folder argument records screenshots. The tests run browsers one at a time and check both verdicts, validation, keyboard use, reduced motion, copying, small screens and the static fallback.
