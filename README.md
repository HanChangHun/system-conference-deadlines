# System Conference Deadlines

[View the deadlines](https://hanchanghun.github.io/system-conference-deadlines/) or open `index.html` directly in a browser.
The page shows live countdowns and Korea Standard Time (KST) for paper submissions.
It runs without a build step or a server.

The main list covers real-time, embedded and systems venues with a BK21+ IF in
[Pusnow's list of top CS conferences](https://gist.github.com/Pusnow/6eb933355b5cb8d31ef1abcb3c3e1206).

## Tracked conferences

| Conference | BK21+ IF | Source |
|------------|----------|--------|
| MobiSys | 3 | <https://www.sigmobile.org/mobisys/2027/call_for_papers/> |
| MobiCom | 4 | <https://sigmobile.org/mobicom/2027/cfp.html> |
| OSDI | 4 | <https://www.usenix.org/conference/osdi27/call-for-papers> |
| ATC (ACM SIGOPS, successor to USENIX ATC) | 3 (USENIX ATC) | <https://atc.sigops.org/2027/call-for-papers/> |
| EMSOFT (ESWEEK) | 2 | <https://esweek.org/emsoft_cfp/> |
| SOSP | 4 | <https://sigops.org/s/conferences/sosp/2026/cfp.html> |
| ASPLOS | 4 | <https://www.asplos-conference.org/>, [one deadline from 2028](https://www.sigops.org/2026/back-to-the-future-why-asplos-is-re-evaluating-the-multi-deadline-experiment/) |
| EuroSys | 2 | <https://2027.eurosys.org/cfp.html> |
| RTSS | 4 | <https://2027.rtss.org/> |
| SenSys | 3 | <https://sensys.acm.org/2027/> |
| RTAS | 2 | <https://2027.rtas.org/cfp/> |
| DAC | 3 | <https://dac.com/2027/program/research-manuscript-submissions> |

When a conference's latest deadline has passed, the next edition is listed. Venues with two deadlines a
year (MobiCom, EuroSys, SenSys) are listed once per deadline. Entries marked
**estimated** (shown in blue) are derived from the previous edition's deadline and are replaced
with confirmed dates once the official CFP is published.

## Single-deadline view

Select a countdown to open it on its own page, e.g. `#rtss-2027`. A bare venue such as `#mobicom` opens that
venue's next deadline, so the link keeps working after a deadline passes.

## Past deadlines

[ICCAD 2026](https://hanchanghun.github.io/system-conference-deadlines/#iccad-2026) preserves the paper submission
deadline from `iccad-countdown`, April 15, 2026 at 20:59:00 KST. It appears under **Past deadlines**.
The [ICCAD shortcut](https://hanchanghun.github.io/system-conference-deadlines/#iccad) opens the archived edition
until a new ICCAD deadline is added to `DEADLINES`. The year-specific link always opens the 2026 edition.

To retain a past edition, move its entry from `DEADLINES` to the front of `ARCHIVE` in `index.html`.
Keep the archive in reverse chronological order. Each archived entry needs a conference name, year,
description and exact deadline (`conf`, `year`, `desc` and `when`).

## Updating a deadline

Edit the `DEADLINES` array in `index.html`. The helpers set both the countdown and the date shown:
`...aoe('YYYY-MM-DD')` for "Anywhere on Earth" deadlines, `...pst5pm('YYYY-MM-DD')` for 5 PM Pacific (DAC) and
`...est559pm('YYYY-MM-DD')` for 5:59 PM Eastern (USENIX). The last two are for standard time (early November to
mid-March). Drop the `estimated: true` flag once the official date is out.

## Offline checks

Run `node --test test.js` with Node.js 18 or later. The tests run the inline script with a simulated clock
and check time-zone conversions, calendar dates, links, archived editions and live sorting when deadlines
pass. They require no browser, package installation or network connection.

## License

MIT &mdash; see [LICENSE](LICENSE).
