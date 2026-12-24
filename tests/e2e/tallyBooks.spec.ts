import { expect, test, type Page } from "@playwright/test";

const one = (page: Page) =>
  page
    .getByRole("group", { name: "Game speed" })
    .getByRole("button", { name: "1×", exact: true });

/** Runs the clock until the month-end tally card shows. */
async function untilTally(page: Page) {
  const layer = page.getByTestId("fx-layer");
  for (
    let i = 0;
    i < 300 && (await layer.getAttribute("data-active")) !== "tally";
    i++
  )
    await page.clock.runFor(100);
  await expect(layer).toHaveAttribute("data-active", "tally");
}

test.describe("a first-time player", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("the first month-end tally waits for a tap and explains each figure; later ones stay a second after the numbers land", async ({
    page,
  }, info) => {
    await page.clock.install();
    await page.goto("/?at=3");
    await one(page).click();
    await untilTally(page);
    const card = page.locator(".fx-card");
    await expect(card).toContainText("Takings: what customers paid for them.");
    await page.clock.runFor(10_000);
    await expect(page.getByTestId("fx-layer")).toHaveAttribute(
      "data-active",
      "tally",
    );
    if (info.project.name === "chromium-phone")
      await page.screenshot({ path: "/tmp/tally-first.png" });
    await page.mouse.click(5, 5);
    await expect(page.getByTestId("fx-layer")).not.toHaveAttribute(
      "data-active",
      "tally",
    );

    const layer = page.getByTestId("fx-layer");
    for (
      let i = 0;
      i < 400 && (await layer.getAttribute("data-active")) !== "tally";
      i++
    ) {
      const sheet = page.getByRole("dialog");
      if ((await sheet.count()) > 0)
        await sheet.first().getByRole("button").last().click();
      else if ((await one(page).getAttribute("aria-pressed")) !== "true")
        await one(page).click();
      await page.clock.runFor(100);
    }
    await untilTally(page);
    await expect(card.locator(".fx-explain")).toBeHidden();
    await page.clock.runFor(2_500);
    await expect(page.getByTestId("fx-layer")).toHaveAttribute(
      "data-active",
      "tally",
    );
    await page.clock.runFor(800);
    await expect(page.getByTestId("fx-layer")).not.toHaveAttribute(
      "data-active",
      "tally",
    );
  });
});

test("Books on the Empire tab show this year and every recent month", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/?at=3");
  await page
    .getByRole("group", { name: "Game speed" })
    .getByRole("button", { name: "4×", exact: true })
    .click();
  const date = page.getByRole("definition").first();
  for (let i = 0; i < 200 && (await date.textContent()) !== "Jul 2015"; i++) {
    const sheet = page.getByRole("dialog");
    if ((await sheet.count()) > 0)
      await sheet.first().getByRole("button").last().click();
    else if (
      (await page
        .getByRole("group", { name: "Game speed" })
        .getByRole("button", { name: "4×", exact: true })
        .getAttribute("aria-pressed")) !== "true"
    )
      await page
        .getByRole("group", { name: "Game speed" })
        .getByRole("button", { name: "4×", exact: true })
        .click();
    await page.clock.runFor(500);
  }
  await page
    .getByRole("navigation", { name: "Screens" })
    .getByRole("button", { name: "Empire" })
    .click();
  const books = page.getByRole("region", { name: "Books" });
  await expect(books).toContainText("2015 so far");
  await expect(books.getByRole("listitem")).toHaveCount(3);
  await expect(books.getByRole("listitem").first()).toHaveAttribute(
    "aria-label",
    /Jun 2015: [\d,]+ plates, profit/,
  );
  const fits = await page.evaluate(
    () =>
      document.documentElement.scrollWidth <=
      document.documentElement.clientWidth,
  );
  expect(fits).toBe(true);
});
