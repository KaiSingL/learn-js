import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { LESSONS } from "../src/data/lessons.js";

const root = process.cwd();
const html = await Bun.file(join(root, "dist", "index.html")).text();

const server = Bun.serve({
  port: 0,
  fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/" || url.pathname === "/index.html") {
      return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
    }
    return new Response("not found", { status: 404 });
  },
});

const base = "http://127.0.0.1:" + server.port + "/";
const fileUrl = pathToFileURL(join(root, "dist", "index.html")).href;
const shots = join(root, "screenshots");
mkdirSync(shots, { recursive: true });

const results = [];
async function waitForScrollSettle(page, timeoutMs, initialDelayMs) {
  // Smooth scrolls from the current position can cross a whole expanded
  // lesson (seconds on long distances); wait until scrollY stops moving.
  // The initial delay lets the route timer (120ms) start the scroll first,
  // otherwise the first two samples match before anything moved.
  const limit = timeoutMs || 8000;
  const start = Date.now();
  await page.waitForTimeout(initialDelayMs || 450);
  let last = -1;
  while (Date.now() - start < limit) {
    const y = await page.evaluate(function () {
      return Math.round(window.scrollY);
    });
    if (y === last) return y;
    last = y;
    await page.waitForTimeout(220);
  }
  return last;
}
function check(condition, label, detail) {
  if (condition) {
    results.push({ ok: true, label });
    console.log("  ok   " + label);
  } else {
    results.push({ ok: false, label, detail });
    console.log("  FAIL " + label + (detail ? " — " + detail : ""));
    console.log("::error title=E2E check failed::" + label + (detail ? " — " + detail : ""));
  }
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const pageErrors = [];
page.on("pageerror", function (error) {
  pageErrors.push(error.message);
});

async function goto(hash) {
  await page.goto(base + (hash || ""), { waitUntil: "load" });
  await page.waitForTimeout(250);
}

try {
  console.log("\nRouting");
  await goto("");
  check((await page.title()).indexOf("Learn JS") !== -1, "overview title is set", await page.title());
  check((await page.locator("h1").first().innerText()).indexOf("JavaScript") !== -1, "overview h1 renders");
  const iconHref = await page.locator('link[rel="icon"]').first().getAttribute("href");
  check(iconHref.indexOf(".png") !== -1, "favicon points to a png icon", iconHref);
  check(await page.locator('link[rel="apple-touch-icon"]').count() === 1, "apple-touch-icon present");
  check(await page.locator('link[rel="manifest"]').count() === 1, "web manifest present");

  await goto("#/rules");
  check((await page.locator("h1").first().innerText()).indexOf("Tier 0") !== -1, "rules route renders");

  await goto("#/lessons");
  await page.waitForTimeout(300);
  check(page.url().indexOf("#/lesson/1") !== -1, "lessons route opens one lesson", page.url());
  check((await page.locator("#lesson-2").count()) === 0, "other lessons are not laid out on the page");

  await goto("#/lesson/5");
  await page.waitForTimeout(300);
  check(page.url().indexOf("lesson/5") !== -1, "lesson deep link keeps the hash");
  check((await page.locator("#lesson-5").count()) === 1, "lesson 5 card exists");
  check((await page.locator("#lesson-5").innerText()).indexOf("Objects & Prototype") !== -1, "lesson 5 is expanded");
  check((await page.locator("#lesson-6").count()) === 0, "only lesson 5 is on the page");

  await goto("#/cheatsheet");
  check((await page.locator("h1").first().innerText()).indexOf("Sugar") !== -1, "cheatsheet route renders");
  check((await page.locator("text=Arrow functions capture this lexically").count()) > 0, "cheatsheet rows render");

  await goto("#/project");
  check((await page.locator("h1").first().innerText()).indexOf("Build it for real") !== -1, "project route renders");

  await goto("#/lesson/9");
  await page.waitForTimeout(300);
  check(page.url().indexOf("lesson/9") !== -1, "lesson 9 deep link keeps the hash");
  check((await page.locator("#lesson-9").count()) === 1, "lesson 9 card exists");
  check((await page.locator("#lesson-9").innerText()).indexOf("Strict Mode") !== -1, "lesson 9 is expanded");

  await page.goto(base + "#/playground", { waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  check((await page.locator("h1").first().innerText()).indexOf("Run real code") !== -1, "playground route renders");

  console.log("\nPlayground: run a preset");
  await goto("#/playground?preset=example-proto");
  await page.reload({ waitUntil: "load" });
  await page.waitForTimeout(300);
  await page.locator("#preset-select").waitFor();
  check((await page.locator("#preset-select").inputValue()) === "example-proto", "preset loads from the query");
  await page.getByRole("button", { name: "Run code", exact: true }).click();
  await page.waitForFunction(function () {
    return document.body.innerText.indexOf("Woof Rex") !== -1;
  }, { timeout: 8000 });
  const consoleText = await page.locator('[aria-live="polite"]').innerText();
  check(consoleText.indexOf("Woof Rex") !== -1, "console captures log output");
  check(consoleText.indexOf("Woof Luna") !== -1, "console captures every instance");
  check(consoleText.indexOf("false") !== -1, "console prints false for hasOwnProperty");
  check(consoleText.indexOf("true") !== -1, "console prints true for the prototype check");

  console.log("\nPlayground: linter");
  await page.locator("textarea").fill("var f = () => 1;\nvar g = class {};");
  await page.waitForTimeout(250);
  const bodyText = await page.locator("body").innerText();
  check(bodyText.indexOf("Arrow function") !== -1, "linter names the arrow rule");
  check(bodyText.indexOf("class / extends / super") !== -1, "linter names the class rule");
  check(bodyText.indexOf("errors") !== -1, "linter reports an error count");
  check((await page.getByRole("button", { name: "Run code", exact: true }).count()) === 1, "run stays available with violations");

  console.log("\nPlayground: preview");
  await page.selectOption("#preset-select", "example-dom");
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await page.getByRole("button", { name: "Run code", exact: true }).click();
  const previewFrame = page.frameLocator('iframe[title="Code preview"]');
  await previewFrame.getByText("Built with the DOM").waitFor({ timeout: 5000 });
  await previewFrame.locator("#app button").click();
  await page.waitForTimeout(200);
  check((await previewFrame.locator("#app .value").innerText()) === "1", "preview DOM updates on click");

  console.log("\nProject preview");
  await goto("#/project");
  await page.locator("button:has-text('Wire the emitter to the page')").click();
  await page.waitForTimeout(250);
  await page.getByRole("button", { name: "Run preview" }).click();
  const projectFrame = page.frameLocator('iframe[title="Code preview"]');
  await projectFrame.locator("#inc").waitFor({ timeout: 5000 });
  await projectFrame.locator("#inc").click();
  await page.waitForTimeout(200);
  check((await projectFrame.locator("#count").innerText()) === "1", "project preview increments");

  console.log("\nPlayground: infinite loop protection");
  await goto("#/playground");
  await page.waitForTimeout(300);
  await page.locator("textarea").fill("while (true) { }");
  await page.getByRole("button", { name: "Run code", exact: true }).click();
  await page.waitForFunction(function () {
    return document.body.innerText.indexOf("Stopped after 2.2s") !== -1;
  }, { timeout: 9000 });
  check(true, "infinite loop is terminated by the worker timeout");
  check((await page.locator("h1").first().innerText()).indexOf("Run real code") !== -1, "page is still responsive after the timeout");

  console.log("\nProgress");
  await goto("#/lesson/1");
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: "Go to My note", exact: true }).click();
  await page.getByRole("button", { name: "Mark lesson complete" }).click();
  await page.waitForTimeout(200);
  check((await page.getByRole("button", { name: "Marked complete" }).count()) === 1, "lesson marks complete");
  await page.reload({ waitUntil: "load" });
  await page.waitForTimeout(400);
  check((await page.getByRole("button", { name: "Marked complete" }).count()) === 1, "completion survives reload");
  const asideText = await page.locator("aside").innerText();
  check(asideText.indexOf("1 / " + LESSONS.length) !== -1, "sidebar progress updates");

  console.log("\nQuiz persistence");
  await page.getByRole("button", { name: "Go to Final check", exact: true }).click();
  check(
    (await page.locator("#quiz-lesson-1-quiz").innerText()).indexOf("Question 1 of") !== -1,
    "final check shows one question at a time"
  );
  const quizOption = page.locator("#quiz-lesson-1-quiz button[aria-pressed]").first();
  await quizOption.click();
  await page.waitForTimeout(200);
  check(
    (await page.locator("#quiz-lesson-1-quiz").innerText()).indexOf(" correct") !== -1,
    "quiz result shows correct count"
  );
  check(
    (await page.getByRole("button", { name: "Next question", exact: true }).count()) === 1,
    "answering reveals next question"
  );
  await page.getByRole("button", { name: "Next question", exact: true }).click();
  check(
    (await page.locator("#quiz-lesson-1-quiz").innerText()).indexOf("Question 2 of") !== -1,
    "final check advances one question"
  );
  await page.reload({ waitUntil: "load" });
  await page.waitForTimeout(400);
  check(
    (await page.locator("#quiz-lesson-1-quiz").innerText()).indexOf("Question 2 of") !== -1,
    "final check resumes at first unanswered question"
  );
  await page.getByRole("button", { name: "Previous question", exact: true }).click();
  check(
    (await page
      .locator("#quiz-lesson-1-quiz button[aria-pressed]")
      .first()
      .getAttribute("aria-pressed")) === "true",
    "quiz answer survives reload"
  );
  // Answer through to the summary.
  for (let guard = 0; guard < 24; guard += 1) {
    const nextButton = page.getByRole("button", { name: /Next question|See result/ });
    if ((await nextButton.count()) > 0) {
      await nextButton.first().click();
      await page.waitForTimeout(120);
      continue;
    }
    const unanswered = page.locator("#quiz-lesson-1-quiz button[aria-pressed='false']:not([disabled])");
    if ((await unanswered.count()) === 0) break;
    await unanswered.first().click();
    await page.waitForTimeout(120);
  }
  check(
    (await page.locator("#quiz-lesson-1-quiz").innerText()).indexOf("of 7 correct") !== -1,
    "final check ends on a result summary"
  );

  await page.locator("aside").getByRole("button", { name: "Reset", exact: true }).click();
  await page.waitForTimeout(200);
  check((await page.locator("aside").innerText()).indexOf("0 / " + LESSONS.length) !== -1, "progress reset works");
  await page.getByRole("button", { name: "Go to Final check", exact: true }).click();
  check(
    (await page.locator("#quiz-lesson-1-quiz").innerText()).indexOf("Question 1 of") !== -1 &&
      (await page.locator("#quiz-lesson-1-quiz").innerText()).indexOf(" correct") === -1,
    "quiz answers cleared by reset"
  );

  console.log("\nPresentation hierarchy");
  await page.getByRole("button", { name: "Go to Concept 1", exact: true }).click();
  await page.waitForTimeout(200);
  check(
    (await page.locator("#lesson-1-concept-1").innerText()).indexOf("Look for:") !== -1,
    "concept purpose reads as Look for above the code"
  );
  const segmentHeight = await page
    .getByRole("button", { name: "Go to Concept 1", exact: true })
    .evaluate(function (el) { return el.getBoundingClientRect().height; });
  check(segmentHeight >= 24, "step segment hit area is at least 24px", String(segmentHeight));
  await page.getByRole("button", { name: "Go to Exercise", exact: true }).click();
  await page.waitForTimeout(200);
  const exerciseText = await page.locator("#lesson-1-exercise").innerText();
  check(exerciseText.indexOf("Done when:") !== -1, "exercise states its done-when line");
  check(
    await page
      .getByRole("button", { name: "Check exercise answer", exact: true })
      .evaluate(function (el) { return el.className.indexOf("btn-accent") !== -1; }),
    "check answer is the exercise primary action"
  );
  check(
    await page
      .getByRole("button", { name: "Run code", exact: true })
      .evaluate(function (el) { return el.className.indexOf("btn-accent") === -1; }),
    "run is demoted beside check answer"
  );

  console.log("\nInline run");
  await goto("#/lesson/1");
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: "Go to Concept 1", exact: true }).click();
  const inlineRun = page.locator("#lesson-1").getByRole("button", { name: "Run", exact: true }).first();
  await inlineRun.click();
  await page.waitForFunction(
    function () {
      return document.body.innerText.indexOf("done ·") !== -1;
    },
    { timeout: 8000 }
  );
  check(
    (await page.locator("#lesson-1").innerText()).indexOf("done ·") !== -1,
    "inline run shows output under the code block"
  );
  await page.locator("#lesson-1").getByRole("button", { name: "Copy to playground" }).first().hover();
  await page.waitForTimeout(550);
  check(
    (await page.locator("#lesson-1").innerText()).indexOf("Copy to playground") !== -1,
    "styled tooltip appears on hover"
  );
  await page.locator("#lesson-1").getByRole("button", { name: "Copy to playground" }).first().click();
  await page.waitForTimeout(300);
  check(page.url().indexOf("#/playground") !== -1, "copy to playground opens the playground", page.url());
  check(
    (await page.locator("textarea").inputValue()).indexOf("var age = 25") !== -1,
    "playground received the code"
  );

  console.log("\nFocused step position");
  await goto("#/lesson/1");
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Go to Concept 3", exact: true }).click();
  await page.waitForTimeout(400);
  check((await page.locator("#lesson-1-concept-3").count()) === 1, "only the selected concept is shown");
  check((await page.locator("#lesson-1-concept-2").count()) === 0, "previous concept is hidden");
  await page.reload({ waitUntil: "load" });
  await page.waitForTimeout(500);
  check((await page.locator("#lesson-1-concept-3").count()) === 1, "reload restores the focused step");
  await page.locator("#lesson-1").getByRole("button", { name: /Next: Concept 4/ }).click();
  await page.waitForTimeout(400);
  check((await page.locator("#lesson-1-concept-4").count()) === 1, "next moves one concept");
  await page.locator("#lesson-1").getByRole("button", { name: /Back: Concept 3/ }).click();
  await page.waitForTimeout(400);
  check((await page.locator("#lesson-1-concept-3").count()) === 1, "back returns one concept");

  console.log("\nLesson opens into its focused step");
  await goto("#/lesson/12");
  await page.waitForTimeout(700);
  check(page.url().indexOf("#/lesson/12") !== -1, "opening a lesson navigates to it", page.url());
  check(
    (await page.locator("#lesson-12").innerText()).toLowerCase().indexOf("step 1 of") !== -1,
    "opened lesson shows its step progress"
  );

  console.log("\nNext lesson from the final step");
  await goto("#/lesson/1");
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Go to My note", exact: true }).click();
  await page.locator("#lesson-1").getByRole("button", { name: /Next lesson/ }).click();
  await page.waitForTimeout(500);
  check(page.url().indexOf("#/lesson/2") !== -1, "final step opens the next lesson", page.url());

  console.log("\nSearch");
  await goto("");
  await page.keyboard.press("Control+k");
  await page.waitForTimeout(200);
  check((await page.getByRole("dialog", { name: "Search the course" }).count()) === 1, "search palette opens");
  await page.getByRole("textbox", { name: "Search" }).fill("closure");
  await page.waitForTimeout(250);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(400);
  check(page.url().indexOf("#/lesson/2") !== -1, "search opens the right lesson", page.url());

  console.log("\nScreenshots");
  await page.setViewportSize({ width: 1440, height: 1000 });
  await goto("");
  await page.screenshot({ path: join(shots, "overview-desktop.png"), fullPage: true });
  await goto("#/lesson/1");
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(shots, "lessons-desktop.png"), fullPage: true });
  await goto("#/playground?preset=example-proto");
  await page.getByRole("button", { name: "Run code", exact: true }).click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: join(shots, "playground-desktop.png"), fullPage: true });
  await goto("#/project");
  await page.screenshot({ path: join(shots, "project-desktop.png"), fullPage: true });
  check(true, "desktop screenshots captured");

  console.log("\nMobile");
  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await mobile.goto(base, { waitUntil: "load" });
  await mobile.waitForTimeout(300);
  check((await mobile.getByRole("button", { name: "Open menu" }).count()) === 1, "mobile header renders");
  await mobile.getByRole("button", { name: "Open menu" }).click();
  await mobile.waitForTimeout(250);
  check((await mobile.getByRole("dialog", { name: "Course navigation" }).count()) === 1, "mobile drawer opens");
  await mobile.locator('[role="dialog"] button:has-text("Variables, Types")').first().click();
  await mobile.waitForTimeout(500);
  check(mobile.url().indexOf("#/lesson/1") !== -1, "mobile drawer navigates");
  check((await mobile.getByRole("dialog", { name: "Course navigation" }).count()) === 0, "mobile drawer closes on navigate");
  check(
    (await mobile.locator("#lesson-1").innerText()).toUpperCase().indexOf("STEP ") !== -1,
    "mobile shows the current step name"
  );
  await mobile.screenshot({ path: join(shots, "lesson-mobile.png"), fullPage: true });
  await mobile.goto(base, { waitUntil: "load" });
  await mobile.waitForTimeout(300);
  await mobile.screenshot({ path: join(shots, "overview-mobile.png"), fullPage: true });
  check(true, "mobile screenshots captured");
  await mobile.close();

  console.log("\nFile protocol");
  const filePage = await browser.newPage();
  const fileErrors = [];
  filePage.on("pageerror", function (error) {
    fileErrors.push(error.message);
  });
  await filePage.goto(fileUrl + "#/playground?preset=example-proto", { waitUntil: "load" });
  await filePage.waitForTimeout(500);
  check((await filePage.locator("h1").first().innerText()).indexOf("Run real code") !== -1, "file:// build renders");
  await filePage.getByRole("button", { name: "Run code", exact: true }).click();
  await filePage.waitForFunction(function () {
    return document.body.innerText.indexOf("Woof Rex") !== -1;
  }, { timeout: 9000 });
  check(true, "playground runs from file:// (worker or fallback)");
  await filePage.close();

  console.log("\nRuntime errors");
  check(pageErrors.length === 0, "no page errors on the main page", pageErrors.join(" | "));
  check(fileErrors.length === 0, "no page errors on file://", fileErrors.join(" | "));
} catch (error) {
  console.log("\nFAILED: " + error.message);
  console.log("::error title=E2E script failed::" + error.message.replace(/\n/g, " "));
  results.push({ ok: false, label: "script", detail: error.stack });
  try {
    await page.screenshot({ path: join(shots, "failure.png"), fullPage: true });
  } catch (err) {
    // ignore
  }
} finally {
  await browser.close();
  server.stop(true);
}

const failed = results.filter(function (item) {
  return !item.ok;
});
console.log("\n" + (results.length - failed.length) + " passed, " + failed.length + " failed");
if (failed.length > 0) process.exit(1);
