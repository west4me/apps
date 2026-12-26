"""Optional browser smoke test. Start a local server at the repo root first.
Install once: python -m pip install playwright && python -m playwright install chromium
Run: python hours-between/tests/browser_smoke.py
Use HOURS_URL for another deployment. A fresh browser context avoids editing an existing player's save."""
import os
from playwright.sync_api import sync_playwright

URL = os.environ.get("HOURS_URL", "http://localhost:8000/hours-between/")

def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
        page = browser.new_page(viewport={"width": 1280, "height": 800})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(URL)
        page.locator("#skipIntro").wait_for(state="visible")
        assert page.locator("#viewport canvas").count() == 1, "Expected 3D rendering, not fallback"
        page.locator("#skipIntro").click()
        page.get_by_role("button", name="Read the letter").click()
        page.locator('[data-choice="wait"]').click()
        page.locator('[data-choice="continue"]').click()

        def act(hotspot, choice, response=False):
            page.locator("#lookButton").click()
            page.locator(f'[data-hotspot="{hotspot}"]').click()
            page.locator(f'[data-choice="{choice}"]').click()
            if response:
                page.locator('[data-choice="continue"]').click()

        act("phone", "answer", True)
        act("key", "take", True)
        act("dinerExit", "leave")
        act("hotelDoor", "enter")
        act("roomDoor", "enter")
        assert "Room 12" in page.locator("#place").inner_text()
        act("receipt", "take", True)
        act("photo", "take", True)
        act("notebook", "take", True)
        act("roomExit", "leave")
        act("hotelExit", "leave")
        act("officeDoor", "enter")
        act("notice", "take", True)
        act("negative", "take", True)
        act("officeExit", "leave")
        act("dinerDoor", "enter")
        act("arthur", "testimony", True)
        act("finish", "together")
        page.locator("#ending").wait_for(state="visible")
        assert page.locator("#endingTitle").inner_text() == "Not alone"
        page.get_by_role("button", name="Read notebook").click()
        assert page.locator("#panel article").count() == 10
        page.reload()
        page.get_by_role("button", name="Continue saved game").click()
        page.locator("#ending").wait_for(state="visible")
        assert page.locator("#endingTitle").inner_text() == "Not alone"
        assert not errors, errors
        browser.close()
        print("Live chapter, evidence notebook, ending, and restored save passed.")

if __name__ == "__main__":
    main()
