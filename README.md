# Election 2026 Dominica

A live results website for Dominica's House of Assembly general election on Wednesday 16 December 2026.
It is plain HTML, CSS and JavaScript. There is no build step and nothing to install.

## What's in the folder

```
index.html                 The page itself (layout and text)
config.js                  YOUR SETTINGS: the Google Sheet link and refresh time
results-sheet-template.csv Import this into Google Sheets for election night
css/styles.css             All the styling (dark by default, plus light mode)
js/main.js                 Starts the page, buttons, search, demo mode
js/state.js                Loads the files in data/ and holds the current results
js/sheet.js                Reads results from your Google Sheet every few seconds
js/render.js               Draws the headline, seat bar, key races, latest calls, seat details, table
js/map.js                  Draws the clickable constituency map
js/util.js                 Small helpers (number formatting, margins, swing, gains)
js/table-labels.js         Labels table cells on phones
js/theme.js                Dark mode by default, with a Light mode button that is remembered
img/                       Favicon, phone icon and the share picture used on WhatsApp, Facebook and X
data/election.json         Election date, seat count, sources
data/parties.json          Party names and colours (DLP, UWP, UPP, TUD, Independent)
data/constituencies.json   The 21 seats: official 2026 candidates, real 2019 votes, 2022 winner
data/demo.json             Made-up numbers for the "Preview with demo numbers" button only
data/map.json              Map shapes: coastline and constituency outlines traced from the Electoral Office results map, one label point per seat
```

## Election night: the only thing you touch is the Google Sheet

1. In Google Sheets, create a blank sheet, then File > Import > Upload `results-sheet-template.csv` and choose "Replace current sheet".
2. File > Share > Publish to web. Choose "Comma-separated values (.csv)" and press Publish. Copy the link.
3. Open `config.js` in any text editor (Notepad or TextEdit) and paste the link between the quotes on the `window.SHEET_URL = "";` line. Save.
4. Upload the folder (see below). The site now checks the sheet every 45 seconds.

Sheet columns:

| Column | What to type |
|---|---|
| status | `waiting`, `counting`, `declared` or `unopposed` |
| counted_percent | Percent of ballot boxes counted, e.g. `60` |
| registered_voters | Number of registered voters (optional, used for turnout) |
| called_time | Time the seat was declared, e.g. `9:38 PM` or `21:38` |
| DLP_votes, UWP_votes, ... | Votes for that party's candidate |
| DLP_candidate, ... | Candidate name. Leave blank if the party isn't standing there |
| DLP_photo, ... | Optional link to the candidate's photo (starting with https://) |

Don't change the `code` or `constituency` columns: they link each row to the map.

## Candidate photos

Each candidate shows a round photo, or their initials in party colour until a photo is added.

