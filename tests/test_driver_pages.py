import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "tools" / "build-driver-pages.py"
spec = importlib.util.spec_from_file_location("driver_pages", SCRIPT)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)


class DriverPageTests(unittest.TestCase):
    def test_slug(self):
        self.assertEqual(mod.slugify("Hunter Welborn"), "hunter-welborn")
        self.assertEqual(mod.slugify("TJ Lunn"), "tj-lunn")

    def test_render_contains_permanent_seo_and_both_series(self):
        driver = {
            "name": "Hunter Welborn",
            "slug": "hunter-welborn",
            "number": "66",
            "photoSlug": "hunter-welborn",
            "teams": {"sunday": "Helix", "monday": "HLR"},
            "records": {
                "sunday": {
                    "rank": 10, "points": 300, "races": 8, "wins": 1, "top5": 2, "top10": 5,
                    "avgFinish": 11.2, "laps": 900, "lapsLed": 30, "incidents": 80,
                    "results": [{"raceNumber": 1, "track": "Daytona", "date": "2026-06-14T04:00:00Z",
                                 "start": 5, "finish": 2, "points": 50, "lapsLed": 4, "incidents": 5, "status": "Running"}]
                },
                "monday": {
                    "rank": 12, "points": 200, "races": 6, "wins": 0, "top5": 1, "top10": 3,
                    "avgFinish": 12.0, "laps": 700, "lapsLed": 10, "incidents": 45, "results": []
                }
            }
        }
        html = mod.render_page(driver)
        self.assertIn("https://highlineracingnetwork.com/drivers/hunter-welborn/", html)
        self.assertIn("Hunter Welborn", html)
        self.assertIn("#66", html)
        self.assertIn("Sunday Night League", html)
        self.assertIn("Monday Night League", html)
        self.assertIn("Helix", html)
        self.assertIn("HLR", html)
        self.assertIn('"@type": "Person"', html)

    def test_banned_drivers_use_one_stamp_and_a_cutout(self):
        for slug, name, portrait in (
            ("matthew-brown49", "Matthew Brown49", "matthew-brown-profile-cutout-20261028.webp"),
            ("joshua-spragg", "Joshua Spragg", "joshua-spragg-profile-cutout-20261028.webp"),
            ("tj-lunn", "Tj Lunn", "tj-lunn-profile-cutout-20261028.webp"),
            ("ethan-eckert", "Ethan Eckert", "ethan-eckert.webp"),
            ("darrel-ceballos", "Darrel Ceballos", "darrel-ceballos.webp"),
            ("trace-mcdowell", "Trace McDowell", "yellow.webp"),
        ):
            with self.subTest(slug=slug):
                driver = {
                    "name": name,
                    "slug": slug,
                    "number": {"matthew-brown49": "14", "joshua-spragg": "37", "tj-lunn": "02", "ethan-eckert": "012", "darrel-ceballos": "9", "trace-mcdowell": "20"}[slug],
                    # Real cutouts exist for Ethan and Darrel. Match their
                    # published driver manifests instead of inventing an
                    # empty photo record and expecting a cutout to render.
                    "photoSlug": slug if slug in ("ethan-eckert", "darrel-ceballos") else "",
                    "hasPhoto": slug in ("ethan-eckert", "darrel-ceballos"),
                    "teams": {"sunday": None},
                    "records": {"sunday": {"rank": 1, "points": 0, "races": 0, "wins": 0, "top5": 0, "top10": 0, "results": []}},
                }
                page = mod.render_page(driver)
                self.assertEqual(page.count('class="hlrn-ban-stamp"'), 1)
                self.assertIn('data-hlrn-banned-photo="1"', page)
                self.assertIn(portrait, page)
                self.assertNotIn('class="hlrn-ban-status"', page)

    def test_november_banned_registry_is_authoritative(self):
        self.assertEqual(len(mod.BANNED_ROSTER), 47)
        for name, slug in [
            ("Darrel Ceballos", "darrel-ceballos"),
            ("Trace McDowell", "trace-mcdowell"),
            ("Ethan Eckert", "ethan-eckert"),
            ("Matthew Brown49", "matthew-brown49"),
            ("Joshua Spragg", "joshua-spragg"),
            ("Andrew Schuler2", "andrew-schuler2"),
            ("Alex Schumacher", "alex-schumacher"),
        ]:
            with self.subTest(name=name):
                self.assertTrue(mod.is_banned_driver({"name": name, "slug": slug}))
        self.assertTrue(mod.is_banned_driver({"name": "Unknown", "slug": "unknown", "ids": {"sunday": "126078"}}))
        self.assertFalse(mod.is_banned_driver({"name": "Hunter Welborn", "slug": "hunter-welborn"}))
        self.assertFalse(mod.is_banned_driver({"name": "Ethan Moreno", "slug": "ethan-moreno"}))

    def test_bryce_hinton_reinstated_with_existing_profile(self):
        driver = {
            "name": "Bryce Hinton2", "slug": "bryce-hinton2", "number": "28",
            "ids": {"sunday": "105882", "monday": "105882"},
            "photoSlug": "bryce-hinton", "hasPhoto": True,
            "teams": {"sunday": "Helix", "monday": None},
            "records": {"sunday": {"rank": 37, "points": 255, "races": 6,
                                   "wins": 0, "top5": 1, "top10": 2, "results": []}},
        }
        self.assertFalse(mod.is_banned_driver(driver))
        html = mod.render_page(driver)
        self.assertIn("Bryce Hinton2", html)
        self.assertNotIn('class="hlrn-ban-stamp"', html)
        self.assertNotIn('data-hlrn-banned-photo="1"', html)

    def test_complete_hosted_history_for_existing_directory_drivers(self):
        def row(race, name, finish):
            return [race, "12/13/2026", "Talladega", name, str(finish), "66", "1", "20", "2", "4", "0:40", "0:41", "1500"]
        archive = {"rows": [row("1", "Hunter Welborn", 1), row("2", "Hunter Welborn", 3),
                            row("1", "Other Driver", 2), row("2", "Other Driver", 1),
                            row("2", "League Driver", 2)]}
        hlrn = {"hosted": {"rankings": [{"driver": "Hunter Welborn"}]}}
        records, numbers, _ = mod.hosted_archive_records(hlrn, archive, ["League Driver"])
        self.assertEqual(set(records), {"Hunter Welborn", "League Driver"})
        self.assertEqual(records["Hunter Welborn"]["wins"], 1)
        self.assertEqual(records["Hunter Welborn"]["lapsLed"], 4)
        self.assertEqual(records["Hunter Welborn"]["incidents"], 8)
        self.assertEqual(records["Hunter Welborn"]["results"][0]["raceId"], "2")
        self.assertEqual(records["League Driver"]["races"], 1)
        self.assertEqual(numbers["Hunter Welborn"], "66")

    def test_hosted_alias_and_records(self):
        hlrn = {
            "hosted": {
                "latest": {
                    "track": "Talladega Superspeedway",
                    "date": "9/26/2026",
                    "results": [
                        {
                            "position": "25",
                            "driver": "Justin Lee Pearson",
                            "carNumber": "58",
                            "start": "10",
                            "lapsLed": "0",
                            "incidents": "18",
                        }
                    ],
                },
                "sessions": [
                    {
                        "date": "7/16/2026",
                        "track": "EchoPark Speedway (Atlanta)",
                        "carNumber": "19",
                        "driver": "Ethan Fonseca Moreno",
                    }
                ],
                "rankings": [
                    {
                        "rank": "3",
                        "driver": "Ethan Fonseca Moreno",
                        "races": "18",
                        "wins": "6",
                        "top5": "12",
                        "top10": "13",
                        "averageFinish": "10.5",
                    },
                    {
                        "rank": "7",
                        "driver": "Justin Lee Pearson",
                        "races": "51",
                        "wins": "5",
                        "top5": "13",
                        "top10": "14",
                        "averageFinish": "19.47",
                    },
                ],
            }
        }

        records, numbers, aliases = mod.hosted_profile_records(hlrn)
        self.assertIn("Ethan Moreno", records)
        self.assertNotIn("Ethan Fonseca Moreno", records)
        self.assertEqual(aliases["Ethan Moreno"], ["Ethan Fonseca Moreno"])
        self.assertEqual(numbers["Ethan Moreno"], "19")
        self.assertEqual(records["Ethan Moreno"]["rank"], "3")

        self.assertIn("Justin Lee Pearson", records)
        self.assertEqual(numbers["Justin Lee Pearson"], "58")
        self.assertEqual(records["Justin Lee Pearson"]["results"][0]["finish"], "25")
        self.assertEqual(records["Justin Lee Pearson"]["results"][0]["track"], "Talladega Superspeedway")

    def test_render_supports_hosted_series(self):
        driver = {
            "name": "Justin Lee Pearson",
            "slug": "justin-lee-pearson",
            "number": "58",
            "photoSlug": "justin-lee-pearson",
            "teams": {"hosted": None},
            "records": {
                "hosted": {
                    "rank": 7,
                    "points": None,
                    "races": 51,
                    "wins": 5,
                    "top5": 13,
                    "top10": 14,
                    "avgFinish": 19.47,
                    "laps": None,
                    "lapsLed": None,
                    "incidents": None,
                    "results": [],
                }
            },
        }
        html = mod.render_page(driver)
        self.assertIn("Hosted Racing", html)
        self.assertIn("series-card hosted", html)
        self.assertIn("Justin Lee Pearson", html)


if __name__ == "__main__":
    unittest.main()
