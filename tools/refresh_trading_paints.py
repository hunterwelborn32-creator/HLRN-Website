"""Refresh the public Hunter Welborn showroom, without logging in.
Fail closed on access errors or incomplete pagination; preserve the prior JSON.
"""
import json
import re
import urllib.robotparser
from pathlib import Path
from playwright.sync_api import sync_playwright

PROFILE = "https://www.tradingpaints.com/profile/527551/Hunter-Welborn"
OUT = Path("trading-paints/paints.json")
SELECTOR = '#showroom_list a[href*="/showroom/view/"]'
robot = urllib.robotparser.RobotFileParser("https://www.tradingpaints.com/robots.txt")
robot.read()
if not robot.can_fetch("HLRN-Paint-Gallery", PROFILE):
    raise RuntimeError("Public showroom refresh is disallowed by robots.txt")

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True)
    page = browser.new_page()
    response = page.goto(PROFILE, wait_until="domcontentloaded", timeout=45000)
    if not response or not response.ok:
        raise RuntimeError("Public showroom could not be reached")
    page.locator("#usertab_showroom").wait_for(timeout=25000)
    if page.locator("h1").first.inner_text().strip() != "Hunter Welborn":
        raise RuntimeError("Unexpected profile")
    expected_text = page.locator("#usertab_showroom").inner_text()
    match = re.search(r"\b([\d,]+)\b", expected_text)
    if not match:
        raise RuntimeError("Paint count is unavailable")
    expected = int(match.group(1).replace(",", ""))
    if not 0 < expected <= 1000:
        raise RuntimeError("Unexpected collection size")
    page.locator(SELECTOR).first.wait_for(timeout=25000)
    for _ in range(100):
        count = page.locator(SELECTOR).count()
        if count >= expected:
            break
        more = page.locator("#loadMoreButton")
        more.wait_for(state="visible", timeout=20000)
        more.click(timeout=20000)
        page.wait_for_function("(n) => document.querySelectorAll('#showroom_list a[href*=\"/showroom/view/\"]').length > n", arg=count, timeout=25000)
    items = page.locator(SELECTOR).evaluate_all("""links => links.map(a => {
      const parts = a.innerText.trim().split(/\\n+/).map(s=>s.trim()).filter(Boolean);
      return {id: a.href.match(/\\/view\\/(\\d+)\\//)?.[1],
        title: parts[0], vehicle: parts.slice(1).join(" "),
        image: a.querySelector("img")?.src, url: a.href}
    })""")
    browser.close()
if len(items) != expected or len({p.get("id") for p in items}) != expected:
    raise RuntimeError(f"Incomplete collection: {len(items)} of {expected}")
for p in items:
    id = p.get("id", "")
    if (not re.fullmatch(r"\d+", id) or not p.get("title") or not p.get("vehicle")
            or not p.get("url", "").startswith(f"https://www.tradingpaints.com/showroom/view/{id}/")
            or not p.get("image", "").startswith(f"https://showroom-assets.tradingpaints.gg/thumbs/{id}_")):
        raise RuntimeError("Unexpected paint metadata")
items.sort(key=lambda p: int(p["id"]), reverse=True)
data = {"profile": PROFILE, "name": "Hunter Welborn", "paints": items}
old = json.loads(OUT.read_text()) if OUT.exists() else None
if old != data:
    OUT.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")
print(f"Verified {len(items)} public paints.")
