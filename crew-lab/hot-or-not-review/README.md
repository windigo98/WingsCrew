# Hot or Not review export

Picks stay on the phone (`localStorage`). **Copy my review** and the **Email** buttons are the only way out. Nothing is sent on its own.

Email is one button per set (Shirts, Books, Other), plus **Email all**. Each draft uses the same compact lines as Copy:

```
dinosaurs p06 a: Hot
01-armor-off: Not | note text
```

Book ids are the set folder, the page (`p06`), and the slot from the file name (`p06_a.webp` → `a`, `p24_pose_a.webp` → `pose_a`). Shirt ids are the vote keys. A blank note is left off. Pending cards are not included.

## Draft shape

A short set is one email. The subject is `Hot or Not – Books – 90 picks`. The body starts with `BEGIN` and ends with `END`:

```
BEGIN Books 2
dinosaurs p06 a: Hot
unicorns p01 pose_a: Not | note text
set total 2
checksum fnv1a32 1a2b3c4d
set-checksum fnv1a32 1a2b3c4d
ids 2
END Books 2 picks included
```

A long set is split into parts you tap one at a time (`Send part 1 of 3`). The subject gains `part 1 of 3`. `BEGIN` / `END` use that part's count, and `set total` is the whole set. Parts are packed to 1,600 characters of encoded `mailto:` URL, under the 1,800 limit that stays safe for iOS Mail. If a link would still be longer than 1,800, it is not opened. Use **Copy my review** and paste.

## Checksum

`checksum` is FNV-1a 32-bit of that part's item lines joined by `\n` (no trailer, no trailing newline). `set-checksum` is the same hash of every item line in the set, in order. `ids` is how many item lines are in the part. It must match the `BEGIN` and `END` counts.

```
hash = 2166136261
for each UTF-16 code unit c (String.charCodeAt, 0–65535):
  hash = hash XOR c
  hash = (hash * 16777619) mod 2^32
print 8 lowercase hex digits
```

ASCII matches byte-wise FNV-1a (`"a"` → `e40c292c`, empty → `811c9dc5`). The same steps are in `assets/hot-or-not-export.js` (`checksumHex`).

To verify a set, concatenate the item lines from part 1 through part n. The count must equal `set total`, and the hash must equal `set-checksum`.

## After the emails arrive

Paste one or more emails into **Shorten a received review** on the same page. Hot picks are counted and left off the list. Not and Needs work stay, notes included:

```
Books: 4 picks. 2 Hot left off this list.
Not (1)
dinosaurs p17 b: Not | too busy
Needs work (1)
trucks p05 a: Needs work | wheels
```

The paste is checked first. A bad checksum is dropped, and a missing part is named (`Books is missing part 2 of 3.`). The short list then says how many picks actually arrived (`39 of 90 picks pasted`), so a shorter list is never mistaken for the whole review. The same steps are `shortenReceived` in `assets/hot-or-not-export.js`.

## Test

```
node crew-lab/hot-or-not-review/test-export.js
```

The script builds 500 shirt picks, 90 book picks from the files in `crew-lab/coloring-review/sets/`, and a few other picks. It checks the URL limit, the BEGIN/END counts, the checksum, and that the parts union to the full list with nothing missing or repeated. It also pastes those emails back through `shortenReceived` and checks that Hot lines are left off, and that a missing part is named instead of being treated as the whole review.

## WingsCrew Color Adventures redraw set

The Other tab has a set called "WingsCrew Color Adventures redraw (old vs new)": 48 pictures from 7 older packs, redrawn in Grok Imagine (WingsCrew-Color-Adventures PR #8). Each card shows the old picture next to the new one. The buttons show **New only** or **Old only**. Item ids are `cba-01-sunny-dragon` to `cba-48-skull-mandala`, and the copied review lines look like `color-adventures-redo cba-01-sunny-dragon: Hot`. Images are in `sets/color-adventures-redo/` (`NN-name.webp`, `-new.webp`, `-old.webp`). The set is defined in `assets/review-queue.js`.