- Easiest: put the photo in `img/candidates/`, named with the seat code and party, e.g. `RCE-DLP.jpg` for Melissa Poponne-Skerrit in Roseau Central. `img/candidates/PHOTO-NAMES.txt` lists the exact file name for all 45 candidates.
- Or: paste a link to the photo (it must start with https://) into the `DLP_photo`, `UWP_photo` (and so on) column of the Google Sheet.

Use photos you have permission to use, such as official party campaign pictures.

## Putting it online (GitHub Pages, free)

The site lives at **https://767decides.com/** (custom domain, bought at Porkbun). It is served by GitHub Pages from the repository `767decides/767decides.github.io`; the `CNAME` file holds the domain, and https://767decides.github.io/ forwards to it.

DNS at the registrar: four A records for the bare domain (185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153) and a CNAME for `www` pointing to `767decides.github.io`.

Setting it up from scratch:

1. Signed in to your GitHub account, create a free organisation named **767decides**: your profile picture (top right), then **Your organizations**, then **New organization**, then the **Free** plan. (No account yet? Sign up at https://github.com/signup first.)
2. In the new organisation, press **New repository** (or the **+** at the top right, with **767decides** chosen as the owner). Name it exactly **767decides.github.io**, choose **Public**, and press **Create repository**.
3. On the new repository page, click **uploading an existing file** (or **Add file**, then **Upload files**). Unzip the project, open the `election-2026-dominica` folder, select everything inside it (including the `css`, `data`, `img` and `js` folders) and drag it all onto the page. Press **Commit changes**.
4. Go to **Settings**, then **Pages**. Under "Build and deployment", choose **Deploy from a branch**, branch **main**, folder **/ (root)**, and press **Save** if it isn't set already.
5. Wait a minute or two, then open https://767decides.github.io/ (or the custom domain once its DNS is set).

To update the site later, upload the changed files the same way. Files with the same name are replaced.

The share picture and link previews point to `https://767decides.com/`. If the address changes, update the `canonical`, `og:` and `twitter:` lines at the top of `index.html`.

The empty `.nojekyll` file tells GitHub to publish the files exactly as they are. Leave it in.

## Looking at it on your own computer

Double-clicking `index.html` won't work, because browsers block pages opened as files from loading the `data/` files. Run a tiny local web server in this folder instead, for example:

```
npx serve .
```

or `python3 -m http.server`, then open the address it prints.

## Changing things

- Party colours or names: `data/parties.json`
- Candidates: `data/constituencies.json` (or the candidate columns in the Sheet, which take priority on the live site)
- Wording and sections: `index.html`
- Look: `css/styles.css`

## Sources

- Candidates: Electoral Office of Dominica, "Candidates nominated to contest the House of Assembly General Elections 2026", pages 1 to 4 (https://electoraloffice.gov.dm).
- 2019 votes per constituency and 2022 winners: published results (https://en.wikipedia.org/wiki/2019_Dominican_general_election, https://en.wikipedia.org/wiki/2022_Dominican_general_election).
- Map shapes were traced from the Electoral Office results map (results2026.electoraloffice.gov.dm), so they follow the official outlines closely but not to the metre.

## Projected and likely winners

**Projections are never automatic (Jo's rule).** When a seat meets the projection rule below, the page shows it as Likely, and `tools/result.py` prints `READY TO PROJECT`. A seat only shows Projected after Jo confirms and it is pushed with `status=projected`. The government banner counts only confirmed projections.

The site calls a seat automatically while it is counting (status `counting`), using the same rules for every party:

- **Projected** when the leader's margin is bigger than all the votes still to count could close. Votes still to count = registered voters minus votes counted (if `registered_voters` is filled in), or the votes still expected from ballot boxes not yet counted (once at least 20% of boxes are in, estimated from `counted_percent`).
- **Projected** also when at least 75% of ballot boxes are counted and the leader is 10 or more points ahead.
- **Sanity check:** the counted percent can't run ahead of the votes. Each seat expects at least 80% of its usual turnout (the average of its 2014 and 2019 totals). If fewer votes than that are in, the count is treated as only that far along. For example, 800 votes in Mahaut (about 4,000 usual) counts as about 25%, even if the boxes figure says 80%.
- **Likely** when at least 25% of ballot boxes are counted and the leader is 5 or more points ahead.

What you type in the Sheet's `status` column always wins over the automatic call:

| status | shows |
|---|---|
| `projected` | Projected badge (use it when you are confident, even below the thresholds) |
| `likely` | Likely badge |
| `too close` | Too close to call (stops any automatic call) |
| `declared` | Final result with the winner tick |

The thresholds are in `js/util.js` (`RULES`) if you ever want to change them.

## Results desk box

The "Update results" box and the "Preview with demo numbers" button are hidden from the public. To use them, open the site with `?admin` at the end of the address, for example https://767decides.com/?admin. On election night, results come from the Google Sheet.

## Links to one seat and sharing

Every seat has its own link: the site address, `#`, then the seat's name in lower case with dashes, e.g. https://767decides.com/#portsmouth or https://767decides.com/#roseau-central (`#MAH` or `#seat-MAH` also work). Opening one goes straight to that seat. Each seat panel has "Share on WhatsApp" (a one-line factual summary plus the link) and "Copy link".

## Polling day countdown

Until the first votes come in, a countdown shows when polls open and close. The times are in `data/election.json` under `polls` (7 AM to 5 PM Dominica time). Change them there if the Electoral Office announces other hours.

## Village search

The search box (side bar on computers, above the seat panel on phones) finds a seat by constituency or by village, e.g. "Massacre" finds Mahaut. The villages are in `data/villages.json`, from the Electoral Office's boundary descriptions. Add other spellings or hamlets to a seat's list.

## Results without the Sheet (results desk through Claude)

If `config.js` has no Sheet link, the page reads `data/results.json` every 20 seconds instead. On the night, the results desk can send the numbers to Claude, which updates that file in the GitHub repository; the site shows them about a minute later. Each seat looks like `"POR": {"status": "counting", "rep": 60, "votes": {"DLP": 812, "UWP": 640}}`. Status can be counting, projected, likely, close or declared (with `"called": "19:42"`). Seats not listed stay "Waiting for results".

## Live feed

A ticker under the masthead and the "Live feed" section list every update as it arrives ("+300 for Cassani Laville, DLP · Portsmouth"), plus declared and projected seats. When results are pushed with `tools/result.py`, the script adds each change to a `feed` list in `data/results.json`, so every visitor sees the same history. With a Google Sheet, each visitor's page builds the feed from the changes it sees. The ticker stays hidden until the first update.
