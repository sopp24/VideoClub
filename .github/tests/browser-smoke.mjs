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
  await desktopPage.bringToFront();
  const initial = await waitForReady(desktopPage, "Desktop");
  const canvasA11y = await desktopPage.locator("#world").evaluate(canvas => ({
    tabIndex: canvas.tabIndex,
    label: canvas.getAttribute("aria-label"),
    describedBy: canvas.getAttribute("aria-describedby")
  }));
  if (canvasA11y.tabIndex !== 0 || !canvasA11y.label || !canvasA11y.describedBy) {
    throw new Error("Desktop: the interactive canvas is not keyboard/screen-reader discoverable: " + JSON.stringify(canvasA11y));
  }
  if (initial.segmentCount !== 15) throw new Error("Desktop: expected 15 streamed aisle segments, got " + initial.segmentCount);
  const physicalRackLayout = await desktopPage.evaluate(() => window.__MIDNIGHT_DEBUG__.getPhysicalRackLayout());
  const firstFourSections = physicalRackLayout.segments
    .filter(segment => segment.segmentIndex >= -3 && segment.segmentIndex <= 0)
    .sort((a, b) => b.segmentIndex - a.segmentIndex);
  const firstEightRacks = firstFourSections.flatMap(segment => segment.racks);
  const expectedPhysicalRackOrder = [
    "rock-indie", "hip-hop-rap", "rnb-soul", "jazz-blues",
    "electronic-dance", "pop-new-wave", "reggae-dub", "soundtracks-experimental"
  ];
  if (physicalRackLayout.dimensions?.jacketWidthMeters !== .315 ||
      physicalRackLayout.dimensions?.copiesPerTitle !== 2 ||
      physicalRackLayout.definitions.length !== 8 || firstEightRacks.length !== 8 ||
      firstEightRacks.some((rack, index) =>
        rack.rackId !== expectedPhysicalRackOrder[index] ||
        rack.albumCount !== 6 || rack.physicalCopyCount !== 12 || new Set(rack.albumIds).size !== 6 || !rack.hasHeaderSign ||
        rack.dividerLetters?.length !== 5 ||
        rack.dividerLetters.some((letter, dividerIndex) =>
          letter !== rack.albumTitles[dividerIndex + 1]?.trim().charAt(0).toUpperCase()))) {
    throw new Error("Desktop: the physical aisle does not expose eight correctly stocked, signed six-album racks: " +
      JSON.stringify({ definitions: physicalRackLayout.definitions, firstEightRacks: firstEightRacks }));
  }
  if (initial.physicalRackSections !== 30 || initial.physicalRackSigns !== 30 || initial.tapeCount !== 366) {
    throw new Error("Desktop: physical rack count, end-cap signage or six-slot instancing is inconsistent: " +
      JSON.stringify({ rackSections: initial.physicalRackSections, rackSigns: initial.physicalRackSigns, tapes: initial.tapeCount }));
  }
  const catalogueState = await desktopPage.evaluate(() => window.__MIDNIGHT_DEBUG__.getCatalogueState());
  const expectedRackCounts = {
    "rock-indie": 6,
    "hip-hop-rap": 6,
    "rnb-soul": 6,
    "jazz-blues": 6,
    "electronic-dance": 6,
    "pop-new-wave": 6,
    "reggae-dub": 6,
    "soundtracks-experimental": 6
  };
  if (catalogueState.source !== "MusicBrainz / Cover Art Archive" ||
      catalogueState.count !== 48 || catalogueState.uniqueReleaseGroups !== 48 ||
      catalogueState.artworkAvailable !== 46 || catalogueState.artworkMissing !== 2 ||
      !Number.isInteger(catalogueState.texturesTimedOut) ||
      JSON.stringify(catalogueState.rackCounts) !== JSON.stringify(expectedRackCounts)) {
    throw new Error("Desktop: sourced release-group catalogue or eight-rack mapping is incomplete: " + JSON.stringify(catalogueState));
  }
  await desktopPage.waitForFunction(() => {
    const state = window.__MIDNIGHT_DEBUG__?.getCatalogueState?.();
    return Boolean(state && state.texturesLoaded > 0);
  }, null, { timeout: 30000 }).catch(() => {
    throw new Error("Desktop: no real Cover Art Archive image was applied to the 3D sleeve textures.");
  });
  const hydratedCatalogue = await desktopPage.evaluate(() => window.__MIDNIGHT_DEBUG__.getCatalogueState());
  if (!hydratedCatalogue.firstAlbum?.coverUrl?.includes("coverartarchive.org/")) {
    throw new Error("Desktop: the first sourced album has no official Cover Art Archive front image URL.");
  }
  const desktopDustProbe = await desktopPage.evaluate(() => window.__MIDNIGHT_DEBUG__.testAmbientDust());
  if (!desktopDustProbe?.passed || desktopDustProbe.points !== 44) {
    throw new Error("Desktop: subtle ambient dust did not animate as a single low-density field: " + JSON.stringify(desktopDustProbe));
  }
  if (initial.browseResultCount !== 48 || initial.browseGenre !== "ALL RECORDS" || initial.browseLetter !== "ALL") {
    throw new Error("Desktop: default browse state does not expose the full 48-record catalogue: " + JSON.stringify({
      genre: initial.browseGenre, letter: initial.browseLetter, count: initial.browseResultCount
    }));
  }
  const browseCountLabel = await desktopPage.locator("#browseCount").textContent();
  if (browseCountLabel !== "48 ALBUMS IN THIS VIEW") {
    throw new Error("Desktop: visible browse counter does not match the catalogue: " + browseCountLabel);
  }
  const focusPromptParts = await desktopPage.locator("#focusPrompt").evaluate(element => ({
    title: Boolean(element.querySelector("#focusRecordTitle")),
    artist: Boolean(element.querySelector("#focusRecordArtist")),
    action: Boolean(element.querySelector("#focusPromptAction")),
    liveStatus: document.querySelector("#interactionHint")?.getAttribute("aria-live"),
    liveHiddenCorrectly: document.querySelector("#interactionHint")?.classList.contains("visually-hidden")
  }));
  if (!focusPromptParts.title || !focusPromptParts.artist || !focusPromptParts.action ||
      focusPromptParts.liveStatus !== "polite" || !focusPromptParts.liveHiddenCorrectly) {
    throw new Error("Desktop: record targeting prompt or screen-reader status is incomplete: " + JSON.stringify(focusPromptParts));
  }
  if (initial.staticMeshBatches < 10 || initial.mergedSourceMeshes < 100) {
    throw new Error("Desktop: static store meshes were not consolidated: " +
      initial.staticMeshBatches + " batches from " + initial.mergedSourceMeshes + " source meshes");
  }
  if (initial.wallPosterBatches < 20 || initial.wallPosterInstances < 200) {
    throw new Error("Desktop: full wall sleeves were not instanced: " +
      initial.wallPosterBatches + " batches / " + initial.wallPosterInstances + " sleeves");
  }
  if (initial.drawCalls > 1000 || initial.triangles > 650000 ||
      initial.geometries > 320 || initial.textures > 140) {
    throw new Error("Desktop: initial GPU workload exceeded the optimisation budget: " + JSON.stringify({
      drawCalls: initial.drawCalls, triangles: initial.triangles,
      geometries: initial.geometries, textures: initial.textures
    }));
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
  const entryFrameCount = desktopEntry.frameCount || 0;
  // Do not poll this assertion with page-side RAF: headless Chromium can throttle
  // polling frames while WebGL's own loop is still rendering. Sample over wall time
  // instead, then allow one longer grace interval before reporting a real stall.
  await desktopPage.waitForTimeout(1200);
  let entryRenderSnapshot = await snapshot(desktopPage);
  if (!Number.isFinite(entryRenderSnapshot?.frameCount) || entryRenderSnapshot.frameCount <= entryFrameCount) {
    await desktopPage.waitForTimeout(1800);
    entryRenderSnapshot = await snapshot(desktopPage);
  }
  if (!Number.isFinite(entryRenderSnapshot?.frameCount) || entryRenderSnapshot.frameCount <= entryFrameCount) {
    const diagnostic = await desktopPage.evaluate(() => ({
      apiType: typeof window.__MIDNIGHT_DEBUG__,
      focusState: { visibilityState: document.visibilityState, hasFocus: document.hasFocus() },
      handsApiType: typeof window.__MIDNIGHT_DEBUG__?.getHandsState,
      hands: window.__MIDNIGHT_DEBUG__?.getHandsState?.() || null,
      snapshot: window.__MIDNIGHT_DEBUG__?.getSnapshot?.() || null
    }));
    throw new Error("Desktop: gameplay render loop did not advance after entry: " + JSON.stringify(diagnostic));
  }
  const handState=await desktopPage.evaluate(()=>window.__MIDNIGHT_DEBUG__.getHandsState());
  if(!handState.available||!handState.visible||handState.parts<40)throw new Error("Desktop: first-person hands were not rendered: "+JSON.stringify(handState));
  const handsRenderSnapshot = await snapshot(desktopPage);
  if (handsRenderSnapshot.drawCalls > 1000) {
    throw new Error("Desktop: articulated first-person hands exceeded the live render budget: " +
      JSON.stringify({ drawCalls: handsRenderSnapshot.drawCalls, triangles: handsRenderSnapshot.triangles,
        geometries: handsRenderSnapshot.geometries, textures: handsRenderSnapshot.textures }));
  }
  const wheelProbe=await desktopPage.evaluate(()=>{
    const target=window.__MIDNIGHT_DEBUG__.previewFirstRecordTarget();
    document.querySelector("#world").dispatchEvent(new WheelEvent("wheel",{deltaY:120,bubbles:true,cancelable:true}));
    return {target,state:window.__MIDNIGHT_DEBUG__.getHandsState()};
  });
  if(!wheelProbe.target||wheelProbe.state.browseCount!==1||!wheelProbe.state.focusedTitle||wheelProbe.state.focusedTitle===wheelProbe.target.title)
    throw new Error("Desktop: wheel did not thumb through a neighbouring record: "+JSON.stringify(wheelProbe));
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
  await desktopPage.locator("#discoverButton").evaluate(button => { button.focus(); button.click(); });
  await desktopPage.waitForFunction(()=>!document.querySelector("#discoverPanel").hidden,null,{timeout:3000});
  if(await desktopPage.evaluate(()=>document.activeElement?.id)!=="discoverSearch")throw new Error("Desktop: search input did not receive focus.");
  await desktopPage.locator("#discoverSearch").fill("John Carpenter");
  await desktopPage.waitForFunction(()=>window.__MIDNIGHT_DEBUG__?.getDiscoveryState?.().resultCount===3,null,{timeout:3000});
  const card=desktopPage.locator(".discover-card").first();
  const cardImageBox=await card.locator("img").evaluate(img=>({
    width:Math.round(img.getBoundingClientRect().width),
    height:Math.round(img.getBoundingClientRect().height)
  }));
  if(cardImageBox.width!==74||cardImageBox.height!==74) {
    throw new Error("Desktop: catalogue card image did not reserve a fixed square layout box: "+JSON.stringify(cardImageBox));
  }
  const expectedTitle=(await card.locator("strong").textContent()).toUpperCase();
  if(!expectedTitle)throw new Error("Desktop: John Carpenter search returned an empty title.");
  const cardBox=await card.boundingBox();
  if(!cardBox||cardBox.width<100||cardBox.height<70) {
    throw new Error("Desktop: the first search result does not have a visible pointer target: "+JSON.stringify(cardBox));
  }
  await card.evaluate(button => button.click());
  await desktopPage.waitForFunction(()=>!document.querySelector("#tapeModal").hidden,null,{timeout:5000});
  if((await desktopPage.locator("#detailTitle").textContent()).toUpperCase()!==expectedTitle)throw new Error("Desktop: search result did not open its matching physical copy.");
  const related=await desktopPage.locator("#relatedResults .related-record").count();
  if(related<1||related>3)throw new Error("Desktop: related albums missing: "+related);
  try {
    await desktopPage.waitForFunction(() => {
      const rack = window.__MIDNIGHT_DEBUG__?.getRackInteractionState?.();
      return rack && rack.handlingPhase === "held";
    }, null, { timeout: 8000, polling: 250 });
  } catch (error) {
    const handlingDiagnostic = await desktopPage.evaluate(() => ({
      rack: window.__MIDNIGHT_DEBUG__?.getRackInteractionState?.() || null,
      hands: window.__MIDNIGHT_DEBUG__?.getHandsState?.() || null,
      snapshot: window.__MIDNIGHT_DEBUG__?.getSnapshot?.() || null
    }));
    throw new Error("Desktop: selected record never settled into a stable two-hand hold: " +
      JSON.stringify(handlingDiagnostic) + " | " + error.message);
  }
  const carryProbe = await desktopPage.evaluate(() => window.__MIDNIGHT_DEBUG__.testCarryMotion());
  if (!carryProbe?.passed) {
    throw new Error("Desktop: the held record did not show damped movement lag and wrist tilt: " +
      JSON.stringify(carryProbe));
  }
  await desktopPage.locator("#extractVinyl").click();
  await desktopPage.waitForFunction(() => {
    const rack = window.__MIDNIGHT_DEBUG__?.getRackInteractionState?.();
    const hands = window.__MIDNIGHT_DEBUG__?.getHandsState?.();
    return rack && rack.discExtracted && rack.discExtractionProgress >= .99 &&
      hands && hands.discGripProgress >= .99;
  }, null, { timeout: 7000, polling: 250 });
  const extractedVinyl = await desktopPage.evaluate(() => ({
    rack: window.__MIDNIGHT_DEBUG__.getRackInteractionState(),
    flipDisabled: document.querySelector("#flipCover").disabled,
    actionText: document.querySelector("#extractVinyl").textContent.trim()
  }));
  if (!extractedVinyl.rack.discPosition || extractedVinyl.rack.discPosition.x < .30 ||
      !extractedVinyl.flipDisabled || !extractedVinyl.actionText.includes("RETURN VINYL")) {
    throw new Error("Desktop: the disc did not clear the sleeve under an edge grip: " + JSON.stringify(extractedVinyl));
  }
  await desktopPage.locator("#extractVinyl").click();
  await desktopPage.waitForFunction(() => {
    const rack = window.__MIDNIGHT_DEBUG__?.getRackInteractionState?.();
    return rack && !rack.discExtracted && rack.discExtractionProgress < .05 &&
      rack.discPosition && rack.discPosition.x < .10;
  }, null, { timeout: 7000, polling: 250 });
  if (await desktopPage.locator("#flipCover").isDisabled()) {
    throw new Error("Desktop: returning the vinyl did not re-enable the sleeve flip.");
  }
  await desktopPage.locator("#flipCover").click();
  const turningState = await desktopPage.evaluate(() => ({
    flipped: window.__MIDNIGHT_DEBUG__.getSnapshot().selectedTapeIsFlipped,
    flipDisabled: document.querySelector("#flipCover").disabled
  }));
  if (!turningState.flipped || !turningState.flipDisabled) {
    throw new Error("Desktop: sleeve turning did not lock repeat input during its animation: " +
      JSON.stringify(turningState));
  }
  await desktopPage.keyboard.press("r");
  const repeatFlipState = await desktopPage.evaluate(() => window.__MIDNIGHT_DEBUG__.getSnapshot());
  if (!repeatFlipState.selectedTapeIsFlipped) {
    throw new Error("Desktop: a second keyboard command interrupted the in-progress sleeve turn.");
  }
  await desktopPage.waitForFunction(() => !document.querySelector("#flipCover").disabled, null, { timeout: 3500 });
  await desktopPage.locator("#closeTapeBottom").evaluate(button => button.click());
  await desktopPage.waitForFunction(()=>document.querySelector("#tapeModal").hidden,null,{timeout:3000});
  await desktopPage.waitForFunction(() => {
    const rack = window.__MIDNIGHT_DEBUG__?.getRackInteractionState?.();
    return rack && rack.returnAnimating && rack.handlingPhase === "returning";
  }, null, { timeout: 2000 });
  const returnPath = await desktopPage.evaluate(() => window.__MIDNIGHT_DEBUG__.getRackInteractionState());
  if (returnPath.handlingArcHeight !== .034 || returnPath.handlingArcLateral !== .012) {
    throw new Error("Desktop: the vinyl sleeve return path lost its gentle lift/clearance arc: " + JSON.stringify(returnPath));
  }
  try {
    await desktopPage.waitForFunction((expectedTitle) => {
      const rack = window.__MIDNIGHT_DEBUG__?.getRackInteractionState?.();
      const snapshot = window.__MIDNIGHT_DEBUG__?.getSnapshot?.();
      return rack && !rack.holding && !rack.returnAnimating && snapshot && !snapshot.selectedTapeVisible &&
        rack.lastReturnedRecord?.title?.toUpperCase() === expectedTitle &&
        rack.lastReturnedRecord?.restored === true &&
        Number.isInteger(rack.lastReturnedRecord?.slotIndex);
    }, expectedTitle, { timeout: 3000 });
  } catch (error) {
    const returnDiagnostic = await desktopPage.evaluate((expected) => {
      const rack = window.__MIDNIGHT_DEBUG__?.getRackInteractionState?.() || null;
      const snapshot = window.__MIDNIGHT_DEBUG__?.getSnapshot?.() || null;
      const returned = rack && rack.lastReturnedRecord;
      const normalized = value => String(value || "").trim().normalize("NFC").toLocaleUpperCase("en");
      return {
        expectedTitle: expected,
        actualTitle: returned?.title || null,
        titleMatches: Boolean(returned && normalized(returned.title) === normalized(expected)),
        restored: returned?.restored === true,
        validSlot: Number.isInteger(returned?.slotIndex),
        holding: rack?.holding ?? null,
        returnAnimating: rack?.returnAnimating ?? null,
        displayVisible: rack?.displayVisible ?? null,
        snapshotSelectedVisible: snapshot?.selectedTapeVisible ?? null,
        rack
      };
    }, expectedTitle);
    throw new Error("Desktop: record did not return to its original rack slot: " + JSON.stringify(returnDiagnostic) + " | " + error.message);
  }
  if(!(await desktopPage.locator("#discoverPanel").isHidden()))throw new Error("Desktop: catalogue panel remained open.");

  const genreBefore = await desktopPage.locator("#genreFilter").textContent();
  await desktopPage.keyboard.press("q");
  const genreAfter = await desktopPage.locator("#genreFilter").textContent();
  if (genreAfter === genreBefore) throw new Error("Desktop: Q did not cycle the genre selector.");
  const letterBefore = await desktopPage.locator("#letterFilter").textContent();
  await desktopPage.keyboard.press("z");
  const letterAfter = await desktopPage.locator("#letterFilter").textContent();
  if (letterAfter === letterBefore) throw new Error("Desktop: Z did not cycle the alphabetical selector.");
  const filteredBrowse = await desktopPage.evaluate(() => window.__MIDNIGHT_DEBUG__.getBrowseState());
  const filteredLabel = await desktopPage.locator("#browseCount").textContent();
  if (filteredBrowse.genre !== "ROCK / ALT" || filteredBrowse.letter !== "A-B" ||
      filteredBrowse.resultCount !== 3 || filteredLabel !== "3 ALBUMS IN THIS VIEW") {
    throw new Error("Desktop: genre/letter filters and visible result count are out of sync: " +
      JSON.stringify({ state: filteredBrowse, label: filteredLabel }));
  }

  await desktopPage.locator("#world").focus();
  // Probe and read the prompt in the same page task. The live render loop can
  // legitimately clear a synthetic target on the next frame, so two separate
  // evaluate calls made this regression intermittently timing-dependent.
  const targetProbe = await desktopPage.evaluate(() => {
    const target = window.__MIDNIGHT_DEBUG__.previewFirstRecordTarget();
    const element = document.querySelector("#focusPrompt");
    return {
      target,
      prompt: {
        visible: !element.hidden,
        title: element.querySelector("#focusRecordTitle")?.textContent,
        artist: element.querySelector("#focusRecordArtist")?.textContent,
        action: element.querySelector("#focusPromptAction")?.textContent
      }
    };
  });
  const previewTarget = targetProbe.target;
  const visibleTargetPrompt = targetProbe.prompt;
  if (!previewTarget) throw new Error("Desktop: no record was available to preview under the browse filters.");
  if (!visibleTargetPrompt.visible || visibleTargetPrompt.title !== previewTarget.title ||
      visibleTargetPrompt.artist !== previewTarget.artist ||
      visibleTargetPrompt.action !== "SCROLL TO THUMB THROUGH BIN · CLICK / E TO PICK UP") {
    throw new Error("Desktop: contextual reticle did not identify the targeted album: " + JSON.stringify(visibleTargetPrompt));
  }
  const browseGestureStart = await desktopPage.evaluate(() => {
    const next = window.__MIDNIGHT_DEBUG__.browseAdjacentRecord(1);
    return { next, hands: window.__MIDNIGHT_DEBUG__.getHandsState() };
  });
  if (!browseGestureStart.next || browseGestureStart.hands.browseCount !== 1 ||
      browseGestureStart.hands.focusedTitle === previewTarget.title) {
    throw new Error("Desktop: physical rack browsing did not select the adjacent sleeve: " + JSON.stringify(browseGestureStart));
  }
  await desktopPage.waitForFunction(() => {
    const hands = window.__MIDNIGHT_DEBUG__?.getHandsState?.();
    return hands && hands.browseGesture === "pinch-flick" && hands.browseProgress > .35;
  }, null, { timeout: 2000 });
  const activeBrowseGesture = await desktopPage.evaluate(() => window.__MIDNIGHT_DEBUG__.getHandsState());
  if (activeBrowseGesture.browseGesture !== "pinch-flick" || activeBrowseGesture.browseProgress <= .35) {
    throw new Error("Desktop: right-hand pinch-and-flick gesture was not animated: " + JSON.stringify(activeBrowseGesture));
  }
  // Opening the album and reading its dialog state happen in one page task. The
  // modal is opened synchronously by openFirstRecord(); polling after the call
  // creates an unnecessary race with focus restoration and the live render loop.
  const openProbe = await desktopPage.evaluate(() => {
    const opened = window.__MIDNIGHT_DEBUG__.openFirstRecord();
    const modal = document.querySelector("#tapeModal");
    return {
      opened,
      modalHidden: modal ? modal.hidden : null,
      title: document.querySelector("#detailTitle")?.textContent,
      coverUrl: document.querySelector("#detailCover")?.getAttribute("src"),
      sourcedArt: document.querySelector("#detailCoverFrame")?.classList.contains("has-source-art")
    };
  });
  if (!openProbe.opened || openProbe.modalHidden !== false) {
    throw new Error("Desktop: record detail panel did not open synchronously: " + JSON.stringify(openProbe));
  }
  await desktopPage.waitForFunction(() => {
    const hands = window.__MIDNIGHT_DEBUG__?.getHandsState?.();
    const rack = window.__MIDNIGHT_DEBUG__?.getRackInteractionState?.();
    return hands && hands.visible && hands.holding && hands.parts >= 40 &&
      rack && rack.holding && rack.sourceSlotHidden;
  }, null, { timeout: 3000 });
  await desktopPage.waitForFunction(() => {
    const rack = window.__MIDNIGHT_DEBUG__?.getRackInteractionState?.();
    return rack && rack.handlingPhase === "lifting" && rack.handlingLift > .02;
  }, null, { timeout: 2000 });
  const pickupState = await desktopPage.evaluate(() => ({
    hands: window.__MIDNIGHT_DEBUG__.getHandsState(),
    rack: window.__MIDNIGHT_DEBUG__.getRackInteractionState()
  }));
  if (pickupState.rack.handlingPhase !== "lifting" || pickupState.rack.handlingLift <= .02) {
    throw new Error("Desktop: the sleeve did not follow its clearance arc while leaving the crate: " + JSON.stringify(pickupState.rack));
  }
  if (pickupState.hands.heldTitle !== openProbe.title ||
      pickupState.rack.heldTitle !== openProbe.title) {
    throw new Error("Desktop: the physical sleeve held by the hands does not match the selected album: " + JSON.stringify(pickupState));
  }
  await desktopPage.waitForFunction(() => {
    const hands = window.__MIDNIGHT_DEBUG__?.getHandsState?.();
    const snapshot = window.__MIDNIGHT_DEBUG__?.getSnapshot?.();
    const rack = window.__MIDNIGHT_DEBUG__?.getRackInteractionState?.();
    return hands && snapshot && rack && !snapshot.selectedTapeAnimating &&
      rack.handlingPhase === "held" && hands.supportGrip > .9;
  }, null, { timeout: 3000 });
  const settledGrip = await desktopPage.evaluate(() => window.__MIDNIGHT_DEBUG__.getHandsState());
  if (settledGrip.supportGrip < .9 || !Number.isFinite(settledGrip.gripAdjustment) ||
      Math.abs(settledGrip.gripAdjustment) > .0021) {
    throw new Error("Desktop: the supporting hand did not settle into a stable low-amplitude hold: " + JSON.stringify(settledGrip));
  }
  if (openProbe.title !== openProbe.opened ||
      !openProbe.coverUrl?.includes("coverartarchive.org/") || !openProbe.sourcedArt) {
    throw new Error("Desktop: inspecting a sourced album did not show its real cover-art URL: " + JSON.stringify(openProbe));
  }
  const initialDialogFocus = await desktopPage.evaluate(() => document.activeElement?.id);
  if (initialDialogFocus !== "flipCover") {
    throw new Error("Desktop: record dialog did not focus its first visible control: " + initialDialogFocus);
  }
  const visibleRecordControls = await desktopPage.locator("#tapeModal button").evaluateAll(buttons =>
    buttons.filter(button => {
      const style = getComputedStyle(button);
      const rect = button.getBoundingClientRect();
      return style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0;
    }).map(button => button.id)
  );
  const primaryRecordControls = visibleRecordControls.filter(Boolean);
  if (primaryRecordControls.join(",") !== "flipCover,closeTapeBottom") {
    throw new Error("Desktop: record dialog primary controls are missing or out of order: " + JSON.stringify(visibleRecordControls));
  }
  const visibleRelatedButtons = await desktopPage.locator("#relatedResults .related-record:visible").count();
  if (visibleRelatedButtons < 1 || visibleRelatedButtons > 3) {
    throw new Error("Desktop: related albums are not exposed as three or fewer visible buttons: " + visibleRelatedButtons);
  }
  const modalGenreBefore = await desktopPage.locator("#genreFilter").textContent();
  const modalLetterBefore = await desktopPage.locator("#letterFilter").textContent();
  const modalRareBefore = await desktopPage.locator("#survivalToggle").getAttribute("aria-pressed");
  await desktopPage.evaluate(() => {
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "w", code: "KeyW", bubbles: true }));
    document.dispatchEvent(new KeyboardEvent("keyup", { key: "w", code: "KeyW", bubbles: true }));
  });
  await desktopPage.keyboard.press("q");
  await desktopPage.keyboard.press("z");
  await desktopPage.keyboard.press("v");
  const modalInputState = await desktopPage.evaluate(() => window.__MIDNIGHT_DEBUG__.getInputState());
  if (modalInputState.pressed.KeyW ||
      (await desktopPage.locator("#genreFilter").textContent()) !== modalGenreBefore ||
      (await desktopPage.locator("#letterFilter").textContent()) !== modalLetterBefore ||
      (await desktopPage.locator("#survivalToggle").getAttribute("aria-pressed")) !== modalRareBefore) {
    throw new Error("Desktop: gameplay shortcuts were still active behind the record dialog: " + JSON.stringify(modalInputState));
  }
  await desktopPage.keyboard.press("r");
  let flippedState = await snapshot(desktopPage);
  if (!flippedState.selectedTapeIsFlipped ||
      (await desktopPage.locator("#flipCover").getAttribute("aria-pressed")) !== "true") {
    throw new Error("Desktop: R did not flip the selected record while its dialog was open.");
  }
  await desktopPage.keyboard.press("r");
  flippedState = await snapshot(desktopPage);
  if (flippedState.selectedTapeIsFlipped) throw new Error("Desktop: R did not restore the A-side.");
  await desktopPage.keyboard.press("Tab");
  let dialogTabFocus = await desktopPage.evaluate(() => document.activeElement?.id);
  if (dialogTabFocus !== "closeTapeBottom") throw new Error("Desktop: Tab did not move to RETURN TO BIN: " + dialogTabFocus);
  await desktopPage.keyboard.press("Tab");
  const relatedFocus=await desktopPage.evaluate(()=>({className:document.activeElement?.className,tagName:document.activeElement?.tagName}));
  if(relatedFocus.className!=="related-record"||relatedFocus.tagName!=="BUTTON")throw new Error("Desktop: related albums are not keyboard reachable as buttons: "+JSON.stringify(relatedFocus));
  for(let step=0;step<3;step++){await desktopPage.keyboard.press("Tab");dialogTabFocus=await desktopPage.evaluate(()=>document.activeElement?.id);if(dialogTabFocus==="flipCover")break;}
  if(dialogTabFocus!=="flipCover")throw new Error("Desktop: dialog focus did not wrap after related suggestions: "+dialogTabFocus);
  await desktopPage.locator("#flipCover").evaluate(button => button.click());
  const pressedAfterClick = await desktopPage.locator("#flipCover").getAttribute("aria-pressed");
  if (pressedAfterClick !== "true") throw new Error("Desktop: visible cover flip action did not update its accessible state.");
  
  flippedState = await snapshot(desktopPage);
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
  const restoredTapeFocus = await desktopPage.evaluate(() => document.activeElement?.id);
  if (restoredTapeFocus !== "world") throw new Error("Desktop: closing record details did not restore focus to the canvas: " + restoredTapeFocus);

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
  // This HUD action is fixed over the continuously rendered WebGL canvas. Trigger
  // its registered click handler directly so Playwright does not require the
  // absolutely-positioned text button to hold a stable bounding box for 500 ms.
  await desktopPage.locator("#hudInfoButton").evaluate(button => {
    button.focus();
    button.click();
  });
  await desktopPage.waitForFunction(() => !document.querySelector("#informationModal").hidden, null, { timeout: 3000 });
  let infoFocus = await desktopPage.evaluate(() => document.activeElement?.id);
  if (infoFocus !== "closeInfo") throw new Error("Desktop: information dialog did not receive focus: " + infoFocus);
  await desktopPage.keyboard.press("Shift+Tab");
  infoFocus = await desktopPage.evaluate(() => document.activeElement?.id);
  if (infoFocus !== "survivalToggle") throw new Error("Desktop: information dialog did not trap reverse Tab: " + infoFocus);
  await desktopPage.keyboard.press("Tab");
  infoFocus = await desktopPage.evaluate(() => document.activeElement?.id);
  if (infoFocus !== "closeInfo") throw new Error("Desktop: information dialog did not wrap forward Tab: " + infoFocus);
  await desktopPage.keyboard.press("q");
  await desktopPage.keyboard.press("z");
  await desktopPage.keyboard.press("v");
  const infoGenreAfterShortcuts = await desktopPage.locator("#genreFilter").textContent();
  const infoLetterAfterShortcuts = await desktopPage.locator("#letterFilter").textContent();
  if (infoGenreAfterShortcuts !== modalGenreBefore || infoLetterAfterShortcuts !== modalLetterBefore) {
    throw new Error("Desktop: browse selectors changed while the information dialog was active.");
  }
  await desktopPage.keyboard.press("Escape");
  await desktopPage.waitForFunction(() => document.querySelector("#informationModal").hidden, null, { timeout: 3000 });
  const restoredInfoFocus = await desktopPage.evaluate(() => document.activeElement?.id);
  if (restoredInfoFocus !== "hudInfoButton") throw new Error("Desktop: closing information did not restore trigger focus: " + restoredInfoFocus);
  await desktopContext.close();

  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce"
  });
  const mobilePage = await mobileContext.newPage();
  mobilePage.on("pageerror", error => failures.push("Mobile page error: " + error.message));
  await mobilePage.goto(baseUrl + "?e2e=1", { waitUntil: "domcontentloaded", timeout: 45000 });
  const mobileInitial = await waitForReady(mobilePage, "Mobile");
  if (mobileInitial.segmentCount !== 15) throw new Error("Mobile: unexpected streamed segment count");
  const mobileEntry = await mobilePage.evaluate(() => window.__MIDNIGHT_DEBUG__.startExperience());
  if (!mobileEntry?.gameStarted) throw new Error("Mobile: the experience did not enter gameplay state");
  try {
    await mobilePage.waitForFunction(() => {
      const hands = window.__MIDNIGHT_DEBUG__?.getHandsState?.();
      const snapshot = window.__MIDNIGHT_DEBUG__?.getSnapshot?.();
      return hands && hands.available && hands.visible && hands.parts >= 8 &&
        snapshot && snapshot.frameCount > 0;
    }, null, { timeout: 5000 });
  } catch (error) {
    const mobileHandsDiagnostic = await mobilePage.evaluate(() => ({
      hands: window.__MIDNIGHT_DEBUG__?.getHandsState?.() || null,
      snapshot: window.__MIDNIGHT_DEBUG__?.getSnapshot?.() || null
    }));
    throw new Error("Mobile: first-person hands did not become visible after the first gameplay frame: " +
      JSON.stringify(mobileHandsDiagnostic) + " | " + error.message);
  }
  const mobileHands = await mobilePage.evaluate(() => window.__MIDNIGHT_DEBUG__.getHandsState());
  if (!mobileHands.available || !mobileHands.visible || mobileHands.parts < 8) {
    throw new Error("Mobile: first-person hands unavailable: " + JSON.stringify(mobileHands));
  }
  if (!mobileInitial.reducedMotion) {
    throw new Error("Mobile: prefers-reduced-motion was not respected by the experience.");
  }
  const mobileDustProbe = await mobilePage.evaluate(() => window.__MIDNIGHT_DEBUG__.testAmbientDust());
  if (!mobileDustProbe?.passed || mobileDustProbe.points !== 0) {
    throw new Error("Mobile: ambient dust was not disabled for reduced-motion preference: " + JSON.stringify(mobileDustProbe));
  }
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
  const mobileTarget = await mobilePage.evaluate(() => window.__MIDNIGHT_DEBUG__.previewFirstRecordTarget());
  if (!mobileTarget) throw new Error("Mobile: no record was available to preview under the browse filters.");
  const mobilePromptAction = await mobilePage.locator("#focusPromptAction").textContent();
  if(mobilePromptAction!=="USE ARROWS TO THUMB · TAP PICK UP")throw new Error("Mobile: touch browsing hint missing: "+mobilePromptAction);
  if(await mobilePage.locator("#touchBrowsePrevious").isHidden()||await mobilePage.locator("#touchBrowseNext").isHidden())throw new Error("Mobile: flip arrows were not exposed.");
  await mobilePage.locator("#touchBrowseNext").click();
  const mobileBrowseState=await mobilePage.evaluate(()=>window.__MIDNIGHT_DEBUG__.getHandsState());
  if(mobileBrowseState.browseCount!==1||mobileBrowseState.focusedTitle===mobileTarget.title)throw new Error("Mobile: flip arrow did not choose adjacent sleeve: "+JSON.stringify(mobileBrowseState));
  if(mobileBrowseState.browseProgress!==0||mobileBrowseState.browseGesture==="pinch-flick")throw new Error("Mobile: reduced-motion browsing still animated the hand gesture: "+JSON.stringify(mobileBrowseState));
  const mobileRecord = await mobilePage.evaluate(() => window.__MIDNIGHT_DEBUG__.openFirstRecord());
  if (!mobileRecord) throw new Error("Mobile: reduced-motion record preview could not be opened.");
  await mobilePage.waitForFunction(() => !document.querySelector("#tapeModal").hidden, null, { timeout: 3000 });
  await mobilePage.waitForFunction(() => {
    const hands = window.__MIDNIGHT_DEBUG__?.getHandsState?.();
    const rack = window.__MIDNIGHT_DEBUG__?.getRackInteractionState?.();
    return hands && hands.visible && hands.holding && hands.parts >= 40 &&
      hands.supportGrip === 1 && hands.gripAdjustment === 0 && rack && rack.sourceSlotHidden;
  }, null, { timeout: 3000 });
  const reducedMotionRecordState = await snapshot(mobilePage);
  if (reducedMotionRecordState.selectedTapeAnimating) {
    throw new Error("Mobile: reduced-motion preference still triggered the 3D sleeve animation.");
  }
  await mobilePage.locator("#extractVinyl").click();
  const instantExtraction = await mobilePage.evaluate(() => ({
    rack: window.__MIDNIGHT_DEBUG__.getRackInteractionState(),
    flipDisabled: document.querySelector("#flipCover").disabled
  }));
  if (!instantExtraction.rack.discExtracted || instantExtraction.rack.discExtractionProgress !== 1 ||
      !instantExtraction.flipDisabled) {
    throw new Error("Mobile: reduced-motion vinyl extraction was not immediate or did not lock sleeve flipping: " +
      JSON.stringify(instantExtraction));
  }
  await mobilePage.locator("#extractVinyl").click();
  const instantSleeveReturn = await mobilePage.evaluate(() => window.__MIDNIGHT_DEBUG__.getRackInteractionState());
  if (instantSleeveReturn.discExtracted || instantSleeveReturn.discExtractionProgress !== 0 ||
      instantSleeveReturn.discPosition.x > .10) {
    throw new Error("Mobile: reduced-motion vinyl return did not reseat the disc: " + JSON.stringify(instantSleeveReturn));
  }
  await mobilePage.locator("#flipCover").click();
  const instantFlip = await snapshot(mobilePage);
  if (instantFlip.selectedTapeAnimating || !instantFlip.selectedTapeIsFlipped) {
    throw new Error("Mobile: cover flip did not immediately respect reduced motion.");
  }
  await mobilePage.locator("#closeTapeBottom").evaluate(button => button.click());
  await mobilePage.waitForFunction(() => document.querySelector("#tapeModal").hidden, null, { timeout: 3000 });
  const mobileReturnedRack = await mobilePage.evaluate(() => window.__MIDNIGHT_DEBUG__.getRackInteractionState());
  if (mobileReturnedRack.holding || mobileReturnedRack.returnAnimating) {
    throw new Error("Mobile: reduced-motion RETURN TO BIN did not restore the original copy: " + JSON.stringify(mobileReturnedRack));
  }
  await mobilePage.locator("#discoverButton").evaluate(button => button.click());
  await mobilePage.waitForFunction(() => !document.querySelector("#discoverPanel").hidden, null, { timeout: 3000 });
  await mobilePage.locator("#discoverSearch").fill("John Carpenter");
  await mobilePage.waitForFunction(() => window.__MIDNIGHT_DEBUG__?.getDiscoveryState?.().resultCount === 3, null, { timeout: 3000 });
  if (await mobilePage.locator(".discover-card").count() !== 3) {
    throw new Error("Mobile: catalogue search did not render all matching John Carpenter releases.");
  }
  await mobilePage.keyboard.press("Escape");
  await mobilePage.waitForFunction(() => document.querySelector("#discoverPanel").hidden, null, { timeout: 3000 });
  await mobilePage.locator("#touchRare").click();
  await mobilePage.waitForFunction(() => !document.querySelector("#anomalyCounter").hidden, null, { timeout: 3000 });
  await mobilePage.locator("#touchRare").click();
  await mobilePage.waitForFunction(() => document.querySelector("#anomalyCounter").hidden, null, { timeout: 3000 });
  await mobilePage.locator("#touchPause").click();
  await mobilePage.waitForFunction(() => !document.querySelector("#pauseLayer").hidden, null, { timeout: 3000 });
  let pauseFocus = await mobilePage.evaluate(() => document.activeElement?.id);
  if (pauseFocus !== "resumeBtn") throw new Error("Mobile: pause screen did not move focus to BACK INSIDE: " + pauseFocus);
  await mobilePage.keyboard.press("Tab");
  pauseFocus = await mobilePage.evaluate(() => document.activeElement?.id);
  if (pauseFocus !== "resumeBtn") throw new Error("Mobile: pause dialog allowed keyboard focus to escape: " + pauseFocus);
  await mobilePage.locator("#resumeBtn").click({ noWaitAfter: true });
  await mobilePage.waitForFunction(() => document.querySelector("#pauseLayer").hidden, null, { timeout: 3000 });
  const resumedFocus = await mobilePage.evaluate(() => document.activeElement?.id);
  if (resumedFocus !== "touchPause") throw new Error("Mobile: resuming did not restore focus to the pause control: " + resumedFocus);
  await mobileContext.close();

  const degradedContext = await browser.newContext({
    viewport: { width: 1024, height: 768 },
    deviceScaleFactor: 1
  });
  const degradedPage = await degradedContext.newPage();
  const degradedErrors = [];
  degradedPage.on("pageerror", error => degradedErrors.push(error.message));
  await degradedPage.route("https://dl.polyhaven.org/**", route => route.abort());
  await degradedPage.route("https://fonts.googleapis.com/**", route => route.abort());
  await degradedPage.route("https://fonts.gstatic.com/**", route => route.abort());
  await degradedPage.route("https://cdn.jsdelivr.net/npm/three@0.187.0/examples/fonts/helvetiker_bold.typeface.json", route => route.abort());
  await degradedPage.goto(baseUrl + "?e2e=1", { waitUntil: "domcontentloaded", timeout: 45000 });
  const degradedInitial = await waitForReady(degradedPage, "Degraded external assets");
  if (!degradedInitial.ready || degradedInitial.drawCalls <= 0 || degradedInitial.lastError) {
    throw new Error("Store startup failed when optional textures/fonts were unavailable: " + JSON.stringify(degradedInitial));
  }
  await degradedPage.evaluate(() => window.__MIDNIGHT_DEBUG__.startExperience());
  await degradedPage.waitForTimeout(300);
  if (degradedErrors.length) {
    throw new Error("Optional asset failures caused browser runtime errors: " + degradedErrors.join(" | "));
  }
  await degradedContext.close();

  if (failures.length) throw new Error(failures.join("\n"));
  process.stdout.write("PASS: desktop render, ambient dust motion and reduced-motion opt-out, contextual record targeting, edge-gripped vinyl extraction and reseating, accessible dialog focus, gameplay shortcut isolation, reduced motion, visibility lifecycle, collision/jump physics, moving shadows, repeated texture cleanup, mobile multi-touch and degraded external-asset startup.\n");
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