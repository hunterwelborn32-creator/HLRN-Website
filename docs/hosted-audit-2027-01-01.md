# Hosted Racing results audit — January 1, 2027 (ET)

Source: HLRN Hosted Session, DRIVER DATA (13 columns), current revision 2984, last modified December 14, 2026. This audit does not change Sunday or Monday league results. It retains current Hosted counting rules, including classified zero-lap entries and the restored Bryce Hinton2 records. It does not restore results or sessions deleted from the source without authorization.

## Checks

- 10,926 dated finishing records, 2,779 distinct driver names and 266 unique race IDs.
- No duplicate race/driver or race/finishing-position pairs and no invalid finish positions.
- The published latest Talladega race (December 13, 2026) matches all 45 source results, including finish, driver, car number, start, laps, laps led, incidents, best/average lap and iRating.
- Recomputed races, wins, top fives, top tens and average finishes for each driver. All 21 previously featured rankings agree numerically with the current source.
- 252 recorded first-place finishes and 14 race IDs without a recorded first place; 46 race IDs have gaps in recorded positions (some historical exclusions are intentional). No runner-up is promoted to winner by the website.
- The former published session history contained 271 rows, including 15 second-place finishers incorrectly listed alongside restored Bryce Hinton2 winners. Use exactly one row per race ID instead.
- The source's ranking sheet is a featured list of 20, not the complete driver field. The full Hosted rankings are searchable and paginated, while the featured snapshot remains limited for driver-directory generation.
- All four Hosted tabs now use the same published DRIVER DATA archive. Head-to-head matches only race ID, and latest race-history entries use the race ID as the same-day tie-breaker.
- The live sync validates the finishing archive, rejects omitted previously published positions and verifies the full latest race table before publication.

## Coverage exceptions

The archived September 12, 2026 revision (2389) includes 242 other finishing records for 10 historical race IDs with only Bryce Hinton2's restored record in the current sheet. Some archived events were zero-lap or short/partial sessions. Restoring them would change other drivers' career totals and the event eligibility policy. They are left as recorded, with missing winners visibly flagged for review, as approved by HLRN on January 1, 2027. Another 37 race IDs present in that revision were already entirely absent from current DRIVER DATA and are not reintroduced.

Current missing-winner race IDs (14):
80723936, 80883925, 84831715, 85602797, 85821956, 85823696, 86044596, 86427202, 86428202, 86528625, 87111006, 87111497, 90267099, 90315345.

This audit verifies the available Hosted finishing records; it cannot certify results removed from every available source or races that have not been imported into the source sheet. The Google spreadsheet is not changed.
