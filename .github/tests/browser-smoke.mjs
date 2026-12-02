import { chromium } from "playwright";
import fs from "node:fs/promises";

const baseUrl = process.env.SMOKE_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({
  headless: true,
  args: [
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--enable-webgl",
    "--ignore-gpu-blocklist",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader"
  ]
});

const failures = [];
async function snapshot(page) {
  return page.evaluate(() => window.__MIDNIGHT_DEBUG__?.getSnapshot?.() || null);
}
async function waitForReady(page, label) {
  await page.waitForFunction(() => {
    const state = window.__MIDNIGHT_DEBUG__?.getSnapshot?.();
    const fallback = document.querySelector("#gpuFallback");
    return Boolean(state?.ready) || Boolean(fallback && !fallback.hidden);
  }, null, { timeout: 60000 }).catch(() => {
    throw new Error(label + ": timeout waiting for scene startup");
  });
  const state = await snapshot(page);
  if (!state?.ready) {
    throw new Error(label + ": scene did not initialize: " + (state?.lastError || "startup fallback visible"));
  }
  await page.waitForFunction(() => {
    const state = window.__MIDNIGHT_DEBUG__?.getSnapshot?.();
    return Boolean(state && state.frameCount >= 5 && state.drawCalls > 0);
  }, null, { timeout: 30000 }).catch(() => {
    throw new Error(label + ": the scene initialized but produced no visible WebGL draw calls");
  });
  return snapshot(page);
}

