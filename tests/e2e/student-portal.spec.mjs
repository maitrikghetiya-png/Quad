import assert from "node:assert/strict";
import { chromium } from "playwright";

const BASE_URL = "http://localhost:3007";

const STUDENT_ROUTES = [
  "/dashboard",
  "/student/profile",
  "/student/academics",
  "/student/documents",
  "/student/trust-score",
  "/student/trust-score/history",
  "/student/opportunities",
  "/student/applications",
  "/student/attendance",
  "/student/achievements",
  "/student/offers",
  "/student/notifications",
  "/student/concerns",
  "/student/policy",
  "/student/settings",
];

async function run() {
  const browser = await chromium.launch({ headless: true });

  try {
    // 1. Desktop (1280x800) public & login journey
    const desktopCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
    });
    const page = await desktopCtx.newPage();

    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
    assert.ok((await page.title()).includes("QUAD CSE"));
    const mainCount = await page.locator("main").count();
    assert.ok(mainCount >= 1, "Main landmark must exist");

    // Login page accessibility & form controls
    await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
    await page.getByLabel("Email").fill("nobody@example.invalid");
    await page.getByLabel("Password").fill("WrongPass123");
    await page.getByRole("button", { name: "Login" }).click();
    await page.getByRole("alert").waitFor({ timeout: 5000 });

    // 2. Unauthenticated student portal routes redirect cleanly to /login
    for (const route of STUDENT_ROUTES) {
      await page.goto(`${BASE_URL}${route}`, { waitUntil: "domcontentloaded" });
      assert.ok(
        page.url().includes("/login"),
        `Expected ${route} to redirect to /login, got ${page.url()}`
      );
    }

    // 3. Mobile (390x844) layout & overflow check
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    const mPage = await mobileCtx.newPage();
    for (const pub of ["/", "/login", "/register"]) {
      await mPage.goto(`${BASE_URL}${pub}`, { waitUntil: "networkidle" });
      const overflow = await mPage.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      assert.equal(overflow, false, `Horizontal overflow detected on ${pub}`);
    }

    console.log(
      `Playwright E2E passed: desktop public+login, ${STUDENT_ROUTES.length} protected student routes, and mobile 390px layout.`
    );
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