let desktopPage;
try {
  const desktopContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1
  });
  desktopPage = await desktopContext.newPage();
  desktopPage.on("pageerror", error => failures.push("Desktop page error: " + error.message));
  await desktopPage.goto(baseUrl + "?e2e=1", { waitUntil: "domcontentloaded", timeout: 45000 });
  const initial = await waitForReady(desktopPage, "Desktop");
  if (initial.segmentCount !== 15) throw new Error("Desktop: expected 15 streamed aisle segments, got " + initial.segmentCount);
  if (initial.staticMeshBatches < 10 || initial.mergedSourceMeshes < 100) {
    throw new Error("Desktop: static store meshes were not consolidated: " +
      initial.staticMeshBatches + " batches from " + initial.mergedSourceMeshes + " source meshes");
  }
  if (initial.wallPosterBatches < 20 || initial.wallPosterInstances < 200) {
    throw new Error("Desktop: full wall sleeves were not instanced: " +
      initial.wallPosterBatches + " batches / " + initial.wallPosterInstances + " sleeves");
  }
  if (initial.drawCalls >= 1500) {
    throw new Error("Desktop: draw-call count remains too high after batching: " + initial.drawCalls);
  }
  if (!(initial.qualityScale >= .8 && initial.qualityScale <= 1.5)) {
    throw new Error("Desktop: adaptive render scale is outside safe bounds: " + initial.qualityScale);
  }
  if (initial.geometries < 1 || initial.textures < 1 || initial.triangles < 1) {
    throw new Error("Desktop: WebGL resource telemetry is missing: " + JSON.stringify({
      geometries: initial.geometries, textures: initial.textures, triangles: initial.triangles
    }));
  }
  if (initial.collisionBoxCount < 30) throw new Error("Desktop: expected collision volumes for both sides of each aisle");
  if (await desktopPage.evaluate(() => window.__MIDNIGHT_DEBUG__.testCollision(0, 3.5))) {
    throw new Error("Desktop: the centre aisle is incorrectly blocked at the spawn position");
  }
  if (!(await desktopPage.evaluate(() => window.__MIDNIGHT_DEBUG__.testCollision(1.7, 3.5)))) {
    throw new Error("Desktop: the right-hand record bin has no active collision volume");
  }

  const desktopEntry = await desktopPage.evaluate(() => window.__MIDNIGHT_DEBUG__.startExperience());
  if (!desktopEntry?.gameStarted) throw new Error("Desktop: the experience did not enter gameplay state");
  const visibilityProbe = await desktopPage.evaluate(() => window.__MIDNIGHT_DEBUG__.testVisibilityLifecycle());
  if (!visibilityProbe?.passed) {
    throw new Error("Desktop: hidden-tab render/timer lifecycle failed: " + JSON.stringify(visibilityProbe));
  }
  const verticalProbe = await desktopPage.evaluate(() => window.__MIDNIGHT_DEBUG__.testVerticalPhysics());
  if (!verticalProbe?.passed) {
    throw new Error("Desktop: grounded height, jump apex or landing failed: " + JSON.stringify(verticalProbe));
  }
  const shadowProbe = await desktopPage.evaluate(() => window.__MIDNIGHT_DEBUG__.testShadowFollow());
  if (!shadowProbe?.passed) {
    throw new Error("Desktop: directional shadows did not follow the active aisle: " + JSON.stringify(shadowProbe));
  }
  const beforeWalk = await snapshot(desktopPage);
  const movementProbe = await desktopPage.evaluate(() => window.__MIDNIGHT_DEBUG__.movePlayer("KeyW", .55));
  if (!movementProbe || movementProbe.executed !== true || !Number.isFinite(movementProbe.after?.camera?.z)) {
    throw new Error("Desktop: the movement controller returned an invalid player state: " + JSON.stringify(movementProbe));
  }
  if (movementProbe.inputState.forward !== 1 || movementProbe.inputState.strafe !== 0) {
    throw new Error("Desktop: forward input axes were not normalized: " + JSON.stringify(movementProbe.inputState));
  }
  if (!(movementProbe.velocity[2] < 0)) {
    throw new Error("Desktop: forward input did not produce negative Z velocity: " + JSON.stringify(movementProbe));
  }
  const afterWalk = await snapshot(desktopPage);
  if (!Number.isFinite(afterWalk.camera.y) || afterWalk.camera.y < 1.45 || afterWalk.camera.y > 1.85) {
    throw new Error("Desktop: player camera left its grounded height while walking: " + JSON.stringify(afterWalk.camera));
  }
  if (!(afterWalk.camera.z < beforeWalk.camera.z - 0.25)) {
    throw new Error("Desktop: W did not move the player forward: " + JSON.stringify({
      before: beforeWalk.camera,
      movementProbe: movementProbe,
      after: afterWalk.camera
    }));
  }
  const genreBefore = await desktopPage.locator("#genreFilter").textContent();
  await desktopPage.keyboard.press("q");
  const genreAfter = await desktopPage.locator("#genreFilter").textContent();
  if (genreAfter === genreBefore) throw new Error("Desktop: Q did not cycle the genre selector.");
  const letterBefore = await desktopPage.locator("#letterFilter").textContent();
  await desktopPage.keyboard.press("z");
  const letterAfter = await desktopPage.locator("#letterFilter").textContent();
  if (letterAfter === letterBefore) throw new Error("Desktop: Z did not cycle the alphabetical selector.");

  const opened = await desktopPage.evaluate(() => window.__MIDNIGHT_DEBUG__.openFirstRecord());
  if (!opened) throw new Error("Desktop: record detail panel could not be opened");
  await desktopPage.waitForFunction(() => !document.querySelector("#tapeModal").hidden, null, { timeout: 5000 });
  await desktopPage.locator("#flipCover").evaluate(button => button.click());
  const flippedState = await snapshot(desktopPage);
  const pressed = await desktopPage.locator("#flipCover").getAttribute("aria-pressed");
  if (!flippedState.selectedTapeVisible || !flippedState.selectedTapeIsFlipped || pressed !== "true") {
    throw new Error("Desktop: the selected 3D sleeve did not flip in the foreground");
  }
  const returnButton = desktopPage.locator("#closeTapeBottom");
  await returnButton.evaluate(button => button.scrollIntoView({ block: "center", inline: "nearest" }));
  const returnButtonInView = await returnButton.evaluate(button => {
    const rect = button.getBoundingClientRect();
    const style = getComputedStyle(button);
    return rect.width > 0 && rect.height > 0 && style.display !== "none" &&
      style.visibility !== "hidden" && rect.bottom > 0 && rect.top < window.innerHeight;
  });
  if (!returnButtonInView) throw new Error("Desktop: RETURN TO BIN remains outside the visible detail panel after scrolling.");
  await returnButton.evaluate(button => button.click());
  await desktopPage.waitForFunction(() => document.querySelector("#tapeModal").hidden, null, { timeout: 5000 });

  const textureBaseline = (await snapshot(desktopPage)).textures;
  for (let cycle = 0; cycle < 5; cycle++) {
    const repeatedRecord = await desktopPage.evaluate(() => window.__MIDNIGHT_DEBUG__.openFirstRecord());
    if (!repeatedRecord) throw new Error("Desktop: repeated record preview could not be opened.");
    await desktopPage.waitForFunction(() => !document.querySelector("#tapeModal").hidden, null, { timeout: 3000 });
    await desktopPage.waitForTimeout(90);
    await desktopPage.locator("#closeTapeBottom").evaluate(button => button.click());
    await desktopPage.waitForFunction(() => document.querySelector("#tapeModal").hidden, null, { timeout: 3000 });
    await desktopPage.waitForTimeout(90);
  }
  const texturesAfterBrowsing = (await snapshot(desktopPage)).textures;
  if (texturesAfterBrowsing > textureBaseline + 2) {
    throw new Error("Desktop: repeated record browsing accumulated GPU textures: " + JSON.stringify({
      before: textureBaseline, after: texturesAfterBrowsing
    }));
  }
  await desktopPage.locator("#hudInfoButton").click();
  await desktopPage.waitForFunction(() => !document.querySelector("#informationModal").hidden, null, { timeout: 3000 });
  await desktopPage.keyboard.press("Escape");
  await desktopPage.waitForFunction(() => document.querySelector("#informationModal").hidden, null, { timeout: 3000 });
  await desktopContext.close();

  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true
  });
  const mobilePage = await mobileContext.newPage();
  mobilePage.on("pageerror", error => failures.push("Mobile page error: " + error.message));
  await mobilePage.goto(baseUrl + "?e2e=1", { waitUntil: "domcontentloaded", timeout: 45000 });
  const mobileInitial = await waitForReady(mobilePage, "Mobile");
  if (mobileInitial.segmentCount !== 15) throw new Error("Mobile: unexpected streamed segment count");
  const mobileEntry = await mobilePage.evaluate(() => window.__MIDNIGHT_DEBUG__.startExperience());
  if (!mobileEntry?.gameStarted) throw new Error("Mobile: the experience did not enter gameplay state");
  await mobilePage.waitForFunction(() => !document.querySelector("#touchControls").hidden, null, { timeout: 5000 });
  const mobileBefore = await snapshot(mobilePage);
  const touchButtons = await mobilePage.locator("#touchControls [data-key], #touchControls #touchRare, #touchControls #touchPause, #touchControls #touchInspect").evaluateAll(buttons =>
    buttons.map(button => ({
      id: button.id || button.dataset.key,
      pointerEvents: getComputedStyle(button).pointerEvents,
      width: button.getBoundingClientRect().width,
      height: button.getBoundingClientRect().height
    }))
  );
  if (touchButtons.some(button => button.pointerEvents !== "auto" || button.width < 40 || button.height < 35)) {
    throw new Error("Mobile: a touch control is not reliably tappable: " + JSON.stringify(touchButtons));
  }
  const forwardButton = mobilePage.locator('#touchControls [data-key="KeyW"]');
  await forwardButton.dispatchEvent("pointerdown", { pointerId: 7, pointerType: "touch", button: 0, buttons: 1 });
  const touchDown = await mobilePage.evaluate(() => window.__MIDNIGHT_DEBUG__.getInputState());
  if (!touchDown?.isTouchDevice || !touchDown.pressed.KeyW || touchDown.activeTouchPointers !== 1) {
    throw new Error("Mobile: forward pointerdown was not captured: " + JSON.stringify(touchDown));
  }
  const fastWalkButton = mobilePage.locator('#touchControls [data-key="ShiftLeft"]');
  await fastWalkButton.dispatchEvent("pointerdown", { pointerId: 8, pointerType: "touch", button: 0, buttons: 1 });
  const multiTouch = await mobilePage.evaluate(() => window.__MIDNIGHT_DEBUG__.getInputState());
  if (!multiTouch.pressed.KeyW || !multiTouch.pressed.ShiftLeft || multiTouch.activeTouchPointers !== 2) {
    throw new Error("Mobile: simultaneous movement and fast-walk pointers were not tracked: " + JSON.stringify(multiTouch));
  }
  await mobilePage.waitForTimeout(550);
  await mobilePage.evaluate(() => window.dispatchEvent(new PointerEvent("pointerup", {
    pointerId: 7, pointerType: "touch", button: 0, buttons: 0, bubbles: true
  })));
  const touchUp = await mobilePage.evaluate(() => window.__MIDNIGHT_DEBUG__.getInputState());
  const mobileAfter = await snapshot(mobilePage);
  if (touchUp.pressed.KeyW || !touchUp.pressed.ShiftLeft || touchUp.activeTouchPointers !== 1) {
    throw new Error("Mobile: releasing forward also released another held pointer: " + JSON.stringify(touchUp));
  }
  await mobilePage.evaluate(() => window.dispatchEvent(new Event("blur")));
  const afterBlur = await mobilePage.evaluate(() => window.__MIDNIGHT_DEBUG__.getInputState());
  if (afterBlur.pressed.ShiftLeft || afterBlur.activeTouchPointers !== 0) {
    throw new Error("Mobile: blur left a touch control stuck: " + JSON.stringify(afterBlur));
  }
  if (!(mobileAfter.camera.z < mobileBefore.camera.z - 0.12)) {
    throw new Error("Mobile: touch forward control did not move the player: " + JSON.stringify({
      before: mobileBefore, after: mobileAfter, touchDown: touchDown, touchUp: touchUp
    }));
  }
  if (!Number.isFinite(mobileAfter.camera.y) || mobileAfter.camera.y < 1.45 || mobileAfter.camera.y > 1.85) {
    throw new Error("Mobile: player camera left its grounded height while moving: " + JSON.stringify(mobileAfter.camera));
  }
  await mobilePage.locator("#touchRare").click();
  await mobilePage.waitForFunction(() => !document.querySelector("#anomalyCounter").hidden, null, { timeout: 3000 });
  await mobilePage.locator("#touchRare").click();
  await mobilePage.waitForFunction(() => document.querySelector("#anomalyCounter").hidden, null, { timeout: 3000 });
  await mobilePage.locator("#touchPause").click();
  await mobilePage.waitForFunction(() => !document.querySelector("#pauseLayer").hidden, null, { timeout: 3000 });
  await mobilePage.locator("#resumeBtn").click({ noWaitAfter: true });
  await mobilePage.waitForFunction(() => document.querySelector("#pauseLayer").hidden, null, { timeout: 3000 });
  await mobileContext.close();

  if (failures.length) throw new Error(failures.join("\n"));
  process.stdout.write("PASS: desktop render, visibility lifecycle, collision volumes, grounded jump/landing, moving shadow rig, keyboard browse filters, record detail, cover flip, repeated texture cleanup and mobile multi-touch/blur/rare-find/pause-resume controls.\n");
} catch (error) {
  if (desktopPage) {
    await fs.mkdir("test-results", { recursive: true });
    await desktopPage.screenshot({ path: "test-results/desktop-failure.png", fullPage: true }).catch(() => {});
    const state = await snapshot(desktopPage).catch(() => null);
    process.stderr.write("Desktop diagnostic snapshot: " + JSON.stringify(state) + "\n");
  }
  process.stderr.write((error?.stack || String(error)) + "\n");
  process.exitCode = 1;
} finally {
  await browser.close();
}