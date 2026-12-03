import * as THREE from "three";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import * as BufferGeometryUtils from "three/addons/utils/BufferGeometryUtils.js";

const pageStartTime = performance.now();
const runtimeDiagnostics = {
  ready: false,
  frameCount: 0,
  drawCalls: 0,
  triangles: 0,
  geometries: 0,
  textures: 0,
  averageFrameMs: null,
  fps: null,
  qualityScale: 1,
  focusRaycasts: 0,
  lastCollisionBoxesChecked: 0,
  renderLoopSuspended: false,
  lastError: null,
  ambientDustPoints: 0,
  ambientDustEnabled: false,
  catalogueSource: "loading",
  catalogueRecords: 0,
  catalogueArtworkAvailable: 0,
  catalogueArtworkMissing: 0,
  realCoverArtLoaded: 0,
  realCoverArtFailed: 0,
  coverArtTimedOut: 0,
  coverArtPending: 0,
  physicalRackCount: 0,
  physicalRackSections: 0,
  physicalRackSigns: 0,
  firstPersonHandsParts: 0,
  firstPersonHandsVisible: false,
  handBrowseCount: 0,
  handBrowseProgress: 0,
  handBrowseGesture: "rest",
  handSupportGrip: 0,
  handGripAdjustment: 0,
  handWalkSway: 0,
  tapeCarryOffsetX: 0,
  tapeCarryOffsetY: 0,
  tapeCarryOffsetZ: 0,
  tapeCarryTilt: 0,
  discExtractionProgress: 0,
  discoveryResults: 0
};
const e2eMode = new URLSearchParams(window.location.search).has("e2e");

function getRuntimeSnapshot() {
  const cameraPosition = camera ? {
    x: Number(camera.position.x.toFixed(3)),
    y: Number(camera.position.y.toFixed(3)),
    z: Number(camera.position.z.toFixed(3))
  } : null;
  return {
    ...runtimeDiagnostics,
    gameStarted: gameStarted,
    pointerLocked: pointerLocked,
    camera: cameraPosition,
    shadowLightPosition: storeKeyLight ? {
      x: Number(storeKeyLight.position.x.toFixed(3)),
      y: Number(storeKeyLight.position.y.toFixed(3)),
      z: Number(storeKeyLight.position.z.toFixed(3))
    } : null,
    shadowTarget: storeKeyLight ? {
      x: Number(storeKeyLight.target.position.x.toFixed(3)),
      y: Number(storeKeyLight.target.position.y.toFixed(3)),
      z: Number(storeKeyLight.target.position.z.toFixed(3))
    } : null,
    sceneChildren: scene ? scene.children.length : 0,
    segmentCount: segmentGroups.length,
    tapeCount: allTapes.length,
    collisionBoxCount: segmentGroups.reduce(function (total, segment) {
      return total + (segment.userData.collisionBoxes || []).length;
    }, 0),
    staticMeshBatches: segmentGroups.reduce(function (total, segment) {
      return total + segment.children.filter(function (child) {
        return child.isMesh && child.userData.mergedStaticMeshes;
      }).length;
    }, 0),
    mergedSourceMeshes: segmentGroups.reduce(function (total, segment) {
      return total + segment.children.reduce(function (count, child) {
        return count + (child.userData.mergedStaticMeshes || 0);
      }, 0);
    }, 0),
    wallPosterBatches: wallPosterInstancedMeshes.length,
    wallPosterInstances: wallPosterInstancedMeshes.reduce(function (total, mesh) {
      return total + (mesh.userData.posterCount || 0);
    }, 0),
    physicalRackCount: physicalRackDefinitions.length,
    physicalRackSections: segmentGroups.reduce(function (total, segment) {
      return total + (segment.userData.rackSections || []).length;
    }, 0),
    physicalRackSigns: segmentGroups.reduce(function (total, segment) {
      return total + (segment.userData.rackHeaderSigns || []).length;
    }, 0),
    selectedTapeVisible: Boolean(selectedTapeDisplay && selectedTapeDisplay.visible),
    selectedTapeIsFlipped: selectedTapeIsFlipped,
    selectedTapeAnimating: Boolean(selectedTapeAnimation),
    focusedRecordTitle: tapeFocus && tapeFocus.movie ? tapeFocus.movie.title : null,
    browseGenre: currentBrowseGenre().label,
    browseLetter: currentBrowseLetter(),
    browseResultCount: getBrowseResultCount(),
    reducedMotion: prefersReducedMotion,
    ambientDustPoints: runtimeDiagnostics.ambientDustPoints,
    ambientDustEnabled: runtimeDiagnostics.ambientDustEnabled,
    catalogueSource: runtimeDiagnostics.catalogueSource,
    catalogueRecords: runtimeDiagnostics.catalogueRecords,
    catalogueArtworkAvailable: runtimeDiagnostics.catalogueArtworkAvailable,
    realCoverArtLoaded: runtimeDiagnostics.realCoverArtLoaded,
    realCoverArtFailed: runtimeDiagnostics.realCoverArtFailed,
    coverArtPending: runtimeDiagnostics.coverArtPending,
    averageFrameMs: runtimeDiagnostics.averageFrameMs,
    fps: runtimeDiagnostics.fps,
    qualityScale: Number(renderQualityScale.toFixed(2)),
    triangles: runtimeDiagnostics.triangles,
    geometries: runtimeDiagnostics.geometries,
    textures: runtimeDiagnostics.textures,
    focusRaycasts: runtimeDiagnostics.focusRaycasts,
    lastCollisionBoxesChecked: runtimeDiagnostics.lastCollisionBoxesChecked,
    playerVerticalVelocity: Number.isFinite(verticalVelocity) ? Number(verticalVelocity.toFixed(3)) : null,
    playerJumpHeight: Number.isFinite(jumpHeight) ? Number(jumpHeight.toFixed(3)) : null,
    renderLoopSuspended: renderLoopSuspendedForVisibility,
    sessionTimerPaused: sessionTimerPaused,
    firstPersonHandsVisible: Boolean(firstPersonHands && firstPersonHands.visible),
    firstPersonHandsParts: runtimeDiagnostics.firstPersonHandsParts,
    handBrowseCount: runtimeDiagnostics.handBrowseCount,
    discoverOpen: discoverOpen
  };
}

const debugApi = { getSnapshot: getRuntimeSnapshot };
if (e2eMode) {
  debugApi.getCatalogueState = function () {
    const counts = {};
    recordLibrary.forEach(function (record) {
      counts[record.rackId || record.genre] = (counts[record.rackId || record.genre] || 0) + 1;
    });
    return {
      source: runtimeDiagnostics.catalogueSource,
      count: recordLibrary.length,
      uniqueReleaseGroups: new Set(recordLibrary.map(function (record) { return record.releaseGroupMbid; }).filter(Boolean)).size,
      artworkAvailable: runtimeDiagnostics.catalogueArtworkAvailable,
      artworkMissing: runtimeDiagnostics.catalogueArtworkMissing,
      texturesLoaded: runtimeDiagnostics.realCoverArtLoaded,
      texturesFailed: runtimeDiagnostics.realCoverArtFailed,
      texturesTimedOut: runtimeDiagnostics.coverArtTimedOut,
      pending: runtimeDiagnostics.coverArtPending,
      rackCounts: counts,
      firstAlbum: recordLibrary[0] ? {
        title: recordLibrary[0].title,
        artist: recordLibrary[0].artist,
        releaseGroupMbid: recordLibrary[0].releaseGroupMbid || null,
        coverUrl: recordLibrary[0].coverUrl || null
      } : null
    };
  };
  debugApi.getPhysicalRackLayout = function () {
    return {
      dimensions: {
        jacketWidthMeters: LP_JACKET_SIZE,
        jacketHeightMeters: LP_JACKET_SIZE,
        jacketThicknessMeters: LP_JACKET_THICKNESS,
        copiesPerTitle: LP_STOCK_COPIES_PER_TITLE,
        physicalCopiesPerCrate: 6 * LP_STOCK_COPIES_PER_TITLE,
        slotPitchMeters: LP_STOCK_SLOT_PITCH
      },
      definitions: physicalRackDefinitions.map(function (rack) {
        return { id: rack.id, label: rack.label, shortLabel: rack.shortLabel, order: rack.order };
      }),
      segments: segmentGroups.map(function (segment) {
        return {
          segmentIndex: segment.userData.segmentIndex,
          racks: (segment.userData.rackSections || []).map(function (rack) {
            return {
              side: rack.side,
              rackId: rack.rackId,
              label: rack.label,
              albumCount: rack.albumCount,
              physicalCopyCount: rack.physicalCopyCount || 0,
              albumIds: rack.albumIds.slice(),
              albumTitles: rack.albumTitles.slice(),
              dividerLetters: (rack.dividerLetters || []).slice(),
              hasHeaderSign: Boolean(rack.hasHeaderSign)
            };
          })
        };
      })
    };
  };
  debugApi.startExperience = function () {
    beginExperience({ skipPointerLock: true });
    return getRuntimeSnapshot();
  };
  debugApi.getBrowseState = function () {
    return {
      genre: currentBrowseGenre().label,
      letter: currentBrowseLetter(),
      resultCount: getBrowseResultCount(),
      focusedTitle: tapeFocus && tapeFocus.movie ? tapeFocus.movie.title : null
    };
  };
  debugApi.getHandsState = function () {
    return {
      available: Boolean(firstPersonHands && leftHandRig && rightHandRig && leftHandData && rightHandData),
      visible: Boolean(firstPersonHands && firstPersonHands.visible),
      objectVisible: Boolean(firstPersonHands && firstPersonHands.visible),
      gameStarted: Boolean(gameStarted),
      tapeModalHidden: Boolean(tapeModal && tapeModal.hidden),
      informationOpen: Boolean(activeInfo),
      discoverOpen: Boolean(discoverOpen),
      pauseHidden: Boolean(pauseLayer && pauseLayer.hidden),
      xrPresenting: Boolean(renderer && renderer.xr && renderer.xr.isPresenting),
      parts: runtimeDiagnostics.firstPersonHandsParts,
      targetProgress: Number(handTargetProgress.toFixed(3)),
      gripProgress: Number(handGripProgress.toFixed(3)),
      holding: Boolean(selectedTapeRecord && selectedTapeRecord.isHeld),
      heldTitle: selectedTapeRecord && selectedTapeRecord.movie ? selectedTapeRecord.movie.title : null,
      browseCount: runtimeDiagnostics.handBrowseCount,
      browseProgress: runtimeDiagnostics.handBrowseProgress,
      browseGesture: runtimeDiagnostics.handBrowseGesture,
      supportGrip: runtimeDiagnostics.handSupportGrip,
      gripAdjustment: runtimeDiagnostics.handGripAdjustment,
      discGripProgress: Number(selectedTapeDiscProgress.toFixed(3)),
      walkSway: runtimeDiagnostics.handWalkSway,
      carryOffset: {
        x: runtimeDiagnostics.tapeCarryOffsetX,
        y: runtimeDiagnostics.tapeCarryOffsetY,
        z: runtimeDiagnostics.tapeCarryOffsetZ
      },
      focusedTitle: tapeFocus && tapeFocus.movie ? tapeFocus.movie.title : null
    };
  };
  debugApi.getRackInteractionState = function () {
    const record = selectedTapeRecord;
    return {
      hasRecord: Boolean(record),
      holding: Boolean(record && record.isHeld),
      heldTitle: record && record.movie ? record.movie.title : null,
      sourceSlotHidden: Boolean(record && record.isHeld),
      returnAnimating: Boolean(selectedTapeAnimation && selectedTapeAnimation.returning),
      anyAnimation: Boolean(selectedTapeAnimation),
      handlingPhase: selectedTapeAnimation ? (selectedTapeAnimation.returning ? "returning" :
        (selectedTapeAnimation.arcHeight ? "lifting" : "turning")) : (record && record.isHeld ? "held" : "rest"),
      handlingLift: selectedTapeAnimation ? Number((selectedTapeAnimation.currentLiftOffset || 0).toFixed(3)) : 0,
      handlingArcHeight: selectedTapeAnimation ? Number((selectedTapeAnimation.arcHeight || 0).toFixed(3)) : 0,
      handlingArcLateral: selectedTapeAnimation ? Number((selectedTapeAnimation.arcLateral || 0).toFixed(3)) : 0,
      discExtracted: selectedTapeDiscExtracted,
      discExtractionProgress: Number(selectedTapeDiscProgress.toFixed(3)),
      discPosition: selectedTapeDisc ? {
        x: Number(selectedTapeDisc.position.x.toFixed(3)),
        y: Number(selectedTapeDisc.position.y.toFixed(3)),
        z: Number(selectedTapeDisc.position.z.toFixed(3))
      } : null,
      carryOffset: {
        x: runtimeDiagnostics.tapeCarryOffsetX,
        y: runtimeDiagnostics.tapeCarryOffsetY,
        z: runtimeDiagnostics.tapeCarryOffsetZ
      },
      carryTilt: runtimeDiagnostics.tapeCarryTilt,
      displayVisible: Boolean(selectedTapeDisplay && selectedTapeDisplay.visible),
      focusedTitle: tapeFocus && tapeFocus.movie ? tapeFocus.movie.title : null,
      motionRecords: rackMotionRecords.size,
      lastReturnedRecord: lastRackReturn ? Object.assign({}, lastRackReturn) : null
    };
  };
  debugApi.testCarryMotion = function () {
    if (!selectedTapeRecord || !selectedTapeRecord.isHeld || !selectedTapeDisplay ||
        !selectedTapeDisplay.visible || selectedTapeAnimation) {
      return { executed: false, reason: "record-not-stably-held", passed: false };
    }
    const savedPosition = selectedTapeDisplay.position.clone();
    const savedQuaternion = selectedTapeDisplay.quaternion.clone();
    const savedVelocity = playerVelocity.clone();
    const savedOffset = selectedTapeCarryOffset.clone();
    const savedAppliedOffset = selectedTapeCarryAppliedOffset.clone();
    const savedRotation = selectedTapeCarryRotation.clone();
    const savedAppliedRotation = selectedTapeCarryAppliedRotation.clone();
    const savedPreviousYaw = selectedTapeCarryPreviousYaw;
    const savedPreviousPitch = selectedTapeCarryPreviousPitch;

    clearSelectedTapeCarryMotion();
    selectedTapeCarryOffset.set(0, 0, 0);
    selectedTapeCarryRotation.identity();
    selectedTapeCarryPreviousYaw = yaw;
    selectedTapeCarryPreviousPitch = pitch;
    playerVelocity.set(2.2, 0, -1.7);
    updateSelectedTapeCarryMotion(.04);

    const offset = selectedTapeCarryOffset.clone();
    const tilt = selectedTapeCarryRotation.angleTo(selectedTapeCarryIdentityRotation);
    const moved = selectedTapeDisplay.position.distanceTo(savedPosition) > .001;
    const passed = Math.abs(offset.x) > .001 && Math.abs(offset.z) > .001 && tilt > .001;

    clearSelectedTapeCarryMotion();
    selectedTapeDisplay.position.copy(savedPosition);
    selectedTapeDisplay.quaternion.copy(savedQuaternion);
    selectedTapeCarryOffset.copy(savedOffset);
    selectedTapeCarryAppliedOffset.copy(savedAppliedOffset);
    selectedTapeCarryRotation.copy(savedRotation);
    selectedTapeCarryAppliedRotation.copy(savedAppliedRotation);
    selectedTapeCarryPreviousYaw = savedPreviousYaw;
    selectedTapeCarryPreviousPitch = savedPreviousPitch;
    playerVelocity.copy(savedVelocity);

    return {
      executed: true,
      offset: { x: Number(offset.x.toFixed(4)), y: Number(offset.y.toFixed(4)), z: Number(offset.z.toFixed(4)) },
      tilt: Number(tilt.toFixed(4)),
      displayMoved: moved,
      passed: passed
    };
  };
  debugApi.getDiscoveryState = function () {
    return {open:discoverOpen,resultCount:runtimeDiagnostics.discoveryResults,
      visibleCards:discoverResults?discoverResults.querySelectorAll(".discover-card").length:0};
  };
  debugApi.browseAdjacentRecord = function(direction){return browseAdjacentRecord(direction);};
  debugApi.previewFirstRecordTarget = function () {
    const record = allTapes.find(matchesBrowseSelection);
    if (!record) return null;
    setTapeFocus(record);
    updateFocusPrompt(record);
    crosshair.classList.add("is-targeting");
    return { title: record.movie.title, artist: record.movie.artist };
  };
  debugApi.testAmbientDust = function () {
    if (prefersReducedMotion) {
      return {
        executed: true,
        reducedMotion: true,
        points: ambientDust ? ambientDust.geometry.attributes.position.count : 0,
        passed: !ambientDust && runtimeDiagnostics.ambientDustPoints === 0
      };
    }
    if (!ambientDust || !ambientDustBasePositions || !ambientDustPhases) {
      return { executed: false, passed: false, reason: "ambient-dust-not-ready" };
    }
    const attribute = ambientDust.geometry.attributes.position;
    const savedPositions = attribute.array.slice();
    const savedBasePositions = ambientDustBasePositions.slice();
    const savedTime = ambientDustTime;
    ambientDustTime += 1.35;
    updateAmbientDust(0);
    const moved = attribute.array.some(function (value, index) {
      return Math.abs(value - savedPositions[index]) > .00001;
    });
    const finite = attribute.array.every(Number.isFinite);
    const pointCount = attribute.count;
    attribute.array.set(savedPositions);
    attribute.needsUpdate = true;
    ambientDustBasePositions.set(savedBasePositions);
    ambientDustTime = savedTime;
    return {
      executed: true,
      reducedMotion: false,
      points: pointCount,
      moved: moved,
      finite: finite,
      passed: pointCount === (isTouchDevice ? 20 : 44) && moved && finite
    };
  };
  debugApi.testVerticalPhysics = function () {
    if (!gameStarted || !camera) return { executed: false, reason: "game-not-started" };
    const saved = {
      position: camera.position.clone(),
      velocity: playerVelocity.clone(),
      verticalVelocity: verticalVelocity,
      jumpHeight: jumpHeight,
      jumpRequested: jumpRequested,
      pointerLocked: pointerLocked,
      pauseHidden: pauseLayer.hidden,
      keys: Object.assign({}, keys)
    };
    Object.keys(keys).forEach(function (code) { keys[code] = false; });
    playerVelocity.set(0, 0, 0);
    verticalVelocity = 0;
    jumpHeight = 0;
    jumpRequested = false;
    camera.position.y = PLAYER_STANDING_HEIGHT;
    pointerLocked = true;
    pauseLayer.hidden = true;

    for (let frame = 0; frame < 60; frame++) updatePlayer(1 / 60);
    const idleHeight = camera.position.y;

    jumpRequested = true;
    let peakHeight = camera.position.y;
    for (let frame = 0; frame < 120; frame++) {
      updatePlayer(1 / 60);
      peakHeight = Math.max(peakHeight, camera.position.y);
    }
    const landingHeight = camera.position.y;
    const landed = Math.abs(landingHeight - PLAYER_STANDING_HEIGHT) <= .04 &&
      jumpHeight === 0 && verticalVelocity === 0;
    const finite = Number.isFinite(idleHeight) && Number.isFinite(peakHeight) &&
      Number.isFinite(landingHeight);

    camera.position.copy(saved.position);
    playerVelocity.copy(saved.velocity);
    verticalVelocity = saved.verticalVelocity;
    jumpHeight = saved.jumpHeight;
    jumpRequested = saved.jumpRequested;
    pointerLocked = saved.pointerLocked;
    pauseLayer.hidden = saved.pauseHidden;
    Object.keys(keys).forEach(function (code) { delete keys[code]; });
    Object.assign(keys, saved.keys);

    return {
      executed: true,
      finite: finite,
      idleHeight: idleHeight,
      peakHeight: peakHeight,
      landingHeight: landingHeight,
      jumpApexAboveGround: peakHeight - PLAYER_STANDING_HEIGHT,
      landed: landed,
      passed: finite && Math.abs(idleHeight - PLAYER_STANDING_HEIGHT) <= .025 &&
        peakHeight > PLAYER_STANDING_HEIGHT + .45 && landed
    };
  };
  debugApi.testCollision = function (x, z) {
    return playerCollides(Number(x), Number(z));
  };
  debugApi.getInputState = function () {
    return {
      isTouchDevice: isTouchDevice,
      pressed: {
        KeyW: Boolean(keys.KeyW),
        KeyA: Boolean(keys.KeyA),
        KeyS: Boolean(keys.KeyS),
        KeyD: Boolean(keys.KeyD),
        ShiftLeft: Boolean(keys.ShiftLeft)
      },
      activeTouchPointers: activeTouchPointers.size,
      camera: camera ? {
        x: Number(camera.position.x.toFixed(3)),
        y: Number(camera.position.y.toFixed(3)),
        z: Number(camera.position.z.toFixed(3))
      } : null,
      gameStarted: gameStarted,
      pauseHidden: pauseLayer.hidden
    };
  };
  debugApi.testVisibilityLifecycle = async function () {
    if (!gameStarted || !renderer || !clock || renderer.xr.isPresenting) {
      return { executed: false, reason: "visibility-test-not-available" };
    }
    const timerWasPaused = sessionTimerPaused;
    handleDocumentVisibilityChange(true);
    const suspended = renderLoopSuspendedForVisibility && runtimeDiagnostics.renderLoopSuspended;
    const timerPausedWhileHidden = sessionTimerPaused;
    // Keep the hidden state across a browser frame, just as a real background
    // tab does, before requesting the render loop to resume.
    await new Promise(resolve => window.requestAnimationFrame(resolve));
    handleDocumentVisibilityChange(false);
    const resumed = !renderLoopSuspendedForVisibility && !runtimeDiagnostics.renderLoopSuspended;
    const timerRestored = sessionTimerPaused === timerWasPaused;
    const frameBeforeResume = runtimeDiagnostics.frameCount;
    // A real tab visibility change spans browser frames. Wait across two RAF
    // boundaries so the test verifies the WebGL loop restarts, not just its flags.
    await new Promise(resolve => window.requestAnimationFrame(() =>
      window.requestAnimationFrame(resolve)));
    const renderResumed = runtimeDiagnostics.frameCount > frameBeforeResume;
    return {
      executed: true,
      suspended: suspended,
      timerPausedWhileHidden: timerPausedWhileHidden,
      resumed: resumed,
      timerRestored: timerRestored,
      renderResumed: renderResumed,
      passed: suspended && timerPausedWhileHidden && resumed && timerRestored && renderResumed
    };
  };
  debugApi.testShadowFollow = function () {
    if (!gameStarted || !camera || !storeKeyLight) {
      return { executed: false, reason: "shadow-rig-not-ready" };
    }
    const savedPosition = camera.position.clone();
    const startingSection = Math.round(savedPosition.z / SEGMENT_LENGTH);
    camera.position.z = savedPosition.z - SEGMENT_LENGTH * 2.25;
    updateStreaming();
    const movedSection = Math.round(camera.position.z / SEGMENT_LENGTH);
    const expectedTarget = new THREE.Vector3(camera.position.x, 0, camera.position.z - 3.5);
    const expectedOffset = new THREE.Vector3(-4.5, 7.5, 4);
    const targetError = storeKeyLight.target.position.distanceTo(expectedTarget);
    const lightOffsetError = storeKeyLight.position.clone().sub(storeKeyLight.target.position).distanceTo(expectedOffset);
    camera.position.copy(savedPosition);
    updateStreaming();
    const restoredTarget = new THREE.Vector3(camera.position.x, 0, camera.position.z - 3.5);
    const restoreError = storeKeyLight.target.position.distanceTo(restoredTarget);
    return {
      executed: true,
      startingSection: startingSection,
      movedSection: movedSection,
      targetError: Number(targetError.toFixed(5)),
      lightOffsetError: Number(lightOffsetError.toFixed(5)),
      restoreError: Number(restoreError.toFixed(5)),
      passed: movedSection !== startingSection && targetError < .001 && lightOffsetError < .001 && restoreError < .001
    };
  };
  debugApi.movePlayer = function (code, seconds) {
    const allowed = ["KeyW", "KeyA", "KeyS", "KeyD"].includes(code);
    const before = {
      gameStarted: gameStarted,
      allowedKey: allowed,
      tapeHidden: tapeModal ? tapeModal.hidden : null,
      activeInfo: activeInfo,
      pauseHidden: pauseLayer ? pauseLayer.hidden : null,
      pointerLocked: pointerLocked,
      isTouchDevice: isTouchDevice,
      camera: camera ? [camera.position.x, camera.position.y, camera.position.z] : null,
      yaw: yaw,
      pitch: pitch
    };
    if (!gameStarted || !allowed) return { executed: false, before: before, reason: "game-not-started-or-invalid-key" };
    const previousKey = keys[code];
    const previousPointer = pointerLocked;
    const previousPauseState = pauseLayer.hidden;
    playerVelocity.set(0, 0, 0);
    keys[code] = true;
    pointerLocked = true;
    pauseLayer.hidden = true;
    const step = THREE.MathUtils.clamp(Number(seconds) || .45, .05, .75);
    const frameCount = Math.max(1, Math.ceil(step * 60));
    const frameDelta = step / frameCount;
    const inputState = {
      inVR: renderer.xr.isPresenting,
      forward: Number(Boolean(keys.KeyW || keys.ArrowUp)) - Number(Boolean(keys.KeyS || keys.ArrowDown)),
      strafe: Number(Boolean(keys.KeyD || keys.ArrowRight)) - Number(Boolean(keys.KeyA || keys.ArrowLeft)),
      pointerLockedDuringProbe: pointerLocked,
      pauseHiddenDuringProbe: pauseLayer.hidden,
      cameraStart: [camera.position.x, camera.position.y, camera.position.z],
      collisionSweep: [-1, -.75, -.5, -.35, -.2, -.1, -.05, 0].map(function (offset) {
        return { offset: offset, blocked: playerCollides(camera.position.x, camera.position.z + offset) };
      })
    };
    for (let frame = 0; frame < frameCount; frame++) updatePlayer(frameDelta);
    keys[code] = previousKey;
    pointerLocked = previousPointer;
    pauseLayer.hidden = previousPauseState;
    return {
      executed: true,
      step: step,
      frameCount: frameCount,
      frameDelta: frameDelta,
      before: before,
      inputState: inputState,
      after: getRuntimeSnapshot(),
      velocity: [playerVelocity.x, playerVelocity.y, playerVelocity.z],
      yaw: yaw,
      pitch: pitch,
      collisionAhead: playerCollides(camera.position.x, camera.position.z - .5),
      collisionBehind: playerCollides(camera.position.x, camera.position.z + .5)
    };
  };
  debugApi.openFirstRecord = function () {
    if (!gameStarted || !camera || tapeModal.hidden === false) return false;
    if(tapeFocus&&matchesBrowseSelection(tapeFocus)){openTape(tapeFocus);return tapeFocus.movie.title;}
    let selected = null;
    let bestScore = Infinity;
    allTapes.forEach(function (record) {
      if (!matchesBrowseSelection(record)) return;
      const worldZ = record.segment.position.z + record.localZ;
      const score = Math.abs(worldZ - camera.position.z) + Math.abs(record.localX - camera.position.x) * .65;
      if (score < bestScore) {
        bestScore = score;
        selected = record;
      }
    });
    if (!selected) return false;
    openTape(selected);
    return selected.movie.title;
  };
}
Object.defineProperty(window, "__MIDNIGHT_DEBUG__", {
  configurable: false,
  enumerable: false,
  writable: false,
  value: Object.freeze(debugApi)
});
const canvas = document.getElementById("world");
const entryGate = document.getElementById("entryGate");
const hud = document.getElementById("hud");
const pauseLayer = document.getElementById("pauseLayer");
const resumeBtn = document.getElementById("resumeBtn");
const tapeModal = document.getElementById("tapeModal");
const focusPrompt = document.getElementById("focusPrompt");
const focusRecordTitle = document.getElementById("focusRecordTitle");
const focusRecordArtist = document.getElementById("focusRecordArtist");
const focusPromptAction = document.getElementById("focusPromptAction");
const browseCount = document.getElementById("browseCount");
const discoverButton = document.getElementById("discoverButton");
const discoverPanel = document.getElementById("discoverPanel");
const discoverSearch = document.getElementById("discoverSearch");
const discoverRack = document.getElementById("discoverRack");
const discoverSort = document.getElementById("discoverSort");
const discoverResults = document.getElementById("discoverResults");
const discoverResultCount = document.getElementById("discoverResultCount");
const touchBrowsePrevious = document.getElementById("touchBrowsePrevious");
const touchBrowseNext = document.getElementById("touchBrowseNext");
const crosshair = document.getElementById("crosshair");
const interactionHint = document.getElementById("interactionHint");
const toast = document.getElementById("toast");
const survivalToggle = document.getElementById("survivalToggle");
const anomalyCounter = document.getElementById("anomalyCounter");
const touchControls = document.getElementById("touchControls");
const gpuFallback = document.getElementById("gpuFallback");
const visualFallback = document.getElementById("visualFallback");
let visualFallbackActive = false;
let noDrawCallFrames = 0;
let stableDrawFrames = 0;

function showStartupError(error) {
  runtimeDiagnostics.lastError = error && error.message ? String(error.message) : String(error || "Unknown startup error");
  runtimeDiagnostics.ready = false;
  console.error("Midnight Records could not initialize:", error);
  try {
    if (renderer && typeof renderer.setAnimationLoop === "function") renderer.setAnimationLoop(null);
  } catch (stopError) {
    console.warn("Could not stop the render loop cleanly:", stopError);
  }
  if (entryGate) entryGate.hidden = true;
  if (hud) hud.hidden = true;
  if (visualFallback) {
    try { drawVisualFallback(); } catch (fallbackError) { console.warn("Visual backup could not be painted:", fallbackError); }
    visualFallback.hidden = false;
    visualFallbackActive = true;
  }
  if (gpuFallback) {
    gpuFallback.hidden = false;
    const heading = gpuFallback.querySelector("h2");
    const message = gpuFallback.querySelector("p");
    if (heading) heading.textContent = "THE SHOP COULD NOT START.";
    if (message) message.textContent = "The 3D shop could not be initialized. Reload the page. If the problem persists, try an up-to-date browser with WebGL enabled and allow access to the 3D engine CDN.";
  }
}

let recordLibrary = [
  { title:"ABBEY ROAD", artist:"THE BEATLES", year:1969, genre:"ROCK / ALT", label:"APPLE RECORDS", sideA:"COME TOGETHER · SOMETHING · MAXWELL'S SILVER HAMMER · OH! DARLING", sideB:"OCTOPUS'S GARDEN · I WANT YOU · HERE COMES THE SUN · BECAUSE", overview:"The Beatles' final recorded studio album is built around a carefully sequenced first side and an extended medley on the second." },
  { title:"BADUIZM", artist:"ERYKAH BADU", year:1997, genre:"SOUL / JAZZ", label:"KEDAR RECORDS", sideA:"RIMSHOT · ON & ON · APPLE TREE · OTHERSIDE OF THE GAME", sideB:"CERTAINLY · 4 LEAF CLOVER · NO LOVE · TYRONE", overview:"A landmark neo-soul debut pairing warm live instrumentation, jazz phrasing and Erykah Badu's unmistakable voice." },
  { title:"BACK TO BLACK", artist:"AMY WINEHOUSE", year:2006, genre:"SOUL / POP", label:"ISLAND RECORDS", sideA:"REHAB · YOU KNOW I'M NO GOOD · ME & MR JONES", sideB:"BACK TO BLACK · LOVE IS A LOSING GAME · TEARS DRY ON THEIR OWN", overview:"A modern soul record shaped by classic girl-group arrangements, deep rhythm sections and candid songwriting." },
  { title:"BLONDE", artist:"FRANK OCEAN", year:2016, genre:"R&B / SOUL", label:"BOYS DON'T CRY", sideA:"NIKES · IVY · PINK + WHITE · BE YOURSELF", sideB:"SELF CONTROL · WHITE FERRARI · SEIGFRIED · GODSPEED", overview:"An intimate, impressionistic collection that moves between acoustic textures, electronic fragments and layered vocals." },
  { title:"BLUE LINES", artist:"MASSIVE ATTACK", year:1991, genre:"ELECTRONIC", label:"WILD BUNCH / VIRGIN", sideA:"SAFE FROM HARM · ONE LOVE · BLUE LINES", sideB:"BE THANKFUL FOR WHAT YOU'VE GOT · FIVE MAN ARMY · UNFINISHED SYMPATHY", overview:"A foundational Bristol sound: dub bass, hip-hop rhythms, soul samples and spacious electronic production." },
  { title:"BLUE TRAIN", artist:"JOHN COLTRANE", year:1957, genre:"JAZZ", label:"BLUE NOTE", sideA:"BLUE TRAIN · MOMENT'S NOTICE", sideB:"LOCOMOTION · I'M OLD FASHIONED · LAZY BIRD", overview:"A hard-bop session led by Coltrane's tenor saxophone, with a celebrated front line and a propulsive rhythm section." },
  { title:"BORN TO DIE", artist:"LANA DEL REY", year:2012, genre:"POP", label:"INTERSCOPE / POLYDOR", sideA:"BORN TO DIE · OFF TO THE RACES · BLUE JEANS · RECORDS GAMES", sideB:"DIET MOUNTAIN DEW · NATIONAL ANTHEM · SUMMERTIME SADNESS", overview:"Cinematic pop built from orchestral arrangements, hip-hop-influenced production and nostalgic Americana." },
  { title:"CHANNEL ORANGE", artist:"FRANK OCEAN", year:2012, genre:"R&B / SOUL", label:"DEF JAM", sideA:"THINKIN BOUT YOU · SWEET LIFE · SUPER RICH KIDS", sideB:"PINK MATTER · PYRAMIDS · BAD RELIGION · FORREST GUMP", overview:"A richly detailed R&B album moving through soul, funk, psychedelia and stories of love, memory and class." },
  { title:"CTRL", artist:"SZA", year:2017, genre:"R&B / SOUL", label:"TOP DAWG / RCA", sideA:"SUPERMODEL · LOVE GALORE · DREW BARRYMORE", sideB:"THE WEEKEND · BROKEN CLOCKS · GARDEN · 20 SOMETHING", overview:"Confessional alternative R&B with loose grooves, diaristic lyrics and an intimate, conversational vocal style." },
  { title:"DISCOVERY", artist:"DAFT PUNK", year:2001, genre:"ELECTRONIC", label:"VIRGIN RECORDS", sideA:"ONE MORE TIME · AERODYNAMIC · DIGITAL LOVE · HARDER BETTER FASTER STRONGER", sideB:"FACE TO FACE · TOO LONG · VERIDIS QUO · SHORT CIRCUIT", overview:"A bright, sample-rich electronic record that connects house music, disco, soft rock and French pop." },
  { title:"DOOLITTLE", artist:"PIXIES", year:1989, genre:"ROCK / ALT", label:"4AD", sideA:"DEBASER · TAME · WAVE OF MUTILATION · HERE COMES YOUR MAN", sideB:"MONKEY GONE TO HEAVEN · GOUge AWAY · LA LA LOVE YOU", overview:"A sharp, dynamic alternative-rock album known for its surreal imagery, abrupt quiet-loud shifts and concise songs." },
  { title:"DUMMY", artist:"PORTISHEAD", year:1994, genre:"ELECTRONIC", label:"GO! BEAT", sideA:"MYSTERONS · SOUR TIMES · STRANGERS · IT COULD BE SWEET", sideB:"WANDERING STAR · NUMB · ROADS · GLORY BOX", overview:"Dusty samples, cinematic strings and haunting vocals define this essential trip-hop debut." },
  { title:"ENDTRODUCING.....", artist:"DJ SHADOW", year:1996, genre:"ELECTRONIC / HIP-HOP", label:"MO' WAX", sideA:"BUILDING STEAM WITH A GRAIN OF SALT · THE NUMBER SONG", sideB:"MIDNIGHT IN A PERFECT WORLD · STEM / LONG STEM · WHAT DOES YOUR SOUL LOOK LIKE", overview:"An instrumental hip-hop landmark assembled from an extraordinary palette of record samples." },
  { title:"ENTER THE WU-TANG", artist:"WU-TANG CLAN", year:1993, genre:"HIP-HOP", label:"LOUD / RCA", sideA:"BRING DA RUCKUS · SHAME ON A N**** · CLAN IN DA FRONT", sideB:"C.R.E.A.M. · METHOD MAN · PROTECT YA NECK · TEARZ", overview:"A raw, influential group debut built on dusty soul samples, stark beats and a distinctive collective identity." },
  { title:"GRACE", artist:"JEFF BUCKLEY", year:1994, genre:"ROCK / ALT", label:"COLUMBIA", sideA:"MOJO PIN · GRACE · LAST GOODBYE · LILAC WINE", sideB:"SO REAL · HALLELUJAH · LOVER, YOU SHOULD'VE COME OVER", overview:"A dramatic, expressive debut balancing guitar-driven rock, folk influences and Buckley's extraordinary vocal range." },
  { title:"HOUNDS OF LOVE", artist:"KATE BUSH", year:1985, genre:"POP / ART POP", label:"EMI", sideA:"RUNNING UP THAT HILL · HOUNDS OF LOVE · THE BIG SKY", sideB:"AND DREAM OF SHEEP · UNDER ICE · WAKING THE WITCH · JIG OF LIFE", overview:"A meticulously produced art-pop record whose second side forms the atmospheric song cycle The Ninth Wave." },
  { title:"HOMEWORK", artist:"DAFT PUNK", year:1997, genre:"ELECTRONIC", label:"VIRGIN RECORDS", sideA:"DA FUNK · AROUND THE WORLD · REVOLUTION 909", sideB:"BURNIN' · ROLLIN' & SCRATCHIN' · ALIVE · FUNKY", overview:"A raw, club-focused debut that helped bring French house to a worldwide audience." },
  { title:"ILLMATIC", artist:"NAS", year:1994, genre:"HIP-HOP", label:"COLUMBIA", sideA:"GENESIS · N.Y. STATE OF MIND · LIFE'S A B**** · THE WORLD IS YOURS", sideB:"HALFTIME · MEMORY LANE · ONE LOVE · IT AIN'T HARD TO TELL", overview:"A concise New York hip-hop classic, praised for its vivid writing and carefully chosen production." },
  { title:"IN RAINBOWS", artist:"RADIOHEAD", year:2007, genre:"ROCK / ALT", label:"XL RECORDINGS", sideA:"15 STEP · BODYSNATCHERS · NUDE · WEIRD FISHES / ARPEGGI", sideB:"ALL I NEED · FAUST ARP · RECKONER · HOUSE OF CARDS", overview:"An intimate, rhythmically intricate Radiohead album with warm analogue textures and precise arrangements." },
  { title:"IS THIS IT", artist:"THE STROKES", year:2001, genre:"ROCK / ALT", label:"RCA", sideA:"IS THIS IT · THE MODERN AGE · SOMEDAY · LAST NITE", sideB:"HARD TO EXPLAIN · NEW YORK CITY COPS · TAKE IT OR LEAVE IT", overview:"A lean, immediate guitar record whose clipped arrangements helped define the early-2000s New York rock revival." },
  { title:"KIND OF BLUE", artist:"MILES DAVIS", year:1959, genre:"JAZZ", label:"COLUMBIA", sideA:"SO WHAT · FREDDIE FREELOADER · BLUE IN GREEN", sideB:"ALL BLUES · FLAMENCO SKETCHES", overview:"A landmark modal-jazz session built around spacious improvisation and an exceptional ensemble." },
  { title:"LOVELESS", artist:"MY BLOODY VALENTINE", year:1991, genre:"ROCK / ALT", label:"CREATION RECORDS", sideA:"ONLY SHALLOW · LOOMER · TO HERE KNOWS WHEN · WHEN YOU SLEEP", sideB:"I ONLY SAID · COME IN ALONE · BLONDE REDHEAD · SOON", overview:"A dense, enveloping shoegaze record built from layered guitars, unusual textures and submerged vocals." },
  { title:"MEZZANINE", artist:"MASSIVE ATTACK", year:1998, genre:"ELECTRONIC", label:"VIRGIN RECORDS", sideA:"ANGEL · RISINGSon · TEARDROP · INERTIA CREEPS", sideB:"EXCHANGE · DISSOLVED GIRL · MAN NEXT DOOR · GROUP FOUR", overview:"A dark, bass-heavy electronic album with a tense atmosphere and intricate production." },
  { title:"NEVERMIND", artist:"NIRVANA", year:1991, genre:"ROCK / ALT", label:"DGC", sideA:"SMELLS LIKE TEEN SPIRIT · IN BLOOM · COME AS YOU ARE · BREED", sideB:"LITHIUM · POLLY · DRAIN YOU · ON A PLAIN", overview:"A defining alternative-rock record combining abrasive guitars, memorable melodies and direct songwriting." },
  { title:"NEVER MIND THE BOLLOCKS", artist:"SEX PISTOLS", year:1977, genre:"ROCK / ALT", label:"VIRGIN RECORDS", sideA:"HOLIDAYS IN THE SUN · BODIES · NO FEELINGS · LIAR", sideB:"GOD SAVE THE QUEEN · PROBLEMS · ANARCHY IN THE U.K.", overview:"A confrontational British punk album whose stripped-down sound and sharp attitude became hugely influential." },
  { title:"OK COMPUTER", artist:"RADIOHEAD", year:1997, genre:"ROCK / ALT", label:"PARLOPHONE", sideA:"AIRBAG · PARANOID ANDROID · SUBTERRANEAN HOMESICK ALIEN", sideB:"KARMA POLICE · NO SURPRISES · LUCKY · THE TOURIST", overview:"An expansive alternative-rock album exploring alienation, technology and unease through inventive arrangements." },
  { title:"PURPLE RAIN", artist:"PRINCE AND THE REVOLUTION", year:1984, genre:"POP / SOUL", label:"WARNER BROS.", sideA:"LET'S GO CRAZY · TAKE ME WITH U · THE BEAUTIFUL ONES", sideB:"WHEN DOVES CRY · I WOULD DIE 4 U · PURPLE RAIN", overview:"A genre-blending record that moves between funk, rock, pop and soul with an unmistakable sense of drama." },
  { title:"RANDOM ACCESS MEMORIES", artist:"DAFT PUNK", year:2013, genre:"ELECTRONIC", label:"COLUMBIA", sideA:"GIVE LIFE BACK TO MUSIC · THE GAME OF LOVE · GIORGIO BY MORODER", sideB:"INSTANT CRUSH · GET LUCKY · CONTACT", overview:"A warm, meticulously recorded celebration of disco, funk and studio musicianship." },
  { title:"READY TO DIE", artist:"THE NOTORIOUS B.I.G.", year:1994, genre:"HIP-HOP", label:"BAD BOY RECORDS", sideA:"JUICY · BIG POPPA · WARNING · ONE MORE CHANCE", sideB:"GIMME THE LOOT · MACHINE GUN FUNK · EVERYDAY STRUGGLE", overview:"A landmark East Coast rap album noted for its narrative detail, humour and commanding delivery." },
  { title:"RUMOURS", artist:"FLEETWOOD MAC", year:1977, genre:"ROCK / ALT", label:"WARNER BROS.", sideA:"SECOND HAND NEWS · DREAMS · NEVER GOING BACK AGAIN · DON'T STOP", sideB:"GO YOUR OWN WAY · THE CHAIN · YOU MAKE LOVING FUN", overview:"A meticulously crafted pop-rock record whose interlocking harmonies and personal songwriting have endured." },
  { title:"SONGS IN THE KEY OF LIFE", artist:"STEVIE WONDER", year:1976, genre:"SOUL / JAZZ", label:"TAMLA", sideA:"LOVE'S IN NEED OF LOVE TODAY · HAVE A TALK WITH GOD · VILLAGE GHETTO LAND", sideB:"SIR DUKE · I WISH · PASTIME PARADISE · AS", overview:"An expansive soul masterpiece spanning funk, jazz, pop and social commentary." },
  { title:"SOS", artist:"SZA", year:2022, genre:"R&B / SOUL", label:"TOP DAWG / RCA", sideA:"SOS · KILL BILL · SEEK & DESTROY · LOW", sideB:"SNOOZE · NOTICE ME · GONE GIRL · GOOD DAYS", overview:"A broad, emotionally candid R&B set moving between acoustic songwriting, pop and alternative production." },
  { title:"THE BENDS", artist:"RADIOHEAD", year:1995, genre:"ROCK / ALT", label:"PARLOPHONE", sideA:"PLANET TELEX · THE BENDS · HIGH AND DRY · FAKE PLASTIC TREES", sideB:"JUST · MY IRON LUNG · STREET SPIRIT (FADE OUT)", overview:"A guitar-led record that combines melodic songwriting with increasingly expansive arrangements." },
  { title:"THE BLUEPRINT", artist:"JAY-Z", year:2001, genre:"HIP-HOP", label:"ROC-A-FELLA", sideA:"THE RULER'S BACK · TAKEOVER · IZzo (H.O.V.A.) · GIRLS, GIRLS, GIRLS", sideB:"JIGGA THAT N***A · SONG CRY · RENEGade · NEVER CHANGE", overview:"A pivotal hip-hop album shaped by soulful sample-based production and Jay-Z's confident lyricism." },
  { title:"THE CHRONIC", artist:"DR. DRE", year:1992, genre:"HIP-HOP", label:"DEATH ROW", sideA:"THE CHRONIC (INTRO) · FUCK WIT DRE DAY · LET ME RIDE", sideB:"NUTHIN' BUT A 'G' THANG · DEEP COVER · LIL' GHETTO BOY", overview:"A defining West Coast hip-hop record, introducing a polished, funk-infused production sound." },
  { title:"THE COLLEGE DROPOUT", artist:"KANYE WEST", year:2004, genre:"HIP-HOP", label:"ROC-A-FELLA", sideA:"WE DON'T CARE · ALL FALLS DOWN · JESUS WALKS · THROUGH THE WIRE", sideB:"SLOW JAMZ · SPACESHIP · NEVER LET ME DOWN · LAST CALL", overview:"A sample-rich debut that brought soul, humour and self-reflection into mainstream rap." },
  { title:"THE DARK SIDE OF THE MOON", artist:"PINK FLOYD", year:1973, genre:"ROCK / ALT", label:"HARVEST", sideA:"SPEAK TO ME · BREATHE · ON THE RUN · TIME · THE GREAT GIG IN THE SKY", sideB:"MONEY · US AND THEM · ANY COLOUR YOU LIKE · BRAIN DAMAGE · ECLIPSE", overview:"A continuous studio work exploring time, money, conflict and the human condition through ambitious sound design." },
  { title:"THE LOW END THEORY", artist:"A TRIBE CALLED QUEST", year:1991, genre:"HIP-HOP", label:"JIVE", sideA:"EXCURSIONS · SCENARIO · CHECK THE RHIME · JAZZ (WE'VE GOT)", sideB:"BUGGIN' OUT · VIBES AND STUFF · WHAT?", overview:"A warm, bass-led hip-hop record drawing heavily on jazz and understated rhythmic interplay." },
  { title:"THE MISEDUCATION OF LAURYN HILL", artist:"LAURYN HILL", year:1998, genre:"SOUL / HIP-HOP", label:"RUFFHOUSE / COLUMBIA", sideA:"INTRO · LOST ONES · EX-FACTOR · TO ZION · DOO WOP (THAT THING)", sideB:"EVERYTHING IS EVERYTHING · NOTHING EVEN MATTERS · TELL HIM", overview:"A deeply personal album merging hip-hop, soul and R&B with exceptional vocal performances and songwriting." },
  { title:"THE QUEEN IS DEAD", artist:"THE SMITHS", year:1986, genre:"ROCK / ALT", label:"ROUGH TRADE", sideA:"THE QUEEN IS DEAD · FRANKLY, MR. SHANKLY · I KNOW IT'S OVER", sideB:"CEMETERY GATES · BIGMOUTH STRIKES AGAIN · THERE IS A LIGHT", overview:"A defining British alternative album, pairing sharp guitar arrangements with literate, darkly comic songwriting." },
  { title:"THE RISE AND FALL OF ZIGGY STARDUST", artist:"DAVID BOWIE", year:1972, genre:"ROCK / ALT", label:"RCA", sideA:"FIVE YEARS · SOUL LOVE · MOONAGE DAYDREAM · STARMAN", sideB:"ZIGGY STARDUST · SUFFRAGETTE CITY · ROCK 'N' ROLL SUICIDE", overview:"A theatrical concept album that follows Bowie's fictional rock-star persona through a vivid glam-rock narrative." },
  { title:"THE VELVET UNDERGROUND & NICO", artist:"THE VELVET UNDERGROUND", year:1967, genre:"ROCK / ALT", label:"VERVE", sideA:"SUNDAY MORNING · I'M WAITING FOR THE MAN · FEMME FATALE", sideB:"HEROIN · THERE SHE GOES AGAIN · VENUS IN FURS · ALL TOMORROW'S PARTIES", overview:"A radically influential debut combining avant-garde experimentation, noise, drone and concise pop songwriting." },
  { title:"THRILLER", artist:"MICHAEL JACKSON", year:1982, genre:"POP / SOUL", label:"EPIC RECORDS", sideA:"Wanna Be Startin' Somethin' · Baby Be Mine · The Girl Is Mine · Thriller", sideB:"Beat It · Billie Jean · Human Nature · P.Y.T. · The Lady in My Life", overview:"A landmark pop album balancing dance-floor production, soul, rock guitar and meticulous studio craft." },
  { title:"TO PIMP A BUTTERFLY", artist:"KENDRICK LAMAR", year:2015, genre:"HIP-HOP", label:"TOP DAWG / AFTERMATH", sideA:"WESLEY'S THEORY · FOR FREE? · KING KUNTA · INSTITUTIONALIZED", sideB:"ALRIGHT · MOMMA · HOOD POLITICS · THE BLACKER THE BERRY · I", overview:"An ambitious, jazz-inflected hip-hop album examining identity, fame, community and American history." },
  { title:"UNKNOWN PLEASURES", artist:"JOY DIVISION", year:1979, genre:"ROCK / ALT", label:"FACTORY RECORDS", sideA:"DISORDER · DAY OF THE LORDS · CANDIDATE · INSIGHT", sideB:"NEW DAWN FADES · SHE'S LOST CONTROL · SHADOWPLAY · I REMEMBER NOTHING", overview:"A stark post-punk debut defined by atmospheric production, driving bass and tense, restrained performances." },
  { title:"VOODOO", artist:"D'ANGELO", year:2000, genre:"SOUL / JAZZ", label:"VIRGIN RECORDS", sideA:"PLAYA PLAYA · DEVIL'S PIE · LEFT & RIGHT · THE LINE", sideB:"SPANISH JOINT · CHICKEN GREASE · UNTITLED (HOW DOES IT FEEL) · AFRICA", overview:"A richly layered neo-soul record with loose live grooves, deep bass and intricate vocal arrangements." },
  { title:"WHAT'S GOING ON", artist:"MARVIN GAYE", year:1971, genre:"SOUL / JAZZ", label:"TAMLA", sideA:"WHAT'S GOING ON · WHAT'S HAPPENING BROTHER · FLYIN' HIGH", sideB:"SAVE THE CHILDREN · MERCY MERCY ME · INNER CITY BLUES", overview:"A cohesive soul suite addressing social change, compassion and the tensions of modern life." },
  { title:"808S & HEARTBREAK", artist:"KANYE WEST", year:2008, genre:"HIP-HOP / ELECTRONIC", label:"ROC-A-FELLA", sideA:"SAY YOU WILL · WELCOME TO HEARTBREAK · HEARTLESS · AMAZING", sideB:"LOVE LOCKDOWN · PARANOID · STREET LIGHTS · SEE YOU IN MY NIGHTMARES", overview:"A stark, electronic-leaning album built around drum machines, Auto-Tune and emotionally direct songwriting." }
];

function prepareRecordLibrary(records) {
  records.forEach(function (record, index) {
    record.format = record.format || "12-INCH LP · 33⅓ RPM";
    record.code = record.code || "MR-" + String(index + 1).padStart(3, "0");
    record.catalogueStatus = record.catalogueStatus || "BROWSE COPY · SAMPLE CATALOGUE";
    record.coverUrl = record.coverUrl || "";
    record.posterUrl = record.posterUrl || record.coverUrl;
    record.coverPosition = record.coverPosition || "center center";
    if (typeof record.staffPick !== "boolean") {
      record.staffPick = [0, 5, 10, 20, 36, 44].indexOf(index) !== -1;
    }
    record.rating = record.rating || (record.staffPick ? "STAFF PICK" : "33⅓ RPM");
  });
  return records;
}
prepareRecordLibrary(recordLibrary);

const catalogueRackGenres = Object.freeze({
  "rock-indie": "ROCK / ALT",
  "hip-hop-rap": "HIP-HOP",
  "rnb-soul": "R&B / SOUL",
  "jazz-blues": "JAZZ / BLUES",
  "electronic-dance": "ELECTRONIC",
  "pop-new-wave": "POP",
  "reggae-dub": "REGGAE / DUB",
  "soundtracks-experimental": "SOUNDTRACKS"
});
const rackAccentPalette = [
  "#c58d66", "#ad6d63", "#a58b68", "#7d9aab",
  "#8b91b6", "#c5a45f", "#809b79", "#a18aaf"
];
const fallbackPhysicalRacks = [
  { id: "rock-indie", label: "ROCK / INDIE / PUNK", shortLabel: "ROCK", order: 1 },
  { id: "hip-hop-rap", label: "HIP-HOP / RAP", shortLabel: "HIP-HOP", order: 2 },
  { id: "rnb-soul", label: "R&B / SOUL", shortLabel: "R&B / SOUL", order: 3 },
  { id: "jazz-blues", label: "JAZZ / BLUES", shortLabel: "JAZZ", order: 4 },
  { id: "electronic-dance", label: "ELECTRONIC / HOUSE / TECHNO", shortLabel: "ELECTRONIC", order: 5 },
  { id: "pop-new-wave", label: "POP / NEW WAVE", shortLabel: "POP", order: 6 },
  { id: "reggae-dub", label: "REGGAE / DUB", shortLabel: "REGGAE", order: 7 },
  { id: "soundtracks-experimental", label: "SOUNDTRACKS / EXPERIMENTAL", shortLabel: "SOUNDTRACKS", order: 8 }
];
let physicalRackDefinitions = fallbackPhysicalRacks.map(function (rack, index) {
  return Object.assign({}, rack, { accent: rackAccentPalette[index] });
});

function inferLegacyRackId(record) {
  if (record && record.rackId && catalogueRackGenres[record.rackId]) return record.rackId;
  const text = [
    record && record.genre,
    record && record.title,
    record && record.artist,
    ...(record && Array.isArray(record.genres) ? record.genres : [])
  ].filter(Boolean).join(" ").toLowerCase();
  if (/hip.?hop|rap|trap|drill|boom bap/.test(text)) return "hip-hop-rap";
  if (/reggae|dub|dancehall|ska|rocksteady/.test(text)) return "reggae-dub";
  if (/soundtrack|film score|original score|library music|spoken word/.test(text)) return "soundtracks-experimental";
  if (/jazz|blues|bebop|hard bop|fusion/.test(text)) return "jazz-blues";
  if (/r&b|rnb|soul|neo.?soul|funk|quiet storm/.test(text)) return "rnb-soul";
  if (/electronic|electronica|house|techno|ambient|trip hop|breakbeat|disco/.test(text)) return "electronic-dance";
  if (/pop|new wave|synth/.test(text)) return "pop-new-wave";
  return "rock-indie";
}

async function loadSourcedCatalogue() {
  try {
    const [response, rackResponse] = await Promise.all([
      fetch(new URL("./data/catalog.json", import.meta.url), {
        cache: "no-cache",
        signal: AbortSignal.timeout(8000)
      }),
      fetch(new URL("./data/genre-racks.json", import.meta.url), {
        cache: "no-cache",
        signal: AbortSignal.timeout(8000)
      })
    ]);
    if (!response.ok) throw new Error("Catalogue snapshot returned HTTP " + response.status);
    if (!rackResponse.ok) throw new Error("Rack taxonomy returned HTTP " + rackResponse.status);
    const snapshot = await response.json();
    const rackTaxonomy = await rackResponse.json();
    if (!Array.isArray(snapshot) || snapshot.length !== 48) {
      throw new Error("Expected the validated 48-album catalogue snapshot.");
    }
    if (!rackTaxonomy || !Array.isArray(rackTaxonomy.racks) || rackTaxonomy.racks.length !== 8) {
      throw new Error("Expected exactly eight physical rack definitions.");
    }
    const rackIds = new Set(rackTaxonomy.racks.map(function (rack) { return rack.id; }));
    if (rackIds.size !== 8 || rackTaxonomy.racks.some(function (rack) {
      return !rack.id || !rack.label || !rack.shortLabel || !Array.isArray(rack.match);
    })) {
      throw new Error("The physical rack taxonomy contains duplicate or incomplete entries.");
    }
    physicalRackDefinitions = rackTaxonomy.racks.slice().sort(function (a, b) {
      return a.order - b.order;
    }).map(function (rack, index) {
      return Object.assign({}, rack, { accent: rackAccentPalette[index] });
    });
    const seen = new Set();
    const records = snapshot.map(function (item, index) {
      if (!item || !/^[a-f0-9-]{36}$/i.test(item.releaseGroupMbid || "") ||
          !item.title || !item.artist || !catalogueRackGenres[item.rackId] || !rackIds.has(item.rackId)) {
        throw new Error("Invalid sourced catalogue record at index " + index);
      }
      if (seen.has(item.releaseGroupMbid)) throw new Error("Duplicate release-group MBID " + item.releaseGroupMbid);
      seen.add(item.releaseGroupMbid);
      const artwork = item.artwork || {};
      const sourceGenres = Array.isArray(item.genres) ? item.genres : [];
      const tracks = Array.isArray(item.tracklist) ? item.tracklist : [];
      const tracksForSide = function (side) {
        return tracks.filter(function (track) {
          const trackSide = String(track.side || track.position || "").trim().toUpperCase();
          return trackSide === side || trackSide.startsWith(side + "-");
        }).map(function (track) { return track.title; }).filter(Boolean).join(" · ");
      };
      const usableCover = artwork.status === "available" ?
        (artwork.thumbnail500 || artwork.thumbnail250 || "") : "";
      return {
        title: String(item.title).trim(),
        artist: String(item.artist).trim(),
        year: item.year == null ? null : item.year,
        genre: catalogueRackGenres[item.rackId],
        label: item.label || "LABEL NOT LISTED",
        sideA: tracksForSide("A"),
        sideB: tracksForSide("B"),
        overview: sourceGenres.length ?
          "COMMUNITY STYLE TAGS · " + sourceGenres.slice(0, 6).join(" · ") +
            ". Pressing-specific details are not part of this release-group entry." :
          "No community style tags are recorded for this release group. Pressing-specific details are not verified.",
        format: "ALBUM RELEASE · PRESSING NOT SPECIFIED",
        code: "MB-" + item.releaseGroupMbid.slice(0, 8).toUpperCase(),
        catalogueStatus: "SOURCED CATALOGUE · NOT LIVE STOCK",
        coverUrl: usableCover,
        posterUrl: usableCover,
        coverPosition: "center center",
        staffPick: false,
        rating: "CATALOGUE ENTRY",
        releaseGroupMbid: item.releaseGroupMbid,
        rackId: item.rackId,
        genres: sourceGenres,
        artworkStatus: artwork.status || "missing",
        artworkRightsNote: artwork.rightsNote || "Artwork rights remain with their respective rightsholders.",
        artworkSourceReleaseUrl: artwork.sourceReleaseUrl || null,
        catalogueEntityUrl: item.source && item.source.entityUrl ? item.source.entityUrl : null,
        catalogueProvider: item.source && item.source.provider ? item.source.provider : "MusicBrainz"
      };
    });
    recordLibrary = prepareRecordLibrary(records);
    runtimeDiagnostics.catalogueSource = "MusicBrainz / Cover Art Archive";
    runtimeDiagnostics.catalogueRecords = recordLibrary.length;
    runtimeDiagnostics.physicalRackCount = physicalRackDefinitions.length;
    runtimeDiagnostics.catalogueArtworkAvailable = recordLibrary.filter(function (record) {
      return record.artworkStatus === "available" && Boolean(record.posterUrl);
    }).length;
    runtimeDiagnostics.catalogueArtworkMissing = recordLibrary.length - runtimeDiagnostics.catalogueArtworkAvailable;
    console.info("Midnight Records: sourced catalogue loaded.", {
      albums: runtimeDiagnostics.catalogueRecords,
      covers: runtimeDiagnostics.catalogueArtworkAvailable,
      missingCovers: runtimeDiagnostics.catalogueArtworkMissing
    });
    return true;
  } catch (error) {
    recordLibrary.forEach(function (record) {
      record.rackId = inferLegacyRackId(record);
    });
    runtimeDiagnostics.catalogueSource = "embedded fallback";
    runtimeDiagnostics.catalogueRecords = recordLibrary.length;
    runtimeDiagnostics.physicalRackCount = physicalRackDefinitions.length;
    console.warn("Midnight Records: sourced catalogue unavailable; embedded fallback retained.", error);
    return false;
  }
}

const palette = [
  ["#0e2930", "#d06a46", "#d3b88b"], ["#341c2c", "#b7474e", "#d7a76c"],
  ["#1e2b3c", "#65808a", "#d9c5a5"], ["#2b241f", "#a94d32", "#e0c88b"],
  ["#243321", "#a5a35b", "#d3bf8a"], ["#1a1b25", "#674c6c", "#d6c3a0"],
  ["#282020", "#b47a3e", "#e4d3b6"], ["#202e39", "#366f7a", "#d7d1b3"]
];
const posterTextures = [];
const posterCanvases = [];
const spineTextures = [];

// Geometry caches must exist before tapeBodyGeometry/tapeFrontGeometry are created below.
const boxGeometryCache = new Map();
const planeGeometryCache = new Map();
const cylinderGeometryCache = new Map();
const LP_JACKET_SIZE = .315;
const LP_JACKET_THICKNESS = .007;
const LP_STOCK_COPIES_PER_TITLE = 2;
const LP_STOCK_SLOT_PITCH = .347;
const LP_STOCK_START_Z = -1.906;
const tapeBodyGeometry = getBoxGeometry(LP_JACKET_SIZE, LP_JACKET_SIZE, LP_JACKET_THICKNESS);
const tapeFrontGeometry = getPlaneGeometry(.309, .309);
const tapeBodyMaterial = new THREE.MeshStandardMaterial({ color: 0x1b201d, roughness: .82, metalness: .025 });
const shelfLabelTextures = new Map();
const SEGMENT_LENGTH = 4.4;
const allTapes = [];
const tapeMeshes = [];
const tapeInstancedGroups = new Map();
const focusRaycaster = new THREE.Raycaster();
const focusNdc = new THREE.Vector2(0, 0);
const focusHits = [];
const playerWorldUp = new THREE.Vector3(0, 1, 0);
const moveDirection = new THREE.Vector3();
const moveRight = new THREE.Vector3();
const moveInput = new THREE.Vector3();
const moveTargetVelocity = new THREE.Vector3();
const wallPosterInstancedMeshes = [];
const anomalyMeshes = [];
const rackHeaderTextures = new Map();
let tapeBodyMesh = null;
let selectedTapeDisplay = null;
let selectedTapeFront = null;
let selectedTapeBack = null;
let selectedTapeSpine = null;
let selectedTapeDisc = null;
let selectedTapeDiscAnimation = null;
let selectedTapeDiscExtracted = false;
let selectedTapeDiscProgress = 0;
let selectedTapeAnimation = null;
const selectedTapeDiscHomePosition = new THREE.Vector3(.08, -.012, .006);
const selectedTapeDiscExtractedPosition = new THREE.Vector3(.31, -.018, .052);
const selectedTapeDiscHomeRotation = new THREE.Euler(0, 0, 0);
const selectedTapeDiscExtractedRotation = new THREE.Euler(.06, .18, -.045);
let selectedTapeRecord = null;
let selectedTapeIsFlipped = false;
let firstPersonHands = null, leftHandRig = null, rightHandRig = null;
let leftHandData = null, rightHandData = null, handGripProgress = 0;
let lastRackReturn = null;
let returnWatchdogTimer = null;
let selectedTapePoseWatchdogTimer = null;
let selectedTapeDiscWatchdogTimer = null;
const selectedTapeCarryOffset = new THREE.Vector3();
const selectedTapeCarryAppliedOffset = new THREE.Vector3();
const selectedTapeCarryTargetOffset = new THREE.Vector3();
const selectedTapeCarryLocalVelocity = new THREE.Vector3();
const selectedTapeCarryInverseCamera = new THREE.Quaternion();
const selectedTapeCarryRotation = new THREE.Quaternion();
const selectedTapeCarryAppliedRotation = new THREE.Quaternion();
const selectedTapeCarryInverseAppliedRotation = new THREE.Quaternion();
const selectedTapeCarryTargetRotation = new THREE.Quaternion();
const selectedTapeCarryIdentityRotation = new THREE.Quaternion();
const selectedTapeCarryTargetEuler = new THREE.Euler();
let selectedTapeCarryPreviousYaw = null;
let selectedTapeCarryPreviousPitch = null;
const handFocusWorld = new THREE.Vector3();
const handFocusLocal = new THREE.Vector3();
const rackMotionRecords = new Set();
let handTargetProgress = 0, handSwipeDirection = 0, handSwipeStartedAt = 0;
let handBrowseLockUntil = 0, handBrowseLockYaw = 0, handBrowseLockPitch = 0;
let discoverOpen = false, discoveryReturnFocus = null;
const anomalyFound = new Set();
const browseGenreOptions = [
  { label: "ROCK / ALT", pattern: /ROCK|ALT/ },
  { label: "HIP-HOP", pattern: /HIP-HOP/ },
  { label: "R&B / SOUL", pattern: /R&B|RNB|SOUL/ },
  { label: "JAZZ / BLUES", pattern: /JAZZ|BLUES/ },
  { label: "ELECTRONIC", pattern: /ELECTRONIC/ },
  { label: "POP", pattern: /POP/ },
  { label: "REGGAE / DUB", pattern: /REGGAE|DUB/ },
  { label: "SOUNDTRACKS", pattern: /SOUNDTRACK/ },
  { label: "ALL RECORDS", pattern: /.*/ }
];
const browseLetterOptions = ["A-B", "C-F", "G-L", "M-R", "S-Z", "ALL"];
let browseGenreIndex = browseGenreOptions.length - 1;
let browseLetterIndex = 5;
const vrJumpStates = new WeakMap();


const keys = Object.create(null);
const activeTouchPointers = new Map();
const activeTouchKeyCounts = new Map();
const isTouchDevice = window.matchMedia("(pointer: coarse)").matches;
const prefersReducedMotion = Boolean(
  window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
);

function releaseTouchKeyPointer(event) {
  const pointerId = Number.isFinite(event.pointerId) ? event.pointerId : -1;
  if (pointerId < 0 || !activeTouchPointers.has(pointerId)) return;
  const code = activeTouchPointers.get(pointerId);
  activeTouchPointers.delete(pointerId);
  const remaining = Math.max(0, (activeTouchKeyCounts.get(code) || 1) - 1);
  if (remaining > 0) activeTouchKeyCounts.set(code, remaining);
  else {
    activeTouchKeyCounts.delete(code);
    keys[code] = false;
    document.querySelectorAll('[data-key="' + code + '"]').forEach(function (button) {
      button.setAttribute("aria-pressed", "false");
    });
    if (code === "Space") jumpRequested = false;
  }
}

function clearTouchKeyPointers() {
  activeTouchPointers.clear();
  activeTouchKeyCounts.forEach(function (count, code) { keys[code] = false; });
  activeTouchKeyCounts.clear();
  document.querySelectorAll("#touchControls [data-key]").forEach(function (button) {
    button.setAttribute("aria-pressed", "false");
  });
  jumpRequested = false;
}

function releaseGameplayInputs() {
  clearTouchKeyPointers();
  Object.keys(keys).forEach(function (code) { keys[code] = false; });
  playerVelocity.set(0, 0, 0);
  jumpRequested = false;
  touchLook = null;
}
let renderer;
let pbrSurfaces = null;
let environmentRenderTarget = null;
const roundedBoxGeometryCache = new Map();
const sharedStoreMaterials = new Map();
const dividerTextureCache = new Map();
const scannedMaterialTargets = { wall: [], ceiling: [], paint: [], wood: [], steel: [], floor: [], tile: [] };

function getSharedStoreMaterial(key, factory) {
  if (!sharedStoreMaterials.has(key)) sharedStoreMaterials.set(key, factory());
  return sharedStoreMaterials.get(key);
}

function getBoxGeometry(width, height, depth) {
  const key = [width, height, depth].map(function (value) { return Number(value).toFixed(4); }).join("|");
  let geometry = boxGeometryCache.get(key);
  if (!geometry) {
    geometry = new THREE.BoxGeometry(width, height, depth);
    boxGeometryCache.set(key, geometry);
  }
  return geometry;
}

function getPlaneGeometry(width, height, widthSegments, heightSegments) {
  const key = [width, height, widthSegments || 1, heightSegments || 1].map(function (value) { return Number(value).toFixed(4); }).join("|");
  let geometry = planeGeometryCache.get(key);
  if (!geometry) {
    geometry = new THREE.PlaneGeometry(width, height, widthSegments || 1, heightSegments || 1);
    planeGeometryCache.set(key, geometry);
  }
  return geometry;
}

function getCylinderGeometry(radiusTop, radiusBottom, height, radialSegments, heightSegments, openEnded) {
  const key = [radiusTop, radiusBottom, height, radialSegments || 8, heightSegments || 1, Boolean(openEnded)].map(function (value) { return String(value); }).join("|");
  let geometry = cylinderGeometryCache.get(key);
  if (!geometry) {
    geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments || 8, heightSegments || 1, Boolean(openEnded));
    cylinderGeometryCache.set(key, geometry);
  }
  return geometry;
}

// Merge only static, opaque, single-material meshes. Transparent panes, lights,
// animated records, and any mesh requiring individual sorting remain independent.
function consolidateSegmentMeshes(group, shadowMaterials) {
  const batches = new Map();
  const retained = [];

  group.children.slice().forEach(function (child) {
    const material = child.material;
    const canBatch = child.isMesh &&
      !child.isInstancedMesh &&
      child.geometry &&
      material &&
      !Array.isArray(material) &&
      !material.transparent &&
      !material.transmission &&
      material.depthWrite !== false &&
      !child.userData.skipBatch;

    if (!canBatch) {
      retained.push(child);
      return;
    }

    const signature = [
      material.uuid,
      child.castShadow ? 1 : 0,
      child.receiveShadow ? 1 : 0,
      child.renderOrder || 0,
      child.frustumCulled ? 1 : 0,
      child.layers.mask
    ].join(":");
    if (!batches.has(signature)) {
      batches.set(signature, {
        material: material,
        castShadow: child.castShadow,
        receiveShadow: child.receiveShadow,
        renderOrder: child.renderOrder || 0,
        frustumCulled: child.frustumCulled,
        layersMask: child.layers.mask,
        meshes: []
      });
    }
    batches.get(signature).meshes.push(child);
  });

  group.clear();
  retained.forEach(function (child) { group.add(child); });
  group.userData.shadowCandidates = [];

  batches.forEach(function (batch) {
    const keepAsCandidate = shadowMaterials.has(batch.material);
    if (batch.meshes.length < 2) {
      batch.meshes.forEach(function (mesh) {
        group.add(mesh);
        if (keepAsCandidate) group.userData.shadowCandidates.push(mesh);
      });
      return;
    }

    const transformed = batch.meshes.map(function (mesh) {
      mesh.updateMatrix();
      return mesh.geometry.clone().applyMatrix4(mesh.matrix);
    });
    let merged = null;
    try {
      merged = BufferGeometryUtils.mergeGeometries(transformed, false);
    } catch (error) {
      console.warn("Midnight Records: mesh batch was kept separate.", error);
    }

    if (!merged) {
      transformed.forEach(function (geometry) { geometry.dispose(); });
      batch.meshes.forEach(function (mesh) {
        group.add(mesh);
        if (keepAsCandidate) group.userData.shadowCandidates.push(mesh);
      });
      return;
    }

    transformed.forEach(function (geometry) { geometry.dispose(); });
    const combined = new THREE.Mesh(merged, batch.material);
    combined.castShadow = batch.castShadow;
    combined.receiveShadow = batch.receiveShadow;
    combined.renderOrder = batch.renderOrder;
    combined.frustumCulled = batch.frustumCulled;
    combined.layers.mask = batch.layersMask;
    combined.userData.mergedStaticMeshes = batch.meshes.length;
    group.add(combined);
    if (keepAsCandidate) group.userData.shadowCandidates.push(combined);
  });
}

let scene;
let camera;
let clock;
let ambientDust = null;
let ambientDustBasePositions = null;
let ambientDustPhases = null;
let ambientDustTime = 0;
let survivalMode = false;
let gameStarted = false;
let tapeFocus = null;
// Start with a clear view down the aisle; the feature display anchors the first view.
let yaw = 0;
let pitch = -0.065;
let blankRenderFrames = 0;
let cameraRecoveryAttempted = false;
let verticalVelocity = 0;
let jumpHeight = 0;
const playerVelocity = new THREE.Vector3();
const PLAYER_RADIUS = .24;
const PROCEDURAL_SURFACE_SIZE = isTouchDevice ? 384 : 512;
const PLAYER_STANDING_HEIGHT = 1.62;
const PLAYER_CROUCH_HEIGHT = 1.02;
const PLAYER_JUMP_IMPULSE = 5.1;
const PLAYER_GRAVITY = 15;
const PLAYER_HEIGHT_RESPONSE = 12;
let renderQualityScale = 1;
let storeKeyLight = null;
let lastLightingSection = null;
let qualitySampleFrames = 0;
let qualitySampleTime = 0;
let jumpRequested = false;
let pointerLocked = false;
let touchLook = null;
let toastTimer;
let segmentGroups = [];
let animationFrameCount = 0;
let titleLogo = null;
let floorMesh = null;
let ceilingMesh = null;
let endlessWalls = [];
let sessionStartedAt = 0;
let elapsedSeconds = 0;
let sessionAccumulatedSeconds = 0;
let sessionResumeAt = 0;
let sessionTimerPaused = true;
let lastTimerDisplaySecond = -1;
let lastStreamingSection = null;
let activeInfo = false;
let tapeReturnFocus = null;
let informationReturnFocus = null;
let pauseReturnFocus = null;

function seeded(index, salt) {
  const x = Math.sin((index + 1) * 127.1 + (salt || 0) * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function makePbrSurfaceMaps(kind, size, seed) {
  const count = size * size;
  const height = new Float32Array(count);
  const roughPixels = new Uint8Array(count * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const index = y * size + x;
      const noise = seeded(index, seed);
      const fine = seeded(index * 3 + 17, seed + 11);
      const broad = seeded(Math.floor(y / 8) * Math.ceil(size / 8) + Math.floor(x / 8), seed + 29);
      let h = .5;
      let rough = 220;

      if (kind === "wood") {
        const grain = Math.sin(y * .31 + Math.sin(x * .018) * 2.4 + noise * 1.2);
        h += grain * .075 + Math.sin(x * .11 + y * .025) * .035 + (noise - .5) * .10 + (broad - .5) * .06;
        rough = 190 + Math.round(noise * 55);
      } else if (kind === "steel") {
        h += Math.sin(y * .92 + Math.sin(x * .025) * .7) * .022 + (noise - .5) * .025 + (fine - .5) * .018;
        rough = 118 + Math.round(noise * 58);
      } else if (kind === "tile") {
        h += Math.sin(x * .055) * Math.cos(y * .047) * .035 + (noise - .5) * .08 + (broad - .5) * .07;
        rough = 205 + Math.round(noise * 42);
      } else {
        h += Math.sin(x * .038 + y * .021) * Math.cos(y * .043) * .025 + (noise - .5) * .12 + (broad - .5) * .10 + (fine - .5) * .035;
        rough = 220 + Math.round(noise * 30);
      }

      height[index] = THREE.MathUtils.clamp(h, 0, 1);
      const offset = index * 4;
      roughPixels[offset] = rough;
      roughPixels[offset + 1] = rough;
      roughPixels[offset + 2] = rough;
      roughPixels[offset + 3] = 255;
    }
  }

  const normalPixels = new Uint8Array(count * 4);
  const strength = kind === "steel" ? 5.2 : kind === "wood" ? 4.1 : 3.2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const index = y * size + x;
      const left = y * size + (x + size - 1) % size;
      const right = y * size + (x + 1) % size;
      const up = ((y + size - 1) % size) * size + x;
      const down = ((y + 1) % size) * size + x;
      let nx = -(height[right] - height[left]) * strength;
      let ny = -(height[down] - height[up]) * strength;
      let nz = 1;
      const inverseLength = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= inverseLength; ny *= inverseLength; nz *= inverseLength;
      const offset = index * 4;
      normalPixels[offset] = Math.round((nx * .5 + .5) * 255);
      normalPixels[offset + 1] = Math.round((ny * .5 + .5) * 255);
      normalPixels[offset + 2] = Math.round((nz * .5 + .5) * 255);
      normalPixels[offset + 3] = 255;
    }
  }

  function buildDataTexture(pixels) {
    const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.colorSpace = THREE.NoColorSpace;
    texture.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
    texture.needsUpdate = true;
    return texture;
  }

  return { normalMap: buildDataTexture(normalPixels), roughnessMap: buildDataTexture(roughPixels) };
}

function cloneSurfaceMap(texture, repeatX, repeatY) {
  const clone = texture.clone();
  clone.wrapS = THREE.RepeatWrapping;
  clone.wrapT = THREE.RepeatWrapping;
  clone.repeat.set(repeatX || 1, repeatY || 1);
  clone.colorSpace = THREE.NoColorSpace;
  clone.needsUpdate = true;
  return clone;
}

function applyScannedMap(targetGroups, property, source, colorSpace) {
  if (!source) return;
  const anisotropy = Math.min(isTouchDevice ? 2 : 8, renderer.capabilities.getMaxAnisotropy());
  targetGroups.forEach(function (profile) {
    if (!profile.materials || !profile.materials.length) return;
    // One GPU texture per surface profile, shared by every matching material.
    // The source image remains shared too, instead of allocating a copy per aisle.
    const texture = source.clone();
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(profile.repeat[0], profile.repeat[1]);
    texture.colorSpace = colorSpace;
    texture.anisotropy = anisotropy;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    Array.from(new Set(profile.materials)).forEach(function (material) {
      material[property] = texture;
      if (property === "map" && profile.tint) material.color.setHex(profile.tint);
      if (property === "normalMap" && profile.normalScale) material.normalScale.set(profile.normalScale[0], profile.normalScale[1]);
      material.needsUpdate = true;
    });
  });
}

function loadPhotogrammetryTextures() {
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin("anonymous");
  const resolution = "1k";
  const assets = {
    plaster: { folder: "plastered_wall", prefix: "plastered_wall", color: "diff" },
    wood: { folder: "fine_grained_wood", prefix: "fine_grained_wood", color: "diff" },
    steel: { folder: "blue_metal_plate", prefix: "blue_metal_plate", color: "diff" },
    tile: { folder: "blue_floor_tiles_01", prefix: "blue_floor_tiles_01", color: "diff" }
  };
  const profiles = {
    plaster: [
      { materials: scannedMaterialTargets.wall, repeat: [90, 1], tint: 0xb9cbd0, normalScale: [.22,.22] },
      { materials: scannedMaterialTargets.ceiling, repeat: [5, 90], tint: 0x829eaa, normalScale: [.09,.09] },
      { materials: scannedMaterialTargets.paint, repeat: [3, 1], tint: 0x718da0, normalScale: [.16,.16] }
    ],
    wood: [{ materials: scannedMaterialTargets.wood, repeat: [1, 1], tint: 0xffffff, normalScale: [.32,.32] }],
    steel: [{ materials: scannedMaterialTargets.steel, repeat: [1, 3], tint: 0xffffff, normalScale: [.22,.22] }],
    tile: [
      { materials: scannedMaterialTargets.floor, repeat: [6, 140], tint: 0xb0b0a7, normalScale: [.24,.24] },
      { materials: scannedMaterialTargets.tile, repeat: [1, 1], tint: 0xaaa99c, normalScale: [.12,.12] }
    ]
  };

  Object.keys(assets).forEach(function (surface) {
    const asset = assets[surface];
    const root = "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/" + resolution + "/" + asset.folder + "/" + asset.prefix + "_";
    [
      { kind: "map", suffix: asset.color, colorSpace: THREE.SRGBColorSpace },
      { kind: "normalMap", suffix: "nor_gl", colorSpace: THREE.NoColorSpace },
      { kind: "roughnessMap", suffix: "rough", colorSpace: THREE.NoColorSpace }
    ].forEach(function (mapInfo) {
      const url = root + mapInfo.suffix + "_" + resolution + ".jpg";
      loader.load(
        url,
        function (sourceTexture) {
          applyScannedMap(profiles[surface], mapInfo.kind, sourceTexture, mapInfo.colorSpace);
          sourceTexture.dispose();
          console.info("Midnight Records: scanned PBR map ready.", surface, mapInfo.kind, resolution);
        },
        undefined,
        function (error) {
          console.warn("Midnight Records: scanned map unavailable; procedural PBR fallback retained.", surface, mapInfo.kind, error);
        }
      );
    });
  });
}

function setupReflectionEnvironment() {
  try {
    const generator = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    environmentRenderTarget = generator.fromScene(room, .04);
    scene.environment = environmentRenderTarget.texture;
    scene.environmentIntensity = .60;
    room.dispose();
    generator.dispose();
  } catch (error) {
    console.warn("Procedural reflection environment unavailable; using direct lighting.", error);
  }

  // Upgrade the local studio reflection probe with a real, CC0 indoor HDRI when reachable.
  // The generated RoomEnvironment above remains as an immediate offline fallback.
  const loader = new RGBELoader();
  loader.setDataType(THREE.HalfFloatType);
  loader.load(
    "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/poly_haven_studio_1k.hdr",
    function (hdrTexture) {
      try {
        hdrTexture.mapping = THREE.EquirectangularReflectionMapping;
        const generator = new THREE.PMREMGenerator(renderer);
        const nextTarget = generator.fromEquirectangular(hdrTexture);
        const previousTarget = environmentRenderTarget;
        environmentRenderTarget = nextTarget;
        scene.environment = nextTarget.texture;
        scene.environmentIntensity = .68;
        hdrTexture.dispose();
        generator.dispose();
        if (previousTarget) previousTarget.dispose();
        console.info("Midnight Records: photoreal indoor HDR reflection probe ready.");
      } catch (error) {
        console.warn("HDR environment conversion failed; keeping the procedural probe.", error);
        hdrTexture.dispose();
      }
    },
    undefined,
    function (error) {
      console.info("Midnight Records: using procedural reflections (HDRI unavailable).", error);
    }
  );
}

function makePoster(record, index) {
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const colors = palette[index % palette.length];
  const gradient = ctx.createLinearGradient(0,0,512,512);
  gradient.addColorStop(0,colors[0]); gradient.addColorStop(.52,colors[1]); gradient.addColorStop(1,colors[2]);
  ctx.fillStyle=gradient; ctx.fillRect(0,0,512,512);
  const style=index%8;
  ctx.save();
  if(style===0){
    ctx.fillStyle="rgba(10,12,15,.78)"; ctx.beginPath(); ctx.arc(258,254,178,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle=colors[2]; ctx.lineWidth=5;
    for(let n=0;n<9;n++){ctx.beginPath();ctx.arc(258,254,40+n*16,0,Math.PI*2);ctx.stroke();}
  } else if(style===1){
    ctx.fillStyle=colors[2];ctx.beginPath();ctx.moveTo(40,0);ctx.lineTo(512,0);ctx.lineTo(190,512);ctx.lineTo(0,512);ctx.closePath();ctx.fill();
    ctx.fillStyle=colors[0];ctx.fillRect(245,0,267,512);
    ctx.strokeStyle="rgba(255,255,255,.55)";ctx.lineWidth=4;
    for(let y=44;y<512;y+=42){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(512,y-140);ctx.stroke();}
  } else if(style===2){
    const glow=ctx.createRadialGradient(256,235,8,256,235,230);
    glow.addColorStop(0,colors[2]);glow.addColorStop(.42,colors[1]);glow.addColorStop(1,colors[0]);
    ctx.fillStyle=glow;ctx.fillRect(0,0,512,512);
    ctx.fillStyle="rgba(8,12,16,.68)";ctx.beginPath();ctx.ellipse(255,280,105,166,-.18,0,Math.PI*2);ctx.fill();
  } else if(style===3){
    ctx.fillStyle=colors[2];ctx.fillRect(0,0,512,512);ctx.fillStyle=colors[0];ctx.fillRect(28,28,456,456);
    ctx.fillStyle=colors[1];ctx.fillRect(75,75,362,362);ctx.fillStyle="rgba(10,12,14,.82)";
    ctx.beginPath();ctx.arc(256,254,126,0,Math.PI*2);ctx.fill();ctx.fillStyle=colors[2];ctx.beginPath();ctx.arc(256,254,34,0,Math.PI*2);ctx.fill();
  } else if(style===4){
    ctx.fillStyle="#d8d1bd";ctx.fillRect(0,0,512,512);
    for(let n=0;n<18;n++){ctx.fillStyle=[colors[0],colors[1],colors[2]][n%3];ctx.save();ctx.translate(256,256);ctx.rotate(n*.19);ctx.fillRect(-18-n*2,-260,34+n*4,520);ctx.restore();}
  } else if(style===5){
    ctx.fillStyle="rgba(5,9,13,.72)";
    for(let n=0;n<7;n++){ctx.beginPath();ctx.ellipse(256,90+n*58,210-n*17,40,.1,0,Math.PI*2);ctx.fill();}
    ctx.strokeStyle=colors[2];ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(30,440);ctx.bezierCurveTo(120,110,340,420,482,70);ctx.stroke();
  } else if(style===6){
    ctx.fillStyle=colors[2];ctx.fillRect(0,0,512,512);ctx.fillStyle=colors[0];ctx.fillRect(0,0,256,512);ctx.fillStyle=colors[1];ctx.fillRect(256,0,256,512);
    ctx.fillStyle="rgba(9,12,15,.82)";ctx.beginPath();ctx.arc(256,256,146,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#e4d7b8";ctx.lineWidth=4;for(let n=0;n<8;n++){ctx.beginPath();ctx.arc(256,256,72+n*15,0,Math.PI*2);ctx.stroke();}
  } else {
    ctx.fillStyle="#101820";ctx.fillRect(0,0,512,512);
    for(let n=0;n<32;n++){ctx.fillStyle=n%2?colors[1]:colors[2];ctx.globalAlpha=.25+seeded(index*33+n,2)*.55;const x=seeded(index*77+n,4)*512,y=seeded(index*19+n,9)*512,r=14+seeded(index*81+n,3)*75;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
    ctx.globalAlpha=1;
  }
  ctx.restore();
  ctx.fillStyle="rgba(4,8,11,.34)";ctx.fillRect(0,0,512,512);
  ctx.strokeStyle="rgba(245,239,222,.7)";ctx.lineWidth=4;ctx.strokeRect(12,12,488,488);
  ctx.fillStyle="rgba(244,239,223,.88)";ctx.font="600 16px monospace";ctx.textAlign="left";ctx.fillText("MIDNIGHT RECORDS",30,43);
  ctx.fillStyle=colors[2];ctx.fillRect(30,58,88,5);
  ctx.textAlign="center";ctx.fillStyle="#f3eddf";ctx.font="700 24px Arial";ctx.fillText(String(record.artist||"").toUpperCase(),256,405,450);
  const words=String(record.title||"").split(/\s+/);let line="",lines=[];
  words.forEach(function(word){const candidate=(line+" "+word).trim();if(ctx.measureText(candidate).width>448){lines.push(line);line=word;}else line=candidate;});
  if(line)lines.push(line);
  ctx.font="900 "+(lines.length>2?28:lines.length>1?32:39)+"px Arial";
  lines.slice(0,3).forEach(function(part,i){ctx.fillText(part,256,447+i*31,454);});
  ctx.textAlign="left";ctx.font="600 13px monospace";ctx.fillStyle="rgba(244,239,223,.82)";ctx.fillText(String(record.year)+"  ·  33⅓ RPM  ·  STEREO",30,482);
  for(let n=0;n<1600;n++){ctx.fillStyle="rgba(255,255,255,"+(seeded(index*2000+n,5)*.045)+")";ctx.fillRect(seeded(index*3000+n,1)*512,seeded(index*4000+n,4)*512,1,1);}
  if (record.artworkStatus === "missing") {
    ctx.fillStyle = "rgba(12,18,22,.86)";
    ctx.fillRect(64, 305, 384, 44);
    ctx.strokeStyle = "#d2b778";
    ctx.lineWidth = 2;
    ctx.strokeRect(64, 305, 384, 44);
    ctx.fillStyle = "#f3eddf";
    ctx.font = "700 18px monospace";
    ctx.textAlign = "center";
    ctx.fillText("COVER ART NOT AVAILABLE", 256, 333);
  }
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(isTouchDevice?2:4,renderer.capabilities.getMaxAnisotropy());
  posterCanvases.push(canvas);posterTextures.push(texture);return texture;
}

function loadRealCoverTextures() {
  const queue = recordLibrary.map(function (record, index) {
    return { index: index, url: record.posterUrl };
  }).filter(function (item) { return typeof item.url === "string" && /^https:\/\//.test(item.url); });
  runtimeDiagnostics.coverArtPending = queue.length;
  if (!queue.length) return;

  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin("anonymous");
  const maximumConcurrent = isTouchDevice ? 2 : 3;
  const requestTimeoutMs = isTouchDevice ? 18000 : 14000;
  let nextIndex = 0;
  let activeLoads = 0;

  function pump() {
    while (activeLoads < maximumConcurrent && nextIndex < queue.length) {
      const item = queue[nextIndex++];
      const request = { settled: false, timeoutId: null };
      activeLoads++;

      function settleRequest() {
        if (request.settled) return false;
        request.settled = true;
        if (request.timeoutId !== null) window.clearTimeout(request.timeoutId);
        runtimeDiagnostics.coverArtPending = Math.max(0, runtimeDiagnostics.coverArtPending - 1);
        activeLoads = Math.max(0, activeLoads - 1);
        return true;
      }

      function failRequest(error, timedOut) {
        if (!settleRequest()) return;
        runtimeDiagnostics.realCoverArtFailed++;
        if (timedOut) runtimeDiagnostics.coverArtTimedOut++;
        console.warn(
          timedOut ?
            "Midnight Records: cover request timed out; generated fallback retained." :
            "Midnight Records: cover image unavailable; generated fallback retained.",
          item.url,
          error
        );
        pump();
      }

      // Never let one stalled remote image occupy a queue slot indefinitely.
      // A late success is disposed and ignored after the timeout has settled it.
      request.timeoutId = window.setTimeout(function () {
        failRequest(new Error("Cover image request exceeded " + requestTimeoutMs + " ms."), true);
      }, requestTimeoutMs);

      try {
        loader.load(item.url, function (loadedTexture) {
          if (!settleRequest()) {
            loadedTexture.dispose();
            return;
          }
          try {
            const targetTexture = posterTextures[item.index];
            if (!targetTexture) throw new Error("Poster texture was not ready for album index " + item.index);
            // Keep the shared Texture object so every rack, wall poster and the close-up
            // display upgrades together without rebuilding geometry or instances.
            targetTexture.image = loadedTexture.image;
            targetTexture.colorSpace = THREE.SRGBColorSpace;
            targetTexture.anisotropy = Math.min(isTouchDevice ? 2 : 4, renderer.capabilities.getMaxAnisotropy());
            targetTexture.needsUpdate = true;
            runtimeDiagnostics.realCoverArtLoaded++;
          } catch (error) {
            runtimeDiagnostics.realCoverArtFailed++;
            console.warn("Midnight Records: a cover texture could not be applied; generated fallback retained.", item.url, error);
          } finally {
            loadedTexture.dispose();
            pump();
          }
        }, undefined, function (error) {
          failRequest(error, false);
        });
      } catch (error) {
        failRequest(error, false);
      }
    }
  }

  pump();
}
function makeAnomalyTexture(anomalyIndex) {
  const canvas=document.createElement("canvas");canvas.width=256;canvas.height=256;
  const ctx=canvas.getContext("2d");
  ctx.scale(.5,.5);
  const colors=[["#cda94d","#3a271b"],["#8bacc0","#1c3548"],["#c36e51","#3a1d23"],["#8da785","#253c31"]][anomalyIndex%4];
  ctx.fillStyle=colors[0];ctx.beginPath();ctx.arc(256,256,244,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=colors[1];ctx.beginPath();ctx.arc(256,256,219,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle="rgba(243,229,190,.85)";ctx.lineWidth=5;
  for(let ring=0;ring<9;ring++){ctx.beginPath();ctx.arc(256,256,70+ring*17,0,Math.PI*2);ctx.stroke();}
  ctx.fillStyle=colors[0];ctx.beginPath();ctx.arc(256,256,62,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#181512";ctx.textAlign="center";ctx.font="900 30px monospace";ctx.fillText("RARE FIND",256,248);
  ctx.font="700 17px monospace";ctx.fillText("LIMITED PRESSING",256,278);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return texture;
}

function addBox(parent, size, position, material, castShadow) {
  const mesh = new THREE.Mesh(getBoxGeometry(size[0], size[1], size[2]), material);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.castShadow = castShadow !== false;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addRoundedBox(parent, size, position, material, castShadow, requestedRadius) {
  const minimum = Math.min(size[0], size[1], size[2]);
  const radius = Math.max(.002, Math.min(requestedRadius || .025, minimum * .22));
  const key = size.map(function (value) { return value.toFixed(3); }).join(":") + ":" + radius.toFixed(3);
  let geometry = roundedBoxGeometryCache.get(key);
  if (!geometry) {
    geometry = new RoundedBoxGeometry(size[0], size[1], size[2], 3, radius);
    roundedBoxGeometryCache.set(key, geometry);
  }
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.castShadow = castShadow !== false;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addNeonSign(parent, z) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#172b3b";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = "#d1b879";
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, c.width - 24, c.height - 24);
  ctx.shadowColor = "#a9d8e6";
  ctx.shadowBlur = 24;
  ctx.fillStyle = "#f1ead8";
  ctx.font = "900 92px Arial";
  ctx.textAlign = "center";
  ctx.fillText("RECORDS", 512, 122);
  ctx.fillStyle = "#b8d5dc";
  ctx.font = "600 42px monospace";
  ctx.fillText("BUY · SELL · TRADE", 512, 190);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(getPlaneGeometry(3.2, .8), new THREE.MeshBasicMaterial({ map: tex }));
  sign.position.set(3.43, 4.02, z);
  sign.rotation.y = -Math.PI / 2;
  parent.add(sign);
  const glow = new THREE.PointLight(0xc93b2f, 4.8, 8, 2);
  glow.position.set(3.12, 3.8, z + .3);
  parent.add(glow);
}

function makePegboard() {
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=512;
  const ctx=canvas.getContext("2d");
  const gradient=ctx.createLinearGradient(0,0,512,512);
  gradient.addColorStop(0,"#b8c5c1");gradient.addColorStop(.48,"#91a7a9");gradient.addColorStop(1,"#aabbb5");
  ctx.fillStyle=gradient;ctx.fillRect(0,0,512,512);
  for(let i=0;i<2200;i++){const x=seeded(i,11)*512,y=seeded(i,31)*512,alpha=.025+seeded(i,41)*.12;ctx.fillStyle="rgba(30,45,48,"+alpha+")";ctx.fillRect(x,y,1+seeded(i,7)*8,1+seeded(i,9)*6);}
  for(let i=0;i<15;i++){const x=seeded(i,63)*512,y=seeded(i,77)*512,r=18+seeded(i,29)*55;const stain=ctx.createRadialGradient(x,y,2,x,y,r);stain.addColorStop(0,"rgba(218,222,210,.17)");stain.addColorStop(1,"rgba(52,68,70,0)");ctx.fillStyle=stain;ctx.fillRect(x-r,y-r,r*2,r*2);}
  const texture=new THREE.CanvasTexture(canvas);texture.wrapS=THREE.RepeatWrapping;texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(1,3);texture.colorSpace=THREE.SRGBColorSpace;return texture;
}

function makeDividerTexture(label,index) {
  const cacheKey = String(label) + ":" + (index % 2);
  if (dividerTextureCache.has(cacheKey)) return dividerTextureCache.get(cacheKey);
  const canvas=document.createElement("canvas");canvas.width=256;canvas.height=128;
  const ctx=canvas.getContext("2d");ctx.fillStyle=index%2?"#ded3a6":"#e7dfc7";ctx.fillRect(0,0,256,128);
  ctx.fillStyle="rgba(57,49,32,.1)";ctx.fillRect(8,8,240,112);ctx.strokeStyle="#8d7b55";ctx.lineWidth=3;ctx.strokeRect(5,5,246,118);
  ctx.fillStyle="#1d2730";ctx.textAlign="center";ctx.font="italic 700 40px 'Comic Sans MS', cursive";ctx.fillText(label,128,79,230);
  for(let i=0;i<120;i++){ctx.fillStyle="rgba(66,53,35,"+(seeded(index*200+i,7)*.09)+")";ctx.fillRect(seeded(index*300+i,1)*256,seeded(index*500+i,2)*128,1,1);}
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  dividerTextureCache.set(cacheKey, texture);
  return texture;
}

const rackDividerGlyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const rackDividerGeometryCache = new Map();
let rackDividerAtlasTexture = null;

function getRackDividerAtlasTexture() {
  if (rackDividerAtlasTexture) return rackDividerAtlasTexture;
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 384;
  const ctx = canvas.getContext("2d");
  const cellSize = 64;
  for (let index = 0; index < rackDividerGlyphs.length; index++) {
    const column = index % 6;
    const row = Math.floor(index / 6);
    const x = column * cellSize;
    const y = row * cellSize;
    ctx.fillStyle = index % 2 ? "#ded3a6" : "#e7dfc7";
    ctx.fillRect(x, y, cellSize, cellSize);
    ctx.strokeStyle = "#8d7b55";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 4, y + 4, cellSize - 8, cellSize - 8);
    ctx.fillStyle = "#1d2730";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 46px 'IBM Plex Mono', monospace";
    ctx.fillText(rackDividerGlyphs[index], x + cellSize / 2, y + cellSize / 2 + 1);
  }
  rackDividerAtlasTexture = new THREE.CanvasTexture(canvas);
  rackDividerAtlasTexture.colorSpace = THREE.SRGBColorSpace;
  rackDividerAtlasTexture.anisotropy = Math.min(isTouchDevice ? 2 : 4, renderer.capabilities.getMaxAnisotropy());
  return rackDividerAtlasTexture;
}

function getRackDividerMaterial() {
  return getSharedStoreMaterial("rackDividerAtlas", function () {
    return new THREE.MeshBasicMaterial({
      map: getRackDividerAtlasTexture(),
      side: THREE.DoubleSide
    });
  });
}

function getRackDividerGeometry(label) {
  const glyph = String(label || "?").trim().charAt(0).toUpperCase() || "?";
  if (rackDividerGeometryCache.has(glyph)) return rackDividerGeometryCache.get(glyph);
  const glyphIndex = Math.max(0, rackDividerGlyphs.indexOf(glyph));
  const column = glyphIndex % 6;
  const row = Math.floor(glyphIndex / 6);
  const geometry = getPlaneGeometry(.30, .18).clone();
  const uv = geometry.attributes.uv;
  for (let vertex = 0; vertex < uv.count; vertex++) {
    const u = uv.getX(vertex);
    const v = uv.getY(vertex);
    uv.setXY(vertex, (column + u) / 6, 1 - (row + 1 - v) / 6);
  }
  uv.needsUpdate = true;
  geometry.computeBoundingSphere();
  rackDividerGeometryCache.set(glyph, geometry);
  return geometry;
}

function addGoldRecord(parent,side,z,y) {
  const frameMaterial=getSharedStoreMaterial("goldRecordFrame",function(){return new THREE.MeshStandardMaterial({color:0x302d28,roughness:.7,metalness:.18});});
  const plaqueMaterial=getSharedStoreMaterial("goldRecordPlaque",function(){return new THREE.MeshStandardMaterial({color:0x171b1c,roughness:.8});});
  const discMaterial=getSharedStoreMaterial("goldRecordDisc",function(){return new THREE.MeshStandardMaterial({color:0xd3b46b,metalness:.78,roughness:.28});});
  const labelMaterial=getSharedStoreMaterial("goldRecordLabel",function(){return new THREE.MeshStandardMaterial({color:0x202a32,metalness:.25,roughness:.48});});
  addBox(parent,[.09,.98,.84],[side*4.04,y,z],frameMaterial,false);
  const plaque=new THREE.Mesh(getBoxGeometry(.035,.87,.73),plaqueMaterial);
  plaque.position.set(side*3.985,y,z);parent.add(plaque);
  const disc=new THREE.Mesh(getCylinderGeometry(.31,.31,.022,64),discMaterial);
  disc.rotation.z=side>0?Math.PI/2:-Math.PI/2;disc.position.set(side*3.94,y,z);parent.add(disc);
  const label=new THREE.Mesh(getCylinderGeometry(.075,.075,.026,40),labelMaterial);
  label.rotation.z=side>0?Math.PI/2:-Math.PI/2;label.position.set(side*3.92,y,z);parent.add(label);
}

function makeSpineTexture(record,index) {
  const canvas=document.createElement("canvas");canvas.width=256;canvas.height=256;
  const ctx=canvas.getContext("2d");ctx.scale(.5,.5);const colors=palette[index%palette.length];
  ctx.fillStyle=colors[0];ctx.fillRect(0,0,512,512);ctx.fillStyle=colors[1];ctx.fillRect(16,16,480,480);ctx.fillStyle=colors[2];ctx.fillRect(30,30,452,452);
  ctx.fillStyle="#18202a";ctx.fillRect(44,44,424,424);
  ctx.save();ctx.translate(256,256);ctx.rotate(-Math.PI/2);ctx.textAlign="center";ctx.fillStyle="#f1ead6";
  ctx.font="700 27px Arial";ctx.fillText(String(record.artist||"").toUpperCase(),0,-35,390);
  ctx.font="900 36px Arial";ctx.fillText(String(record.title||"").toUpperCase(),0,16,420);
  ctx.font="600 18px monospace";ctx.fillText(String(record.year||""),0,66);ctx.restore();
  ctx.fillStyle="rgba(255,255,255,.82)";ctx.font="600 13px monospace";ctx.fillText("33⅓ RPM · 12-INCH LP",60,450);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(isTouchDevice?2:4,renderer.capabilities.getMaxAnisotropy());spineTextures[index]=texture;return texture;
}

function makeShelfLabel(text) {
  if (shelfLabelTextures.has(text)) return shelfLabelTextures.get(text);
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#15191a";
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = "#8b806b";
  ctx.lineWidth = 3;
  ctx.strokeRect(5, 5, 502, 86);
  ctx.fillStyle = "#d3c7ac";
  ctx.font = "600 37px monospace";
  ctx.textAlign = "center";
  ctx.fillText(text, 256, 61);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  shelfLabelTextures.set(text, tex);
  return tex;
}

function addWorldSign(parent, text, position, rotationY, width, height, accent) {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 180;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#111516";
  ctx.fillRect(0, 0, 768, 180);
  ctx.strokeStyle = accent || "#a33b31";
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 752, 164);
  ctx.fillStyle = "#ded4bf";
  ctx.font = "900 58px Arial";
  ctx.textAlign = "center";
  ctx.fillText(text, 384, 112);
  ctx.fillStyle = accent || "#a33b31";
  ctx.fillRect(28, 143, 712, 7);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(getPlaneGeometry(width || 2.4, height || .56), new THREE.MeshBasicMaterial({ map: texture }));
  sign.position.set(position[0], position[1], position[2]);
  sign.rotation.y = rotationY || 0;
  parent.add(sign);
  return sign;
}

function makeRackHeaderTexture(rack) {
  if (rackHeaderTextures.has(rack.id)) return rackHeaderTextures.get(rack.id);
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 240;
  const ctx = canvas.getContext("2d");
  const accent = rack.accent || "#b99b6a";
  ctx.fillStyle = "#10191f";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 9;
  ctx.strokeRect(10, 10, 748, 220);
  ctx.fillStyle = "#d5d0c2";
  ctx.font = "600 23px monospace";
  ctx.textAlign = "center";
  ctx.fillText("MIDNIGHT RECORDS  ·  SECTION " + String(rack.order).padStart(2, "0"), 384, 48);
  ctx.fillStyle = "#f0e8d8";
  const mainSize = String(rack.shortLabel || rack.label).length > 12 ? 58 :
    String(rack.shortLabel || rack.label).length > 8 ? 68 : 82;
  ctx.font = "900 " + mainSize + "px Arial";
  ctx.fillText(String(rack.shortLabel || rack.label), 384, 137, 690);
  ctx.fillStyle = accent;
  ctx.fillRect(46, 162, 676, 7);
  ctx.fillStyle = "#c4c0b5";
  ctx.font = "600 18px monospace";
  ctx.fillText(String(rack.label).toUpperCase(), 384, 203, 680);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  rackHeaderTextures.set(rack.id, texture);
  return texture;
}

function addRackHeaderSign(parent, rack, rackX) {
  const backingMaterial = getSharedStoreMaterial("rackHeaderBoard", function () {
    return new THREE.MeshStandardMaterial({ color: 0x111b22, roughness: .66, metalness: .24 });
  });
  const backing = new THREE.Mesh(getBoxGeometry(1.82, .67, .075), backingMaterial);
  backing.position.set(rackX, 1.79, 2.075);
  backing.castShadow = false;
  backing.receiveShadow = true;
  parent.add(backing);
  const material = getSharedStoreMaterial("rackHeader:" + rack.id, function () {
    return new THREE.MeshBasicMaterial({
      map: makeRackHeaderTexture(rack),
      side: THREE.DoubleSide
    });
  });
  const sign = new THREE.Mesh(getPlaneGeometry(1.74, .59), material);
  sign.position.set(rackX, 1.79, 2.118);
  sign.userData.rackId = rack.id;
  sign.userData.physicalRackHeader = true;
  sign.castShadow = false;
  sign.receiveShadow = false;
  parent.add(sign);
  if (!parent.userData.rackHeaderSigns) parent.userData.rackHeaderSigns = [];
  parent.userData.rackHeaderSigns.push(sign);
  return sign;
}

function buildEntranceRecordCrates(group, index) {
  if (index !== 0) return;

  const cream = new THREE.MeshStandardMaterial({ color: 0xd7d1bf, roughness: .88, metalness: .01 });
  const inner = new THREE.MeshStandardMaterial({ color: 0xb9b7a9, roughness: .94 });
  const blueSteel = new THREE.MeshStandardMaterial({ color: 0x24465d, roughness: .42, metalness: .72 });
  const timber = new THREE.MeshStandardMaterial({ color: 0x684a35, roughness: .78 });
  const sleeveFrames = new THREE.MeshStandardMaterial({ color: 0x263e50, roughness: .68, metalness: .18 });

  for (const side of [-1, 1]) {
    const x = side * 1.68;
    addRoundedBox(group, [1.62, .68, 1.42], [x, .48, .58], cream, true, .045);
    addRoundedBox(group, [1.66, .075, 1.46], [x, .85, .58], timber, false, .025);
    addRoundedBox(group, [1.48, .12, 1.28], [x, .91, .58], inner, false, .025);
    addRoundedBox(group, [1.66, .07, 1.46], [x, .16, .58], blueSteel, false, .022);
    addRoundedBox(group, [.065, .72, 1.44], [x - side * .79, .49, .58], blueSteel, false, .018);
    addRoundedBox(group, [.065, .72, 1.44], [x + side * .79, .49, .58], blueSteel, false, .018);

    // Three upright, front-facing sleeves give the player an unmistakable first view of the records.
    for (let i = 0; i < 3; i++) {
      const coverX = side * (1.16 + i * .50);
      const recordIndex = (i * 11 + (side > 0 ? 17 : 3)) % posterTextures.length;
      const frame = new THREE.Mesh(getBoxGeometry(.35, .35, .012), sleeveFrames);
      frame.position.set(coverX, 1.37, 1.33);
      group.add(frame);
      const cover = new THREE.Mesh(
        getPlaneGeometry(.332, .332),
        new THREE.MeshBasicMaterial({ map: posterTextures[recordIndex], side: THREE.DoubleSide })
      );
      cover.position.set(coverX, 1.39, 1.365);
      group.add(cover);
      const sleeveLip = new THREE.Mesh(getBoxGeometry(.46, .035, .025), timber);
      sleeveLip.position.set(coverX, .995, 1.375);
      group.add(sleeveLip);
    }

    group.userData.collisionBoxes.push({
      minX: x - .81,
      maxX: x + .81,
      minZ: -.15,
      maxZ: 1.31
    });
  }
}

function createFingerChain(parent, geometrySet, x, y, z, spread) {
  const root = new THREE.Group();
  root.position.set(x, y, z);
  root.rotation.y = spread;
  parent.add(root);

  const middle = new THREE.Group();
  middle.position.z = -.086;
  root.add(middle);

  const distal = new THREE.Group();
  distal.position.z = -.068;
  middle.add(distal);
  return { root: root, middle: middle, distal: distal };
}

function configureHandInstancedMesh(mesh, renderOrder) {
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = renderOrder || 90;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
}

function createHandRig(side, sleeveMaterial, skinMaterial, nailMaterial, palmGeometry, forearmGeometry, cuffGeometry, fingerGeometrySet, knuckleGeometry) {
  const rig = new THREE.Group();
  rig.name = side < 0 ? "left-record-browsing-hand" : "right-record-browsing-hand";
  const add = function (geometry, material, position, rotation) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(position[0], position[1], position[2]);
    if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;
    mesh.renderOrder = 90;
    rig.add(mesh);
    return mesh;
  };

  add(forearmGeometry, sleeveMaterial, [0, -.015, .18]);
  add(cuffGeometry, sleeveMaterial, [0, 0, -.035]);
  add(palmGeometry, skinMaterial, [0, 0, -.16]);

  const fingerX = [-.073, -.025, .025, .073];
  const fingerLengthBias = [1.0, 1.08, 1.02, .88];
  const fingers = [];
  for (let index = 0; index < 4; index++) {
    const finger = createFingerChain(
      rig, fingerGeometrySet,
      fingerX[index], .014, -.235 + Math.abs(index - 1.5) * .006,
      (index - 1.5) * -.065
    );
    finger.lengthBias = fingerLengthBias[index];
    fingers.push(finger);
  }

  const thumb = createFingerChain(
    rig, fingerGeometrySet,
    -side * .092, .002, -.155, side * .72
  );
  thumb.root.rotation.set(-.30, side * .78, side * -.62);

  const cuffSeam = add(new THREE.TorusGeometry(.086, .006, 6, 18), sleeveMaterial, [0, 0, -.067], [Math.PI / 2, 0, 0]);
  cuffSeam.castShadow = false;

  // Separate bone-type batches preserve independent joint poses with a fixed, low draw-call count.
  const proximalMesh = new THREE.InstancedMesh(fingerGeometrySet.proximal, skinMaterial, 5);
  const middleMesh = new THREE.InstancedMesh(fingerGeometrySet.middle, skinMaterial, 5);
  const tipMesh = new THREE.InstancedMesh(fingerGeometrySet.tip, skinMaterial, 5);
  const nailMesh = new THREE.InstancedMesh(fingerGeometrySet.nail, nailMaterial, 5);
  const knuckleMesh = new THREE.InstancedMesh(knuckleGeometry, skinMaterial, 4);
  [proximalMesh, middleMesh, tipMesh, nailMesh, knuckleMesh].forEach(function (mesh) {
    configureHandInstancedMesh(mesh, 90);
    rig.add(mesh);
  });

  return {
    rig: rig,
    fingers: fingers,
    thumb: thumb,
    proximalMesh: proximalMesh,
    middleMesh: middleMesh,
    tipMesh: tipMesh,
    nailMesh: nailMesh,
    knuckleMesh: knuckleMesh,
    proximalOffset: new THREE.Matrix4().makeTranslation(0, 0, -.043),
    middleOffset: new THREE.Matrix4().makeTranslation(0, 0, -.034),
    tipOffset: new THREE.Matrix4().makeTranslation(0, 0, -.024),
    nailOffset: new THREE.Matrix4().makeTranslation(0, .014, -.034),
    knuckleOffset: new THREE.Matrix4().makeTranslation(0, .018, -.235),
    rootMiddleMatrix: new THREE.Matrix4(),
    middleBoneMatrix: new THREE.Matrix4(),
    middleDistalMatrix: new THREE.Matrix4(),
    distalTipMatrix: new THREE.Matrix4(),
    distalNailMatrix: new THREE.Matrix4(),
    knuckleMatrix: new THREE.Matrix4(),
    logicalParts: 28
  };
}

function updateHandFingerInstances(hand) {
  if (!hand) return;
  const chains = hand.fingers.concat([hand.thumb]);
  chains.forEach(function (finger, index) {
    finger.root.updateMatrix();
    finger.middle.updateMatrix();
    finger.distal.updateMatrix();

    const rootMatrix = finger.root.matrix;
    hand.rootMiddleMatrix.multiplyMatrices(rootMatrix, finger.middle.matrix);
    hand.middleBoneMatrix.multiplyMatrices(hand.rootMiddleMatrix, hand.middleOffset);
    hand.middleDistalMatrix.multiplyMatrices(hand.rootMiddleMatrix, finger.distal.matrix);
    hand.distalTipMatrix.multiplyMatrices(hand.middleDistalMatrix, hand.tipOffset);
    hand.distalNailMatrix.multiplyMatrices(hand.middleDistalMatrix, hand.nailOffset);

    hand.proximalMesh.setMatrixAt(index, hand.knuckleMatrix.multiplyMatrices(rootMatrix, hand.proximalOffset));
    hand.middleMesh.setMatrixAt(index, hand.middleBoneMatrix);
    hand.tipMesh.setMatrixAt(index, hand.distalTipMatrix);
    hand.nailMesh.setMatrixAt(index, hand.distalNailMatrix);

    if (index < 4) {
      hand.knuckleMesh.setMatrixAt(index, hand.knuckleMatrix.multiplyMatrices(rootMatrix, hand.knuckleOffset));
    }
  });
  hand.proximalMesh.instanceMatrix.needsUpdate = true;
  hand.middleMesh.instanceMatrix.needsUpdate = true;
  hand.tipMesh.instanceMatrix.needsUpdate = true;
  hand.nailMesh.instanceMatrix.needsUpdate = true;
  hand.knuckleMesh.instanceMatrix.needsUpdate = true;
}

function poseHandRig(hand, closure, swipe, precisionPinch, supportBias) {
  if (!hand) return;
  const grip = THREE.MathUtils.clamp(closure, 0, 1);
  const pinch = THREE.MathUtils.clamp(precisionPinch || 0, 0, 1);
  const support = THREE.MathUtils.clamp(supportBias || 0, 0, 1);
  hand.fingers.forEach(function (finger, index) {
    const curl = grip * (finger.lengthBias || 1);
    // The index and thumb guide the pinch. On the supporting hand, the
    // middle/ring/little fingers curl a little farther under the jacket edge.
    const fingertipControl = pinch * (index === 1 ? 1 : (index === 2 ? .34 : .18));
    const underEdgeCurl = support * [ .08, .12, .20, .24 ][index];
    finger.root.rotation.x = .035 + curl * .47 + fingertipControl * .24 + underEdgeCurl * .16;
    finger.middle.rotation.x = curl * .68 + fingertipControl * .42 + underEdgeCurl * .48;
    finger.distal.rotation.x = curl * .48 + fingertipControl * .32 + underEdgeCurl * .34;
    finger.root.rotation.z = (index - 1.5) * .018 * (1 - grip) +
      swipe * (index < 2 ? .035 : -.025) + fingertipControl * (index === 1 ? .035 : -.012);
  });
  hand.thumb.root.rotation.x = -.30 + grip * .54 + pinch * .42 + support * .10;
  hand.thumb.middle.rotation.x = grip * .60 + pinch * .34 + support * .08;
  hand.thumb.distal.rotation.x = grip * .42 + pinch * .22 + support * .06;
  updateHandFingerInstances(hand);
}

function buildFirstPersonHands() {
  const sleeve = new THREE.MeshStandardMaterial({ color: 0x19384a, roughness: .88, metalness: .02, depthTest: true, depthWrite: true });
  const skin = new THREE.MeshStandardMaterial({ color: 0xc28b68, roughness: .82, metalness: 0, depthTest: true, depthWrite: true });
  const nails = new THREE.MeshStandardMaterial({ color: 0xd8b6a0, roughness: .68, metalness: 0, depthTest: true, depthWrite: true });
  const palm = new RoundedBoxGeometry(.19, .095, .19, 4, .035);
  const forearm = new RoundedBoxGeometry(.165, .16, .46, 4, .045);
  const cuff = new RoundedBoxGeometry(.178, .17, .075, 4, .025);
  const knuckle = new THREE.SphereGeometry(.018, 8, 6);
  const fingerGeometrySet = {
    proximal: new RoundedBoxGeometry(.032, .030, .086, 3, .010),
    middle: new RoundedBoxGeometry(.028, .026, .068, 3, .009),
    tip: new RoundedBoxGeometry(.024, .022, .048, 3, .008),
    nail: getBoxGeometry(.018, .006, .023)
  };

  firstPersonHands = new THREE.Group();
  firstPersonHands.name = "first-person-vinyl-browsing-hands";
  firstPersonHands.visible = false;
  const left = createHandRig(-1, sleeve, skin, nails, palm, forearm, cuff, fingerGeometrySet, knuckle);
  const right = createHandRig(1, sleeve, skin, nails, palm, forearm, cuff, fingerGeometrySet, knuckle);
  leftHandData = left;
  rightHandData = right;
  leftHandRig = left.rig;
  rightHandRig = right.rig;
  firstPersonHands.add(leftHandRig, rightHandRig);
  firstPersonHands.userData.parts = left.logicalParts + right.logicalParts;
  camera.add(firstPersonHands);
  runtimeDiagnostics.firstPersonHandsParts = firstPersonHands.userData.parts;
}

function updateFirstPersonHands(delta) {
  if (!firstPersonHands || !camera) return;
  const isHolding = Boolean(selectedTapeRecord && selectedTapeRecord.isHeld && selectedTapeDisplay && selectedTapeDisplay.visible);
  const isReturning = Boolean(selectedTapeAnimation && selectedTapeAnimation.returning);
  const visible = gameStarted && (tapeModal.hidden || isHolding || isReturning) &&
    !activeInfo && !discoverOpen && pauseLayer.hidden &&
    !(renderer && renderer.xr && renderer.xr.isPresenting);
  firstPersonHands.visible = visible;
  runtimeDiagnostics.firstPersonHandsVisible = visible;
  if (!visible) {
    runtimeDiagnostics.handBrowseProgress = 0;
    runtimeDiagnostics.handBrowseGesture = "rest";
    runtimeDiagnostics.handSupportGrip = 0;
    runtimeDiagnostics.handGripAdjustment = 0;
    runtimeDiagnostics.handWalkSway = 0;
    return;
  }
  const desiredReach = tapeFocus && !isHolding ? 1 : 0;
  if (prefersReducedMotion) handTargetProgress = desiredReach;
  else handTargetProgress += (desiredReach - handTargetProgress) * (1 - Math.exp(-Math.max(0, delta) * 11));
  let desiredGrip = isHolding || isReturning ? 1 : 0;
  if (isHolding && selectedTapeAnimation && !selectedTapeAnimation.returning) {
    const progress = THREE.MathUtils.clamp((performance.now() - selectedTapeAnimation.startTime) / 360, 0, 1);
    desiredGrip = THREE.MathUtils.smoothstep(progress, 0, 1);
  } else if (isReturning && selectedTapeAnimation) {
    const progress = THREE.MathUtils.clamp((performance.now() - selectedTapeAnimation.startTime) / selectedTapeAnimation.duration, 0, 1);
    desiredGrip = 1 - THREE.MathUtils.smoothstep(progress, .52, 1);
  }
  if (prefersReducedMotion || (isHolding && !selectedTapeAnimation)) handGripProgress = desiredGrip;
  else handGripProgress += (desiredGrip - handGripProgress) * (1 - Math.exp(-Math.max(0, delta) * 15));
  const reach = THREE.MathUtils.clamp(handTargetProgress, 0, 1);
  const grip = THREE.MathUtils.clamp(handGripProgress, 0, 1);
  const discGrip = THREE.MathUtils.clamp(selectedTapeDiscProgress, 0, 1);
  const handlingRecord = isHolding || isReturning;
  const now = performance.now();
  const elapsed = now - handSwipeStartedAt;
  const browseProgress = !prefersReducedMotion && elapsed >= 0 && elapsed < 360 ?
    Math.sin(elapsed / 360 * Math.PI) : 0;
  const swipe = browseProgress * handSwipeDirection;
  runtimeDiagnostics.handBrowseProgress = Number(browseProgress.toFixed(3));
  runtimeDiagnostics.handBrowseGesture = handlingRecord ? "grip" :
    (browseProgress > .015 ? "pinch-flick" : (reach > .05 ? "ready" : "rest"));
  // A low-amplitude, slow grip correction keeps the paper sleeve feeling held
  // rather than frozen. It is local to the hands and disabled for reduced motion.
  const gripAdjustment = !prefersReducedMotion && isHolding && !selectedTapeAnimation ?
    Math.sin(now * .00145) * .002 : 0;
  runtimeDiagnostics.handSupportGrip = Number((handlingRecord ? grip : 0).toFixed(3));
  runtimeDiagnostics.handGripAdjustment = Number(gripAdjustment.toFixed(4));
  const speed = playerVelocity ? Math.min(1, playerVelocity.length() / 4.5) : 0;
  const step = prefersReducedMotion ? 0 : Math.sin(now * .009) * speed * .018;
  const armSwing = prefersReducedMotion ? 0 : Math.sin(now * .0072) * speed * .024;
  runtimeDiagnostics.handWalkSway = Number((armSwing * 1000).toFixed(2));
  const restY = -.64 + step, restZ = -.91;
  let anchor = null;
  if ((isHolding || isReturning) && selectedTapeDisplay && selectedTapeDisplay.visible) {
    anchor = selectedTapeDisplay.position;
  } else if (tapeFocus && tapeFocus.segment && reach > .01) {
    camera.updateMatrixWorld(true);
    tapeFocus.segment.updateMatrixWorld(true);
    const normalX = tapeFocus.side < 0 ? 1 : (tapeFocus.side > 0 ? -1 : 0);
    handFocusWorld.set(
      tapeFocus.localX + normalX * (.004 + (tapeFocus.focusPull || 0)),
      tapeFocus.localY,
      tapeFocus.localZ + (tapeFocus.browseShift || 0)
    );
    tapeFocus.segment.localToWorld(handFocusWorld);
    handFocusLocal.copy(camera.worldToLocal(handFocusWorld.clone()));
    anchor = handFocusLocal;
  }
  const follow = isHolding || isReturning ? grip : reach;
  const restLeftX = -.46 + swipe * .08, restRightX = .46 - swipe * .14;
  const targetLeftX = anchor ? anchor.x - .155 + discGrip * .31 : restLeftX;
  const targetRightX = anchor ? anchor.x + .155 + discGrip * .31 : restRightX;
  // The left palm supports the lower edge; the right hand pinches the side.
  // Their contact points are intentionally offset instead of mirroring each other.
  const targetLeftY = anchor ? anchor.y - (handlingRecord ? .158 : .12) : restY;
  const targetRightY = anchor ? anchor.y - (handlingRecord ? .096 : .12) : restY;
  const targetLeftZ = anchor ? anchor.z + (handlingRecord ? .382 : .405) : restZ;
  const targetRightZ = anchor ? anchor.z + .405 : restZ;
  leftHandRig.position.set(
    THREE.MathUtils.lerp(restLeftX, targetLeftX, follow),
    THREE.MathUtils.lerp(restY + reach * .08, targetLeftY, follow) + gripAdjustment,
    THREE.MathUtils.lerp(restZ - reach * .035, targetLeftZ, follow)
  );
  rightHandRig.position.set(
    THREE.MathUtils.lerp(restRightX, targetRightX, follow) - gripAdjustment * .35,
    THREE.MathUtils.lerp(restY + reach * .18, targetRightY, follow),
    THREE.MathUtils.lerp(restZ - reach * .12, targetRightZ, follow)
  );
  const freeArmSwing = armSwing * (handlingRecord ? .18 : 1);
  leftHandRig.position.x += freeArmSwing;
  rightHandRig.position.x -= freeArmSwing;
  // The left hand steadies the row while the right hand performs the short,
  // lateral pinch-and-flick that separates one paper sleeve from the next.
  leftHandRig.position.z += browseProgress * .008;
  rightHandRig.position.x += swipe * .028;
  rightHandRig.position.z -= browseProgress * .018;
  leftHandRig.rotation.set(-.03 + reach * .08 + grip * .10 + (handlingRecord ? .10 : 0), 0,
    .08 - reach * .18 - browseProgress * .035 - grip * .08 + discGrip * .11);
  rightHandRig.rotation.set(-.04 + reach * .12 + grip * .16 - (handlingRecord ? .025 : 0), 0,
    -.08 + reach * .25 - swipe * .32 + grip * .12 - discGrip * .11);
  leftHandRig.rotation.z += freeArmSwing * .42;
  rightHandRig.rotation.z -= freeArmSwing * .42;
  // Both hands pinch the rim once the disc clears the jacket: the left hand
  // remains the lower support, the right hand steadies the opposite edge.
  poseHandRig(leftHandData, grip * .78 + reach * .10, swipe * .08,
    reach * .10 + browseProgress * .18 + discGrip * .24,
    handlingRecord ? grip : 0);
  poseHandRig(rightHandData, grip * .82 + reach * .14, swipe,
    reach * .18 + browseProgress * .82 + grip * .22 + discGrip * .42);
}
function browseAdjacentRecord(direction) {
  if (!tapeFocus || !tapeFocus.segment || !tapeFocus.rackId) {
    showToast("AIM AT A RECORD IN A BIN FIRST.");
    return null;
  }
  const peers = (tapeFocus.segment.userData.tapeRecords || [])
    .filter(function (record) { return record.rackId === tapeFocus.rackId && matchesBrowseSelection(record); })
    .sort(function (a, b) { return a.localZ - b.localZ; });
  if (peers.length < 2) {
    showToast("NO OTHER MATCHING RECORDS IN THIS BIN.");
    return null;
  }
  const previous = tapeFocus;
  const current = peers.indexOf(previous);
  const step = Number(direction) < 0 ? -1 : 1;
  const next = peers[(Math.max(0, current) + step + peers.length) % peers.length];
  setTapeFocus(next);
  previous.browseShift += -step * .018;
  previous.browseYaw += step * .055;
  next.browseShift += step * .024;
  next.browseYaw += -step * .065;
  rackMotionRecords.add(previous);
  rackMotionRecords.add(next);
  handBrowseLockUntil = performance.now() + 1800;
  handBrowseLockYaw = yaw;
  handBrowseLockPitch = pitch;
  handSwipeDirection = step;
  handSwipeStartedAt = performance.now();
  runtimeDiagnostics.handBrowseCount++;
  updateFocusPrompt(next);
  crosshair.classList.add("is-targeting");
  showToast("THUMBING THROUGH · " + next.movie.title);
  return {
    title: next.movie.title,
    artist: next.movie.artist,
    rackId: next.rackId,
    position: peers.indexOf(next) + 1,
    count: peers.length
  };
}
function buildSegment(index, plasterTexture) {
  const group=new THREE.Group();
  group.position.z=index*SEGMENT_LENGTH;
  group.userData.segmentIndex=index;
  group.userData.tapeRecords=[];
  group.userData.wallPosters=[];
  group.userData.rackSections=[];
  group.userData.rackHeaderSigns=[];
  group.userData.collisionBoxes=[];
  // Surface maps are shared across streamed aisles to avoid duplicate GPU uploads.
  const plasterNormal = pbrSurfaces.plaster.normalMap;
  const plasterRoughness = pbrSurfaces.plaster.roughnessMap;
  const woodNormal = pbrSurfaces.wood.normalMap;
  const woodRoughness = pbrSurfaces.wood.roughnessMap;
  const steelNormal = pbrSurfaces.steel.normalMap;
  const steelRoughness = pbrSurfaces.steel.roughnessMap;
  const tileNormal = pbrSurfaces.tile.normalMap;

  const bluePaint=getSharedStoreMaterial("bluePaint",function(){return new THREE.MeshStandardMaterial({color:0x47677d,roughness:.88,normalMap:plasterNormal,roughnessMap:plasterRoughness,normalScale:new THREE.Vector2(.16,.16)});});
  const blueMetal=getSharedStoreMaterial("blueMetal",function(){return new THREE.MeshStandardMaterial({color:0x183f5d,roughness:.46,metalness:.76,normalMap:steelNormal,roughnessMap:steelRoughness,normalScale:new THREE.Vector2(.24,.24)});});
  const darkMetal=getSharedStoreMaterial("darkMetal",function(){return new THREE.MeshStandardMaterial({color:0x111a22,roughness:.48,metalness:.72,normalMap:steelNormal,roughnessMap:steelRoughness,normalScale:new THREE.Vector2(.14,.14)});});
  const binWood=getSharedStoreMaterial("binWood",function(){return new THREE.MeshStandardMaterial({color:0xd9d4c6,roughness:.82,metalness:.015,normalMap:woodNormal,roughnessMap:woodRoughness,normalScale:new THREE.Vector2(.20,.20)});});
  const binInterior=getSharedStoreMaterial("binInterior",function(){return new THREE.MeshStandardMaterial({color:0xaaa99c,roughness:.9,normalMap:tileNormal,normalScale:new THREE.Vector2(.12,.12)});});
  const warmWood=getSharedStoreMaterial("warmWood",function(){return new THREE.MeshStandardMaterial({color:0x70472e,roughness:.70,metalness:.025,normalMap:woodNormal,roughnessMap:woodRoughness,normalScale:new THREE.Vector2(.32,.32)});});
  const frameMetal=getSharedStoreMaterial("frameMetal",function(){return new THREE.MeshStandardMaterial({color:0x263e50,roughness:.42,metalness:.78,normalMap:steelNormal,roughnessMap:steelRoughness,normalScale:new THREE.Vector2(.20,.20)});});
  const glassMaterial=getSharedStoreMaterial("glass",function(){return new THREE.MeshPhysicalMaterial({color:0xc2d8e0,transparent:true,opacity:.24,roughness:.09,metalness:.02,transmission:.20,thickness:.04,ior:1.48,envMapIntensity:.85,side:THREE.DoubleSide,depthWrite:false});});
  scannedMaterialTargets.paint.push(bluePaint);
  scannedMaterialTargets.steel.push(blueMetal, darkMetal, frameMetal);
  scannedMaterialTargets.wood.push(binWood, warmWood);
  scannedMaterialTargets.tile.push(binInterior);
  const spawnSection = Math.round(camera.position.z / SEGMENT_LENGTH);
  const sectionDistance = Math.abs(index - spawnSection);
  // Artwork is instanced by album, so maintain full wall detail throughout the streamed shop.
  const nearDetail = true;
  const farDisplayRows = 2;
  const farDisplayCovers = 4;
  const fastenerMaterial = getSharedStoreMaterial("fastener",function(){return new THREE.MeshStandardMaterial({color:0x9caeb2,metalness:.88,roughness:.27,normalMap:steelNormal,roughnessMap:steelRoughness,normalScale:new THREE.Vector2(.08,.08)});});
  const fastenerGeometry = getCylinderGeometry(.026,.026,.014,20,1,false);
  const washerGeometry = getCylinderGeometry(.043,.043,.009,20,1,false);
  const rubberMaterial = getSharedStoreMaterial("rubber",function(){return new THREE.MeshStandardMaterial({color:0x17232a,roughness:.92});});
  const bracketMaterial = getSharedStoreMaterial("bracket",function(){return new THREE.MeshStandardMaterial({color:0x27475b,metalness:.74,roughness:.38,normalMap:steelNormal,roughnessMap:steelRoughness,normalScale:new THREE.Vector2(.15,.15)});});
  scannedMaterialTargets.steel.push(fastenerMaterial, bracketMaterial);
  const rows = physicalRackDefinitions.map(function (rack) {
    return recordLibrary.filter(function (record) {
      return record.rackId === rack.id;
    }).sort(function (a, b) {
      return a.title.localeCompare(b.title);
    });
  });
  for(const side of [-1,1]){
    const rackX = side * 2.34;
    const sideOffset = side > 0 ? 1 : 0;
    const rowIndex = (Math.abs(index) * 2 + sideOffset) % physicalRackDefinitions.length;
    const rack = physicalRackDefinitions[rowIndex];
    const records = (rows[rowIndex] || []).slice(0, 6);
    const physicalRecords = records.concat(records);
    const headerSign = addRackHeaderSign(group, rack, rackX);
    group.userData.rackSections.push({
      side: side,
      rackId: rack.id,
      label: rack.label,
      albumCount: records.length,
      physicalCopyCount: physicalRecords.length,
      albumIds: records.map(function (record) { return record.releaseGroupMbid || record.code || record.title; }),
      albumTitles: records.map(function (record) { return record.title; }),
      hasHeaderSign: Boolean(headerSign)
    });
    addBox(group,[.10,.14,SEGMENT_LENGTH],[side*3.72,2.16,0],warmWood,false);
    addBox(group,[.10,.14,SEGMENT_LENGTH],[side*3.72,3.28,0],warmWood,false);
    addBox(group,[.10,.10,SEGMENT_LENGTH],[side*3.72,4.02,0],bluePaint,false);
    addBox(group,[.05,.05,SEGMENT_LENGTH],[side*3.78,2.06,0],frameMetal,false);
    addBox(group,[.05,.05,SEGMENT_LENGTH],[side*3.78,3.18,0],frameMetal,false);

    for(let displayRow=0;displayRow<farDisplayRows;displayRow++){
      const y=2.66+displayRow*1.02;
      for(let cover=0;cover<farDisplayCovers;cover++){
        const posterRecord = records.length ?
          records[(cover + displayRow * 2) % records.length] :
          recordLibrary[Math.abs(index * 7 + cover * 3 + displayRow * 11 + (side + 1) * 5) % recordLibrary.length];
        const recordIndex = recordLibrary.indexOf(posterRecord);
        const backingMaterial=getSharedStoreMaterial("wallBacking",function(){return new THREE.MeshStandardMaterial({color:0x423b31,roughness:.84,metalness:.08});});
        const backing=new THREE.Mesh(getBoxGeometry(.88,.88,.045),backingMaterial);
        backing.position.set(side*3.64,y,-1.55+cover*1.03);backing.rotation.y=side<0?Math.PI/2:-Math.PI/2;group.add(backing);
        const sleeveMaterial=getSharedStoreMaterial("wallSleeve:"+recordIndex,function(){return new THREE.MeshPhysicalMaterial({
          map:posterTextures[recordIndex],roughness:.88,metalness:0,side:THREE.DoubleSide,
          normalMap:plasterNormal,roughnessMap:plasterRoughness,normalScale:new THREE.Vector2(.035,.035),
          clearcoat:.10,clearcoatRoughness:.75
        });});
        group.userData.wallPosters.push({
          movieIndex: recordIndex,
          material: sleeveMaterial,
          x: side * 3.62,
          y: y,
          localZ: -1.55 + cover * 1.03,
          rotationY: side < 0 ? Math.PI / 2 : -Math.PI / 2,
          mesh: null,
          instanceId: -1
        });
      }
    }
    if(nearDetail && Math.abs(index)%3===0){addGoldRecord(group,side,-.72,3.65);addGoldRecord(group,side,1.34,3.65);}
    else if(nearDetail && Math.abs(index)%3===1){
      const noticeRecord = records.length ?
        records[(Math.abs(index) + sideOffset) % records.length] :
        recordLibrary[(Math.abs(index) * 3 + (side + 1)) % recordLibrary.length];
      const noticeIndex = recordLibrary.indexOf(noticeRecord);
      const frame=new THREE.Mesh(getBoxGeometry(.08,.84,.68),new THREE.MeshStandardMaterial({color:0x3e382f,roughness:.72}));
      frame.position.set(side*3.99,3.64,.35);group.add(frame);
      const notice=new THREE.Mesh(getPlaneGeometry(.62,.78),new THREE.MeshBasicMaterial({map:posterTextures[noticeIndex],side:THREE.DoubleSide}));
      notice.position.set(side*3.945,3.64,.35);notice.rotation.y=side<0?Math.PI/2:-Math.PI/2;group.add(notice);
    }

    group.userData.collisionBoxes.push({
      minX: Math.min(side * 1.42, side * 3.30),
      maxX: Math.max(side * 1.42, side * 3.30),
      minZ: -2.18,
      maxZ: 2.18
    });
    addRoundedBox(group,[1.88,.11,4.34],[rackX,.42,0],binInterior,false,.035);
    addRoundedBox(group,[1.88,.07,4.34],[rackX,.50,0],binWood,false,.022);
    addRoundedBox(group,[.08,.24,4.34],[side*1.42,.66,0],binWood,false,.025);
    addRoundedBox(group,[.08,.24,4.34],[side*3.26,.66,0],binWood,false,.025);
    addRoundedBox(group,[1.88,.24,.08],[rackX,.66,-2.14],binWood,false,.026);
    addRoundedBox(group,[1.88,.24,.08],[rackX,.66,2.14],binWood,false,.026);
    addRoundedBox(group,[.06,.06,4.30],[side*1.42,.82,0],warmWood,false,.018);
    addRoundedBox(group,[.06,.06,4.30],[side*3.26,.82,0],warmWood,false,.018);
    for(const z of [-1.76,0,1.76]){
      for(const xOffset of [-.80,.80])addRoundedBox(group,[.075,.44,.075],[side*(2.34+xOffset),.20,z],blueMetal,false,.018);
      addRoundedBox(group,[1.72,.055,.06],[rackX,.10,z],blueMetal,false,.015);
    }
    addRoundedBox(group,[.055,.18,4.25],[side*1.40,.18,0],blueMetal,false,.014);
    // Recessed feet, steel corner plates and captive fasteners add close-up realism.
    for(const z of [-1.94,1.94]){
      for(const y of [.66,1.12]){
        const washer = new THREE.Mesh(washerGeometry, bracketMaterial);
        washer.rotation.z = Math.PI/2; washer.position.set(side*1.365,y,z); group.add(washer);
        const screw = new THREE.Mesh(fastenerGeometry,fastenerMaterial);
        screw.rotation.z = Math.PI/2; screw.position.set(side*1.355,y,z); group.add(screw);
      }
    }
    for(const z of [-1.76,0,1.76]){
      const foot = addRoundedBox(group,[.16,.09,.22],[side*2.34,.075,z],rubberMaterial,false,.035);
      foot.castShadow = false;
    }
    for(const z of [-1.92,1.92]) addRoundedBox(group,[.12,.34,.055],[side*1.36,.86,z],bracketMaterial,false,.018);
    const stockSpacing = LP_STOCK_SLOT_PITCH;
    for (let col = 0; col < physicalRecords.length; col++) {
      const record = physicalRecords[col];
      const movieIndex = recordLibrary.indexOf(record);
      const item = {
        movie: record,
        canvas: posterCanvases[movieIndex],
        movieIndex: movieIndex,
        isFrontCover: true,
        side: side,
        localX: side * 1.89,
        localY: .72,
        localZ: LP_STOCK_START_Z + col * stockSpacing,
        frontRotationY: side < 0 ? Math.PI / 2 : -Math.PI / 2,
        rackId: rack.id,
        rackLabel: rack.label,
        rackSide: side,
        slotIndex: col,
        stockCopyIndex: col >= records.length ? 1 : 0,
        rackLean: side * -.035,
        segment: group,
        anomaly: false,
        anomalyIndex: -1,
        markerMesh: null,
        frontMesh: null,
        frontInstanceId: -1,
        bodyInstanceId: -1,
        focusPull: 0,
        browseShift: 0,
        browseYaw: 0,
        isHeld: false
      };
      group.userData.tapeRecords.push(item);
      allTapes.push(item);
    }
    const dividerLetters = records.slice(1).map(function (record) {
      return String(record.title || "?").trim().charAt(0).toUpperCase() || "?";
    });
    for (let dividerIndex = 0; dividerIndex < physicalRecords.length - 1; dividerIndex++) {
      const currentInitial = String(physicalRecords[dividerIndex].title || "?").trim().charAt(0).toUpperCase();
      const label = String(physicalRecords[dividerIndex + 1].title || "?").trim().charAt(0).toUpperCase() || "?";
      if (currentInitial === label) continue;
      const divider = new THREE.Mesh(getRackDividerGeometry(label), getRackDividerMaterial());
      const dividerZ = LP_STOCK_START_Z + (dividerIndex + .5) * stockSpacing;
      divider.position.set(side * 1.47, .99, dividerZ);
      divider.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(divider);
    }
    group.userData.rackSections[group.userData.rackSections.length - 1].dividerLetters = dividerLetters;
    if(side>0){
      const pane=new THREE.Mesh(getPlaneGeometry(4.18,1.72),glassMaterial);
      pane.position.set(4.20,2.80,0);pane.rotation.y=-Math.PI/2;group.add(pane);
      for(const z of [-2.08,-1.04,0,1.04,2.08])addBox(group,[.09,1.86,.075],[4.13,2.80,z],frameMetal,false);
      for(const y of [1.90,2.78,3.70])addBox(group,[.09,.07,4.25],[4.13,y,0],frameMetal,false);
      addBox(group,[.22,.10,4.22],[4.02,1.86,0],warmWood,false);
    }
  }

  buildEntranceRecordCrates(group, index);

  // Occasional central islands reproduce the dense browsing tables in the reference shop.
  if(index<0&&Math.abs(index)<=4&&Math.abs(index)%3===1){
    group.userData.collisionBoxes.push({minX:-.74,maxX:.74,minZ:-2.11,maxZ:2.11});
    const islandWood=new THREE.MeshStandardMaterial({color:0xd9d3c4,roughness:.9});
    const islandBase=new THREE.MeshStandardMaterial({color:0x1b4562,roughness:.55,metalness:.6});
    addBox(group,[1.48,.10,4.22],[0,.42,0],binInterior,false);
    addBox(group,[1.48,.08,4.22],[0,.51,0],islandWood,false);
    addBox(group,[.08,.78,4.22],[-.74,.86,0],islandWood,false);
    addBox(group,[.08,.78,4.22],[.74,.86,0],islandWood,false);
    addBox(group,[1.48,.78,.08],[0,.86,-2.08],islandWood,false);
    addBox(group,[1.48,.78,.08],[0,.86,2.08],islandWood,false);
    for(const z of [-1.6,0,1.6]){
      addBox(group,[.07,.42,.07],[-.62,.20,z],islandBase,false);
      addBox(group,[.07,.42,.07],[.62,.20,z],islandBase,false);
      addBox(group,[1.25,.05,.06],[0,.09,z],islandBase,false);
    }
    const islandRecords=recordLibrary.slice().sort(function(a,b){return a.title.localeCompare(b.title);});
    for(let n=0;n<3;n++){
      const record=islandRecords[(Math.abs(index)*3+n*5)%islandRecords.length];
      const movieIndex=recordLibrary.indexOf(record);
      const item={
        movie:record,canvas:posterCanvases[movieIndex],movieIndex:movieIndex,isFrontCover:true,side:0,
        localX:-.35+n*.35,localY:.72,localZ:-1.84,frontRotationY:0,segment:group,
        rackId:"new-arrivals",rackLabel:"NEW ARRIVALS",rackSide:0,slotIndex:n,stockCopyIndex:0,
        anomaly:false,anomalyIndex:-1,markerMesh:null,frontMesh:null,frontInstanceId:-1,bodyInstanceId:-1,
        focusPull:0,browseShift:0,browseYaw:0,isHeld:false
      };
      group.userData.tapeRecords.push(item);allTapes.push(item);
    }
    const islandSign=new THREE.Mesh(getPlaneGeometry(1.14,.20),new THREE.MeshBasicMaterial({map:makeDividerTexture("NEW ARRIVALS",Math.abs(index))}));
    islandSign.position.set(0,1.03,-1.98);group.add(islandSign);
  }
  addBox(group,[.20,.08,2.18],[0,4.34,0],darkMetal,false)
  const luminaireHousing = getSharedStoreMaterial("luminaireHousing",function(){return new THREE.MeshStandardMaterial({color:0x263e50,metalness:.72,roughness:.38,normalMap:steelNormal,roughnessMap:steelRoughness});});
  scannedMaterialTargets.steel.push(luminaireHousing);
  addRoundedBox(group,[.54,.12,2.42],[0,4.34,0],luminaireHousing,false,.045);
  const diffuserMaterial = getSharedStoreMaterial("diffuser",function(){return new THREE.MeshPhysicalMaterial({color:0xfff6df,emissive:0xffe6bd,emissiveIntensity:1.0,roughness:.32,metalness:0,clearcoat:.55,clearcoatRoughness:.2});});
  const tubeMaterial=getSharedStoreMaterial("tube",function(){return new THREE.MeshStandardMaterial({color:0xfff9e9,emissive:0xffedcf,emissiveIntensity:1.55,roughness:.30,metalness:0});});
  const diffuser = new THREE.Mesh(getBoxGeometry(.34,.018,2.20),diffuserMaterial);
  diffuser.position.set(0,4.275,0);group.add(diffuser);
  for(const x of [-.105,.105]){
    const tube = new THREE.Mesh(getCylinderGeometry(.026,.026,1.98,24,1,false),tubeMaterial);
    tube.rotation.x = Math.PI/2; tube.position.set(x,4.29,0); group.add(tube);
    for(const z of [-.99,.99]){
      const clip = new THREE.Mesh(getCylinderGeometry(.035,.035,.075,16),luminaireHousing);
      clip.rotation.x = Math.PI/2; clip.position.set(x,4.29,z); group.add(clip);
    }
  }
  const ceilingLight=new THREE.PointLight(index%3===0?0xd4e8f4:0xfff3da,1.35,15,1.55);
  ceilingLight.visible=sectionDistance<=3;
  ceilingLight.position.set(0,3.98,0);group.add(ceilingLight);group.userData.ceilingLight=ceilingLight;group.userData.baseLightIntensity=ceilingLight.visible?ceilingLight.intensity:0;ceilingLight.intensity=group.userData.baseLightIntensity;
  if(Math.abs(index)%4===0)addWorldSign(group,"BUY · SELL · TRADE",[3.43,3.93,-SEGMENT_LENGTH*.30],-Math.PI/2,1.55,.30,"#e1bd73");
  if(Math.abs(index)%5===2)addWorldSign(group,"VINYL · LP · STEREO",[-3.43,3.92,SEGMENT_LENGTH*.30],Math.PI/2,1.65,.32,"#9db9ca");
  if(Math.abs(index)%7===3)addNeonSign(group,-SEGMENT_LENGTH*.34);

  // Only nearby structure casts dynamic shadows; distant streamed sections remain cheap.
  const shadowMaterials = new Set([binWood, warmWood, blueMetal, frameMetal]);
  group.traverse(function (object) {
    if (object.isMesh && shadowMaterials.has(object.material)) {
      object.userData.storeShadowCandidate = true;
      object.castShadow = !isTouchDevice && sectionDistance <= 2;
      object.receiveShadow = true;
    }
  });

  // Cache a broad-phase collision AABB once. Per-frame movement can skip every
  // segment and crate that is nowhere near the player's current Z/X coordinates.
  if (group.userData.collisionBoxes.length) {
    const bounds = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
    group.userData.collisionBoxes.forEach(function (box) {
      bounds.minX = Math.min(bounds.minX, box.minX);
      bounds.maxX = Math.max(bounds.maxX, box.maxX);
      bounds.minZ = Math.min(bounds.minZ, box.minZ);
      bounds.maxZ = Math.max(bounds.maxZ, box.maxZ);
    });
    group.userData.collisionBounds = bounds;
  }

  // Hundreds of fixed rack pieces share a small material palette; consolidate them
  // once at load time instead of submitting every plank, bracket and frame per frame.
  consolidateSegmentMeshes(group, shadowMaterials);
  return group;
}

function updateTapeMarkerPosition(record) {
  if (!record.markerMesh) return;
  const normalX = record.side < 0 ? 1 : (record.side > 0 ? -1 : 0);
  const x = record.localX + normalX * (.004 + (record.focusPull || 0));
  const z = record.segment.position.z + record.localZ + (record.browseShift || 0);
  record.markerMesh.position.set(x, record.isHeld ? -100 : record.localY, z);
  record.markerMesh.rotation.y = record.frontRotationY + (record.browseYaw || 0);
  record.markerMesh.visible = !record.isHeld;
}

function updateTapeRecordMatrices(record, touchedMeshes) {
  const worldZ = record.segment.position.z + record.localZ + (record.browseShift || 0);
  const normalX = record.side < 0 ? 1 : (record.side > 0 ? -1 : 0);
  const pull = record.focusPull || 0;
  const visibleY = record.isHeld ? -100 : record.localY;
  const unitScale = new THREE.Vector3(1, 1, 1);
  const bodyPosition = new THREE.Vector3(record.localX + normalX * pull, visibleY, worldZ);
  const bodyQuaternion = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(record.rackLean || 0, record.frontRotationY + (record.browseYaw || 0), 0)
  );
  const bodyMatrix = new THREE.Matrix4().compose(bodyPosition, bodyQuaternion, unitScale);
  tapeBodyMesh.setMatrixAt(record.bodyInstanceId, bodyMatrix);

  const frontX = record.localX + normalX * (pull + (normalX ? .004 : 0));
  const frontPosition = new THREE.Vector3(frontX, visibleY, worldZ);
  const frontMatrix = new THREE.Matrix4().compose(frontPosition, bodyQuaternion.clone(), unitScale);
  record.frontMesh.setMatrixAt(record.frontInstanceId, frontMatrix);
  touchedMeshes.add(record.frontMesh);
  updateTapeMarkerPosition(record);
}

function syncTapeRecordMatrix(record) {
  if (!record || !tapeBodyMesh || !record.frontMesh) return;
  const touched = new Set();
  updateTapeRecordMatrices(record, touched);
  tapeBodyMesh.instanceMatrix.needsUpdate = true;
  touched.forEach(function (mesh) { mesh.instanceMatrix.needsUpdate = true; });
}

function updateRackBrowseMotion(delta) {
  if (!rackMotionRecords.size) return;
  const response = 1 - Math.exp(-Math.max(0, delta) * 15);
  Array.from(rackMotionRecords).forEach(function (record) {
    const targetPull = record === tapeFocus && !record.isHeld ? .075 : 0;
    const beforePull = record.focusPull || 0;
    const beforeShift = record.browseShift || 0;
    const beforeYaw = record.browseYaw || 0;
    record.focusPull = beforePull + (targetPull - beforePull) * response;
    const damping = Math.exp(-Math.max(0, delta) * 10.5);
    record.browseShift = beforeShift * damping;
    record.browseYaw = beforeYaw * damping;
    if (Math.abs(record.focusPull - beforePull) > .0005 ||
        Math.abs(record.browseShift - beforeShift) > .0005 ||
        Math.abs(record.browseYaw - beforeYaw) > .0005) {
      syncTapeRecordMatrix(record);
    }
    if (Math.abs(record.focusPull - targetPull) < .001 &&
        Math.abs(record.browseShift) < .002 && Math.abs(record.browseYaw) < .002) {
      record.focusPull = targetPull;
      record.browseShift = 0;
      record.browseYaw = 0;
      if (targetPull === 0) rackMotionRecords.delete(record);
    }
  });
}

function setTapeFocus(record) {
  if (tapeFocus === record) return;
  if (tapeFocus) rackMotionRecords.add(tapeFocus);
  tapeFocus = record || null;
  if (tapeFocus) rackMotionRecords.add(tapeFocus);
}

function updateTapeInstancesForSegment(segment) {
  if (!tapeBodyMesh || !segment.userData.tapeRecords) return;
  const touchedMeshes = new Set();
  segment.userData.tapeRecords.forEach(function (record) {
    updateTapeRecordMatrices(record, touchedMeshes);
  });
  tapeBodyMesh.instanceMatrix.needsUpdate = true;
  touchedMeshes.forEach(function (mesh) { mesh.instanceMatrix.needsUpdate = true; });
}

function writeWallPosterMatrix(poster, segment, matrix) {
  const position = new THREE.Vector3(poster.x, poster.y, segment.position.z + poster.localZ);
  const quaternion = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 1, 0),
    poster.rotationY
  );
  matrix.compose(position, quaternion, new THREE.Vector3(1, 1, 1));
}

function updateWallPosterInstancesForSegment(segment) {
  const touchedMeshes = new Set();
  const matrix = new THREE.Matrix4();
  (segment.userData.wallPosters || []).forEach(function (poster) {
    if (!poster.mesh) return;
    writeWallPosterMatrix(poster, segment, matrix);
    poster.mesh.setMatrixAt(poster.instanceId, matrix);
    touchedMeshes.add(poster.mesh);
  });
  touchedMeshes.forEach(function (mesh) { mesh.instanceMatrix.needsUpdate = true; });
}

function buildWallPosterInstances() {
  const byAlbum = new Map();
  segmentGroups.forEach(function (segment) {
    (segment.userData.wallPosters || []).forEach(function (poster) {
      if (!byAlbum.has(poster.movieIndex)) byAlbum.set(poster.movieIndex, []);
      byAlbum.get(poster.movieIndex).push({ poster: poster, segment: segment });
    });
  });
  byAlbum.forEach(function (entries) {
    if (!entries.length) return;
    const mesh = new THREE.InstancedMesh(getPlaneGeometry(.79, .79), entries[0].poster.material, entries.length);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    const matrix = new THREE.Matrix4();
    entries.forEach(function (entry, instanceId) {
      entry.poster.mesh = mesh;
      entry.poster.instanceId = instanceId;
      writeWallPosterMatrix(entry.poster, entry.segment, matrix);
      mesh.setMatrixAt(instanceId, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.userData.posterCount = entries.length;
    mesh.userData.movieIndex = entries[0].poster.movieIndex;
    scene.add(mesh);
    wallPosterInstancedMeshes.push(mesh);
  });
}

function buildInstancedTapes() {
  const groups = new Map();
  allTapes.forEach(function (record, bodyIndex) {
    record.bodyInstanceId = bodyIndex;
    const variant = record.isFrontCover ? "cover" : "spine";
    const key = record.movieIndex + ":" + variant;
    if (!groups.has(key)) {
      groups.set(key, { key: key, movieIndex: record.movieIndex, variant: variant, records: [] });
    }
    groups.get(key).records.push(record);
  });

  tapeBodyMesh = new THREE.InstancedMesh(tapeBodyGeometry, tapeBodyMaterial, allTapes.length);
  tapeBodyMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  tapeBodyMesh.frustumCulled = false;
  tapeBodyMesh.castShadow = false;
  tapeBodyMesh.receiveShadow = true;
  tapeBodyMaterial.normalMap = pbrSurfaces.wood.normalMap;
  tapeBodyMaterial.roughnessMap = pbrSurfaces.wood.roughnessMap;
  tapeBodyMaterial.normalScale.set(.12, .12);
  tapeBodyMaterial.needsUpdate = true;
  scene.add(tapeBodyMesh);

  groups.forEach(function (group) {
    const texture = group.variant === "cover" ? posterTextures[group.movieIndex] : spineTextures[group.movieIndex];
    const material = new THREE.MeshPhysicalMaterial({
      map: texture,
      color: 0xffffff,
      roughness: .82,
      metalness: .008,
      normalMap: pbrSurfaces.plaster.normalMap,
      roughnessMap: pbrSurfaces.plaster.roughnessMap,
      normalScale: new THREE.Vector2(.035, .035),
      clearcoat: .12,
      clearcoatRoughness: .72,
      side: THREE.DoubleSide
    });
    const mesh = new THREE.InstancedMesh(tapeFrontGeometry, material, group.records.length);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.userData.movieIndex = group.movieIndex;
    mesh.userData.variant = group.variant;
    mesh.userData.items = group.records;
    group.records.forEach(function (record, instanceId) {
      record.frontMesh = mesh;
      record.frontInstanceId = instanceId;
    });
    tapeInstancedGroups.set(group.key, mesh);
    tapeMeshes.push(mesh);
    scene.add(mesh);
  });

  segmentGroups.forEach(updateTapeInstancesForSegment);
  tapeBodyMesh.instanceMatrix.needsUpdate = true;
  tapeMeshes.forEach(function (mesh) { mesh.instanceMatrix.needsUpdate = true; });
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { toast.classList.remove("visible"); }, 2400);
}

function updateAnomalyCounter() {
  anomalyCounter.innerHTML = "RARE FINDS <strong>" + anomalyFound.size + " / 38</strong>";
}

function collectAnomaly(index) {
  if (anomalyFound.has(index)) return;
  anomalyFound.add(index);
  if (anomalyMeshes[index]) anomalyMeshes[index].visible = false;
  updateAnomalyCounter();
  showToast("RARE PRESSING FOUND · " + anomalyFound.size + " / 38");
  if (anomalyFound.size === 38) showToast("ALL 38 RARE PRESSINGS FOUND. NICE DIGGING.");
}

function makeBackCoverTexture(record, index) {
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=512;
  const ctx=canvas.getContext("2d");const colors=palette[index%palette.length];
  const gradient=ctx.createLinearGradient(0,0,512,512);
  gradient.addColorStop(0,colors[0]);gradient.addColorStop(.55,"#e2ddcc");gradient.addColorStop(1,colors[1]);
  ctx.fillStyle=gradient;ctx.fillRect(0,0,512,512);
  ctx.strokeStyle="rgba(33,39,41,.65)";ctx.lineWidth=5;ctx.strokeRect(18,18,476,476);
  ctx.fillStyle="#1d2529";ctx.font="700 23px monospace";ctx.fillText("MIDNIGHT RECORDS",38,60);
  ctx.fillStyle=colors[2];ctx.fillRect(38,77,436,4);
  ctx.fillStyle="#172027";ctx.font="900 31px Arial";ctx.fillText(record.title,38,132,436);
  ctx.fillStyle="#253038";ctx.font="700 18px monospace";ctx.fillText(String(record.artist||"").toUpperCase(),38,163,436);
  ctx.fillStyle="#283238";ctx.font="600 15px monospace";ctx.fillText("SIDE A",38,207);ctx.fillText("SIDE B",270,207);
  ctx.font="400 14px Arial";
  const drawTracks=function(text,x,y,width){
    const tracks=String(text||"").split(" · ");let line="",lineY=y;
    tracks.forEach(function(track,i){
      const candidate=(line+"   "+(i+1)+". "+track).trim();
      if(ctx.measureText(candidate).width>width&&line){ctx.fillText(line,x,lineY);lineY+=24;line=(i+1)+". "+track;}else line=candidate;
    });
    if(line)ctx.fillText(line,x,lineY);
  };
  drawTracks(record.sideA,38,236,205);drawTracks(record.sideB,270,236,205);
  ctx.strokeStyle="rgba(35,42,45,.4)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(38,418);ctx.lineTo(474,418);ctx.stroke();
  ctx.fillStyle="#1b272d";ctx.font="600 14px monospace";
  ctx.fillText(String(record.label||"INDEPENDENT PRESSING").toUpperCase(),38,447,340);
  ctx.fillText(String(record.year||"")+"  ·  33⅓ RPM  ·  12-INCH LP",38,475,436);
  for(let n=0;n<34;n++)ctx.fillRect(412+n*1.6,438,1+(n%4===0?2:0),34);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(isTouchDevice?2:4,renderer.capabilities.getMaxAnisotropy());
  return texture;
}

function makeVinylTexture(record,index){
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=512;
  const ctx=canvas.getContext("2d");ctx.clearRect(0,0,512,512);
  ctx.fillStyle="#101416";ctx.beginPath();ctx.arc(256,256,252,0,Math.PI*2);ctx.fill();
  for(let ring=0;ring<48;ring++){
    ctx.strokeStyle=ring%3===0?"rgba(230,235,226,.13)":"rgba(220,225,222,.055)";
    ctx.lineWidth=ring%3===0?1.5:1;ctx.beginPath();ctx.arc(256,256,82+ring*3.35,0,Math.PI*2);ctx.stroke();
  }
  const colors=palette[index%palette.length];ctx.fillStyle=colors[2];ctx.beginPath();ctx.arc(256,256,80,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#18232a";ctx.beginPath();ctx.arc(256,256,67,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#efe7d5";ctx.textAlign="center";ctx.font="700 17px monospace";ctx.fillText("MIDNIGHT",256,239);
  ctx.font="900 14px Arial";ctx.fillText(String(record.artist||"").slice(0,23),256,264,115);
  ctx.font="600 12px monospace";ctx.fillText("33⅓ RPM",256,286);
  // A true spindle aperture: the alpha cut-out lets the sleeve behind the
  // record show through, rather than painting a flat black dot on the label.
  ctx.strokeStyle="rgba(255,255,255,.32)";ctx.lineWidth=1.6;
  ctx.beginPath();ctx.arc(256,256,9.5,0,Math.PI*2);ctx.stroke();
  ctx.globalCompositeOperation="destination-out";
  ctx.beginPath();ctx.arc(256,256,6.2,0,Math.PI*2);ctx.fill();
  ctx.globalCompositeOperation="source-over";
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(isTouchDevice?2:4,renderer.capabilities.getMaxAnisotropy());return texture;
}

function buildSelectedTapeDisplay() {
  selectedTapeDisplay=new THREE.Group();selectedTapeDisplay.visible=false;
  const jacketBody = new THREE.Mesh(
    getBoxGeometry(LP_JACKET_SIZE, LP_JACKET_SIZE, .008),
    new THREE.MeshStandardMaterial({
      color: 0x242b2b, roughness: .84, metalness: .008,
      normalMap: pbrSurfaces.wood.normalMap,
      roughnessMap: pbrSurfaces.wood.roughnessMap,
      normalScale: new THREE.Vector2(.09, .09)
    })
  );
  selectedTapeDisplay.add(jacketBody);
  selectedTapeFront = new THREE.Mesh(
    getPlaneGeometry(.309, .309),
    new THREE.MeshStandardMaterial({ map: posterTextures[0], roughness: .78, metalness: 0, side: THREE.DoubleSide })
  );
  selectedTapeFront.position.z = .0045;
  selectedTapeFront.renderOrder = 20;
  selectedTapeDisplay.add(selectedTapeFront);
  selectedTapeBack = new THREE.Mesh(
    getPlaneGeometry(.309, .309),
    new THREE.MeshStandardMaterial({ map: makeBackCoverTexture(recordLibrary[0], 0), roughness: .82, metalness: 0, side: THREE.DoubleSide })
  );
  selectedTapeBack.position.z = -.0045;
  selectedTapeBack.rotation.y = Math.PI;
  selectedTapeBack.renderOrder = 20;
  selectedTapeDisplay.add(selectedTapeBack);
  selectedTapeSpine = new THREE.Mesh(
    getPlaneGeometry(.010, .309),
    new THREE.MeshStandardMaterial({ color: 0xd9d3c3, roughness: .85 })
  );
  selectedTapeSpine.position.set(-.158, 0, 0);
  selectedTapeSpine.rotation.y = -Math.PI / 2;
  selectedTapeSpine.renderOrder = 21;
  selectedTapeDisplay.add(selectedTapeSpine);
  selectedTapeDisc = new THREE.Mesh(
    new THREE.CircleGeometry(.148, 96),
    new THREE.MeshPhysicalMaterial({
      map: makeVinylTexture(recordLibrary[0], 0), transparent: true, side: THREE.DoubleSide,
      roughness: .22, metalness: .16, clearcoat: .72, clearcoatRoughness: .16
    })
  );
  selectedTapeDisc.position.copy(selectedTapeDiscHomePosition);
  selectedTapeDisc.rotation.copy(selectedTapeDiscHomeRotation);
  selectedTapeDisc.renderOrder = 22;
  selectedTapeDisplay.add(selectedTapeDisc);
  camera.add(selectedTapeDisplay);
}

function updateVinylHandlingControls() {
  const extractButton = document.getElementById("extractVinyl");
  const flipButton = document.getElementById("flipCover");
  const discAnimating = Boolean(selectedTapeDiscAnimation);
  const sleeveMoving = Boolean(selectedTapeAnimation && !selectedTapeAnimation.returning);
  if (extractButton) {
    extractButton.disabled = !selectedTapeRecord || sleeveMoving || discAnimating;
    extractButton.setAttribute("aria-pressed", String(selectedTapeDiscExtracted));
    extractButton.innerHTML = selectedTapeDiscExtracted ? "RETURN VINYL <b>↩</b>" : "REMOVE VINYL <b>↗</b>";
  }
  if (flipButton) flipButton.disabled = selectedTapeDiscExtracted || discAnimating || sleeveMoving;
}

function resetSelectedTapeDisc() {
  clearSelectedTapeDiscWatchdog();
  selectedTapeDiscAnimation = null;
  selectedTapeDiscExtracted = false;
  selectedTapeDiscProgress = 0;
  runtimeDiagnostics.discExtractionProgress = 0;
  if (selectedTapeDisc) {
    selectedTapeDisc.position.copy(selectedTapeDiscHomePosition);
    selectedTapeDisc.rotation.copy(selectedTapeDiscHomeRotation);
  }
  updateVinylHandlingControls();
}

function toggleVinylExtraction() {
  if (!selectedTapeDisc || !selectedTapeDisplay || !selectedTapeDisplay.visible || !selectedTapeRecord) return;
  if (selectedTapeAnimation || selectedTapeDiscAnimation) {
    showToast("LET THE SLEEVE SETTLE BEFORE MOVING THE VINYL.");
    return;
  }
  const extracting = !selectedTapeDiscExtracted;
  const targetPosition = (extracting ? selectedTapeDiscExtractedPosition : selectedTapeDiscHomePosition).clone();
  const targetRotation = (extracting ? selectedTapeDiscExtractedRotation : selectedTapeDiscHomeRotation).clone();
  if (prefersReducedMotion) {
    selectedTapeDisc.position.copy(targetPosition);
    selectedTapeDisc.rotation.copy(targetRotation);
    selectedTapeDiscExtracted = extracting;
    selectedTapeDiscProgress = extracting ? 1 : 0;
    runtimeDiagnostics.discExtractionProgress = selectedTapeDiscProgress;
    selectedTapeDiscAnimation = null;
    updateVinylHandlingControls();
  } else {
    selectedTapeDiscAnimation = {
      startTime: performance.now(),
      duration: 720,
      startPosition: selectedTapeDisc.position.clone(),
      targetPosition: targetPosition,
      startRotation: selectedTapeDisc.rotation.clone(),
      targetRotation: targetRotation,
      startProgress: selectedTapeDiscProgress,
      targetProgress: extracting ? 1 : 0,
      extracting: extracting
    };
    armSelectedTapeDiscWatchdog(selectedTapeDiscAnimation);
    selectedTapeDiscExtracted = extracting;
    updateVinylHandlingControls();
  }
  showToast(extracting ?
    "LIFT THE VINYL BY ITS OUTER EDGE · KEEP FINGERS OFF THE GROOVES" :
    "GUIDE THE VINYL BACK INTO ITS PAPER SLEEVE");
}

function updateSelectedTapeDiscAnimation() {
  if (!selectedTapeDiscAnimation || !selectedTapeDisc) return;
  const animation = selectedTapeDiscAnimation;
  const progress = THREE.MathUtils.clamp(
    (performance.now() - animation.startTime) / animation.duration, 0, 1
  );
  const eased = THREE.MathUtils.smoothstep(progress, 0, 1);
  selectedTapeDisc.position.lerpVectors(animation.startPosition, animation.targetPosition, eased);
  selectedTapeDisc.rotation.set(
    THREE.MathUtils.lerp(animation.startRotation.x, animation.targetRotation.x, eased),
    THREE.MathUtils.lerp(animation.startRotation.y, animation.targetRotation.y, eased),
    THREE.MathUtils.lerp(animation.startRotation.z, animation.targetRotation.z, eased)
  );
  selectedTapeDiscProgress = THREE.MathUtils.lerp(animation.startProgress, animation.targetProgress, eased);
  runtimeDiagnostics.discExtractionProgress = Number(selectedTapeDiscProgress.toFixed(3));
  if (progress >= 1) {
    selectedTapeDiscProgress = animation.targetProgress;
    selectedTapeDiscAnimation = null;
    clearSelectedTapeDiscWatchdog();
    updateVinylHandlingControls();
  }
}

function clearSelectedTapePoseWatchdog() {
  if (selectedTapePoseWatchdogTimer !== null) {
    window.clearTimeout(selectedTapePoseWatchdogTimer);
    selectedTapePoseWatchdogTimer = null;
  }
}

function armSelectedTapePoseWatchdog(animation) {
  clearSelectedTapePoseWatchdog();
  if (prefersReducedMotion || !animation || animation.returning) return;
  selectedTapePoseWatchdogTimer = window.setTimeout(function () {
    if (selectedTapeAnimation !== animation) return;
    if (selectedTapeDisplay && selectedTapeDisplay.visible) {
      selectedTapeDisplay.position.copy(animation.targetPosition);
      selectedTapeDisplay.quaternion.copy(animation.targetQuaternion);
      selectedTapeDisplay.scale.setScalar(animation.targetScale);
    }
    selectedTapeAnimation = null;
    selectedTapePoseWatchdogTimer = null;
    updateVinylHandlingControls();
  }, animation.duration + 850);
}

function clearSelectedTapeDiscWatchdog() {
  if (selectedTapeDiscWatchdogTimer !== null) {
    window.clearTimeout(selectedTapeDiscWatchdogTimer);
    selectedTapeDiscWatchdogTimer = null;
  }
}

function armSelectedTapeDiscWatchdog(animation) {
  clearSelectedTapeDiscWatchdog();
  if (prefersReducedMotion || !animation) return;
  selectedTapeDiscWatchdogTimer = window.setTimeout(function () {
    if (selectedTapeDiscAnimation !== animation) return;
    selectedTapeDisc.position.copy(animation.targetPosition);
    selectedTapeDisc.rotation.copy(animation.targetRotation);
    selectedTapeDiscProgress = animation.targetProgress;
    runtimeDiagnostics.discExtractionProgress = Number(selectedTapeDiscProgress.toFixed(3));
    selectedTapeDiscAnimation = null;
    selectedTapeDiscWatchdogTimer = null;
    updateVinylHandlingControls();
  }, animation.duration + 850);
}

function clearSelectedTapeCarryMotion() {
  if (!selectedTapeDisplay) return;
  selectedTapeDisplay.position.sub(selectedTapeCarryAppliedOffset);
  selectedTapeCarryInverseAppliedRotation.copy(selectedTapeCarryAppliedRotation).invert();
  selectedTapeDisplay.quaternion.multiply(selectedTapeCarryInverseAppliedRotation);
  selectedTapeCarryAppliedOffset.set(0, 0, 0);
  selectedTapeCarryAppliedRotation.identity();
}

function resetSelectedTapeCarryMotion() {
  selectedTapeCarryOffset.set(0, 0, 0);
  selectedTapeCarryAppliedOffset.set(0, 0, 0);
  selectedTapeCarryRotation.identity();
  selectedTapeCarryAppliedRotation.identity();
  selectedTapeCarryTargetOffset.set(0, 0, 0);
  selectedTapeCarryTargetRotation.identity();
  selectedTapeCarryPreviousYaw = yaw;
  selectedTapeCarryPreviousPitch = pitch;
  runtimeDiagnostics.tapeCarryOffsetX = 0;
  runtimeDiagnostics.tapeCarryOffsetY = 0;
  runtimeDiagnostics.tapeCarryOffsetZ = 0;
  runtimeDiagnostics.tapeCarryTilt = 0;
}

function updateSelectedTapeCarryMotion(delta) {
  if (!selectedTapeDisplay || !camera) return;
  clearSelectedTapeCarryMotion();
  const dt = THREE.MathUtils.clamp(Number(delta) || 0, 0, .04);
  const heldAndStable = Boolean(selectedTapeRecord && selectedTapeRecord.isHeld &&
    selectedTapeDisplay.visible && !selectedTapeAnimation);
  selectedTapeCarryTargetOffset.set(0, 0, 0);
  selectedTapeCarryTargetRotation.identity();

  let yawRate = 0;
  if (selectedTapeCarryPreviousYaw !== null && dt > .0001) {
    const yawDelta = Math.atan2(
      Math.sin(yaw - selectedTapeCarryPreviousYaw),
      Math.cos(yaw - selectedTapeCarryPreviousYaw)
    );
    yawRate = THREE.MathUtils.clamp(yawDelta / dt, -5.5, 5.5);
  }
  selectedTapeCarryPreviousYaw = yaw;
  selectedTapeCarryPreviousPitch = pitch;

  if (heldAndStable && !prefersReducedMotion && dt > 0) {
    selectedTapeCarryInverseCamera.copy(camera.quaternion).invert();
    selectedTapeCarryLocalVelocity.copy(playerVelocity).applyQuaternion(selectedTapeCarryInverseCamera);
    const speed = Math.min(1, selectedTapeCarryLocalVelocity.length() / 4.5);
    const now = performance.now();
    // Millimetres of damped lag keep the prop attached to both hands while
    // responding to acceleration, lateral steps and quick turns.
    selectedTapeCarryTargetOffset.set(
      THREE.MathUtils.clamp(-selectedTapeCarryLocalVelocity.x * .0042 - yawRate * .0011, -.032, .032),
      Math.sin(now * .008) * speed * .0022,
      THREE.MathUtils.clamp(-selectedTapeCarryLocalVelocity.z * .0046, -.026, .026)
    );
    selectedTapeCarryTargetEuler.set(
      THREE.MathUtils.clamp(-selectedTapeCarryLocalVelocity.z * .0018, -.012, .012),
      THREE.MathUtils.clamp(-yawRate * .00135, -.018, .018),
      THREE.MathUtils.clamp(-selectedTapeCarryLocalVelocity.x * .0028 - yawRate * .00045, -.016, .016)
    );
    selectedTapeCarryTargetRotation.setFromEuler(selectedTapeCarryTargetEuler);
  }

  const follow = dt > 0 ? 1 - Math.exp(-11 * dt) : 0;
  selectedTapeCarryOffset.lerp(selectedTapeCarryTargetOffset, follow);
  selectedTapeCarryRotation.slerp(selectedTapeCarryTargetRotation, follow);
  if (selectedTapeDisplay.visible) {
    selectedTapeDisplay.position.add(selectedTapeCarryOffset);
    selectedTapeDisplay.quaternion.multiply(selectedTapeCarryRotation);
    selectedTapeCarryAppliedOffset.copy(selectedTapeCarryOffset);
    selectedTapeCarryAppliedRotation.copy(selectedTapeCarryRotation);
  }
  runtimeDiagnostics.tapeCarryOffsetX = Number(selectedTapeCarryOffset.x.toFixed(4));
  runtimeDiagnostics.tapeCarryOffsetY = Number(selectedTapeCarryOffset.y.toFixed(4));
  runtimeDiagnostics.tapeCarryOffsetZ = Number(selectedTapeCarryOffset.z.toFixed(4));
  runtimeDiagnostics.tapeCarryTilt = Number(selectedTapeCarryRotation.angleTo(selectedTapeCarryIdentityRotation).toFixed(4));
}

function presentTapeInWorld(record) {
  clearSelectedTapeCarryMotion();
  resetSelectedTapeCarryMotion();
  if (!selectedTapeDisplay || !record) return;
  if (selectedTapeRecord && selectedTapeRecord !== record) finishTapeReturn(selectedTapeRecord);
  selectedTapeRecord = record;
  resetSelectedTapeDisc();
  const movieIndex = record.movieIndex;
  const movie = record.movie;
  selectedTapeFront.material.map = posterTextures[movieIndex] || posterTextures[0];
  const previousDiscTexture = selectedTapeDisc.material.map;
  const nextDiscTexture = makeVinylTexture(movie,movieIndex);
  selectedTapeDisc.material.map = nextDiscTexture;
  if (previousDiscTexture && previousDiscTexture !== nextDiscTexture) previousDiscTexture.dispose();
  selectedTapeDisc.material.needsUpdate = true;
  selectedTapeFront.material.needsUpdate = true;
  const previousBackTexture = selectedTapeBack.material.map;
  const nextBackTexture = makeBackCoverTexture(movie, movieIndex);
  selectedTapeBack.material.map = nextBackTexture;
  if (previousBackTexture && previousBackTexture !== nextBackTexture) previousBackTexture.dispose();
  selectedTapeBack.material.needsUpdate = true;
  selectedTapeSpine.material.color.setHex(0xd8d2c2);
  selectedTapeSpine.material.needsUpdate = true;
  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  record.segment.updateMatrixWorld(true);
  const normalX = record.side < 0 ? 1 : (record.side > 0 ? -1 : 0);
  const worldPosition = record.segment.localToWorld(
    new THREE.Vector3(
      record.localX + normalX * (record.focusPull || 0),
      record.localY,
      record.localZ + (record.browseShift || 0)
    )
  );
  const startPosition = camera.worldToLocal(worldPosition.clone());
  const worldTapeRotation = record.segment.quaternion.clone().multiply(
    new THREE.Quaternion().setFromEuler(
      new THREE.Euler(record.rackLean || 0, record.frontRotationY + (record.browseYaw || 0), 0)
    )
  );
  const startQuaternion = camera.quaternion.clone().invert().multiply(worldTapeRotation);
  const isSmallViewport = window.innerWidth < 760;
  const targetPosition = isSmallViewport ?
    new THREE.Vector3(-.12, -.12, -.70) :
    new THREE.Vector3(-.22, -.12, -.78);
  const targetQuaternion = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(-.025, -.12, -.035, "YXZ")
  );
  selectedTapeDisplay.visible = true;
  selectedTapeDisplay.position.copy(startPosition);
  selectedTapeDisplay.quaternion.copy(startQuaternion);
  selectedTapeDisplay.scale.setScalar(1);
  selectedTapeIsFlipped = false;
  const targetScale = 1;
  record.isHeld = true;
  syncTapeRecordMatrix(record);
  if (prefersReducedMotion) {
    selectedTapeDisplay.position.copy(targetPosition);
    selectedTapeDisplay.quaternion.copy(targetQuaternion);
    selectedTapeDisplay.scale.setScalar(targetScale);
    selectedTapeAnimation = null;
  } else {
    selectedTapeAnimation = {
      startTime: performance.now(),
      duration: 720,
      startPosition: startPosition.clone(),
      targetPosition: targetPosition,
      startQuaternion: startQuaternion.clone(),
      targetQuaternion: targetQuaternion,
      startScale: 1,
      targetScale: targetScale,
      arcHeight: .068,
      arcLateral: -.018,
      currentLiftOffset: 0
    };
    armSelectedTapePoseWatchdog(selectedTapeAnimation);
  }
  updateVinylHandlingControls();
}

function finishTapeReturn(record) {
  clearSelectedTapeCarryMotion();
  resetSelectedTapeCarryMotion();
  clearSelectedTapePoseWatchdog();
  if (returnWatchdogTimer !== null) {
    window.clearTimeout(returnWatchdogTimer);
    returnWatchdogTimer = null;
  }
  if (selectedTapeDisplay) selectedTapeDisplay.visible = false;
  if (record) {
    record.isHeld = false;
    syncTapeRecordMatrix(record);
    lastRackReturn = {
      title: record.movie.title,
      rackId: record.rackId || "new-arrivals",
      segmentIndex: record.segment.userData.segmentIndex,
      slotIndex: Number.isInteger(record.slotIndex) ? record.slotIndex : null,
      stockCopyIndex: Number.isInteger(record.stockCopyIndex) ? record.stockCopyIndex : null,
      restored: !record.isHeld
    };
  }
  if (selectedTapeRecord === record) selectedTapeRecord = null;
  selectedTapeAnimation = null;
  resetSelectedTapeDisc();
}

function beginTapeReturnAnimation() {
  clearSelectedTapeCarryMotion();
  resetSelectedTapeCarryMotion();
  clearSelectedTapePoseWatchdog();
  const record = selectedTapeRecord;
  if (!record || !selectedTapeDisplay || !selectedTapeDisplay.visible || prefersReducedMotion) {
    finishTapeReturn(record);
    return;
  }
  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  record.segment.updateMatrixWorld(true);
  const normalX = record.side < 0 ? 1 : (record.side > 0 ? -1 : 0);
  const worldPosition = record.segment.localToWorld(
    new THREE.Vector3(
      record.localX + normalX * (record.focusPull || 0),
      record.localY,
      record.localZ + (record.browseShift || 0)
    )
  );
  const targetPosition = camera.worldToLocal(worldPosition.clone());
  const worldRotation = record.segment.quaternion.clone().multiply(
    new THREE.Quaternion().setFromEuler(
      new THREE.Euler(record.rackLean || 0, record.frontRotationY + (record.browseYaw || 0), 0)
    )
  );
  const targetQuaternion = camera.quaternion.clone().invert().multiply(worldRotation);
  selectedTapeAnimation = {
    startTime: performance.now(),
    duration: 520,
    startPosition: selectedTapeDisplay.position.clone(),
    targetPosition: targetPosition,
    startQuaternion: selectedTapeDisplay.quaternion.clone(),
    targetQuaternion: targetQuaternion,
    startScale: selectedTapeDisplay.scale.x,
    targetScale: 1,
    returning: true,
    record: record,
    arcHeight: .034,
    arcLateral: .012,
    currentLiftOffset: 0
  };
  const returnAnimation = selectedTapeAnimation;
  if (returnWatchdogTimer !== null) window.clearTimeout(returnWatchdogTimer);
  // If the browser temporarily throttles or suspends the render loop, do not
  // leave the sleeve permanently floating in the player's hand.
  returnWatchdogTimer = window.setTimeout(function () {
    if (selectedTapeAnimation !== returnAnimation || !returnAnimation.returning) return;
    if (selectedTapeDisplay && selectedTapeDisplay.visible) {
      selectedTapeDisplay.position.copy(returnAnimation.targetPosition);
      selectedTapeDisplay.quaternion.copy(returnAnimation.targetQuaternion);
      selectedTapeDisplay.scale.setScalar(returnAnimation.targetScale);
    }
    finishTapeReturn(record);
  }, returnAnimation.duration + 900);
  showToast("RETURNING TO ORIGINAL CRATE · " + record.movie.title);
}

function updateSelectedTapeAnimation() {
  clearSelectedTapeCarryMotion();
  if (!selectedTapeAnimation || !selectedTapeDisplay) return;
  const animation = selectedTapeAnimation;
  const progress = THREE.MathUtils.clamp((performance.now() - animation.startTime) / animation.duration, 0, 1);
  // Smoothstep starts and stops with zero velocity, avoiding the slight snap of
  // a cubic ease-out when a sleeve first leaves the crowded rack.
  const eased = THREE.MathUtils.smoothstep(progress, 0, 1);
  selectedTapeDisplay.position.lerpVectors(animation.startPosition, animation.targetPosition, eased);
  // A real sleeve clears the tops of neighbouring jackets before it turns into
  // the inspection position. The return path uses a smaller arc to lower it
  // back into its exact slot instead of travelling through the crate wall.
  const handlingLift = Math.sin(Math.PI * eased) * (animation.arcHeight || 0);
  const handlingLateral = Math.sin(Math.PI * eased) * (animation.arcLateral || 0);
  animation.currentLiftOffset = handlingLift;
  selectedTapeDisplay.position.y += handlingLift;
  selectedTapeDisplay.position.x += handlingLateral;
  selectedTapeDisplay.quaternion.slerpQuaternions(animation.startQuaternion, animation.targetQuaternion, eased);
  const scale = THREE.MathUtils.lerp(animation.startScale, animation.targetScale, eased);
  selectedTapeDisplay.scale.setScalar(scale);
  if (progress >= 1) {
    if (animation.returning) {
      finishTapeReturn(animation.record);
      if (gameStarted && !isTouchDevice && !e2eMode) requestGamePointerLock();
    } else {
      selectedTapeAnimation = null;
      clearSelectedTapePoseWatchdog();
      updateVinylHandlingControls();
    }
  }
}

function toggleCoverSide() {
  if (!selectedTapeDisplay || !selectedTapeDisplay.visible) return;
  if (selectedTapeAnimation) {
    showToast("LET THE SLEEVE SETTLE BEFORE TURNING IT OVER.");
    return;
  }
  if (selectedTapeDiscExtracted || selectedTapeDiscAnimation) {
    showToast("RETURN THE VINYL TO ITS SLEEVE BEFORE FLIPPING SIDES.");
    return;
  }
  clearSelectedTapeCarryMotion();
  resetSelectedTapeCarryMotion();
  const button = document.getElementById("flipCover");
  selectedTapeIsFlipped = !selectedTapeIsFlipped;
  const currentPosition = selectedTapeDisplay.position.clone();
  const currentQuaternion = selectedTapeDisplay.quaternion.clone();
  const spin = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 1, 0),
    selectedTapeIsFlipped ? Math.PI : -Math.PI
  );
  const targetQuaternion = currentQuaternion.clone().multiply(spin);
  if (prefersReducedMotion) {
    selectedTapeDisplay.quaternion.copy(targetQuaternion);
    selectedTapeAnimation = null;
  } else {
    selectedTapeAnimation = {
      startTime: performance.now(),
      duration: 560,
      startPosition: currentPosition.clone(),
      targetPosition: currentPosition.clone(),
      startQuaternion: currentQuaternion,
      targetQuaternion: targetQuaternion,
      startScale: selectedTapeDisplay.scale.x,
      targetScale: selectedTapeDisplay.scale.x
    };
    armSelectedTapePoseWatchdog(selectedTapeAnimation);
  }
  button.setAttribute("aria-pressed", String(selectedTapeIsFlipped));
  button.innerHTML = selectedTapeIsFlipped ? "VIEW A-SIDE <b>↻</b>" : "FLIP RECORD <b>↻</b>";
  updateVinylHandlingControls();
  document.getElementById("detailCoverFrame").classList.toggle("is-flipped", selectedTapeIsFlipped);
}

function openTape(tape) {
  if (!tape || !tape.movie) return;
  if (tapeModal.hidden) tapeReturnFocus = document.activeElement;
  if (selectedTapeAnimation && selectedTapeAnimation.returning) finishTapeReturn(selectedTapeRecord);
  releaseGameplayInputs();
  const record=tape.movie;
  const cover=document.getElementById("detailCover");
  cover.src=record.coverUrl||tape.canvas.toDataURL("image/png");
  cover.alt = record.title + " album sleeve by " + record.artist;
  cover.style.objectPosition=record.coverPosition||"center center";
  cover.onerror=function(){
    this.onerror=null;
    this.src=tape.canvas.toDataURL("image/png");
    this.style.objectPosition="center center";
    document.getElementById("detailCoverFrame").classList.remove("has-source-art");
  };

  document.getElementById("detailCoverFrame").classList.toggle("has-source-art",Boolean(record.coverUrl));
  document.getElementById("coverSticker").hidden=!record.staffPick;
  document.getElementById("coverHeart").hidden=!record.staffPick;
  document.getElementById("coverPromo").hidden=!record.staffPick;
  document.getElementById("detailTitle").textContent=record.title;
  document.getElementById("detailCode").textContent="RECORD INFO · "+(record.code||"MR-000");
  document.getElementById("detailRented").textContent=record.catalogueStatus||"BROWSE COPY";
  document.getElementById("detailYear").textContent=String(record.year||"—");
  document.getElementById("detailRuntime").textContent=record.format||"12-INCH LP · 33⅓ RPM";
  document.getElementById("detailGenre").textContent=String(record.genre||"—").toUpperCase();
  document.getElementById("detailDirector").textContent=String(record.artist||"—").toUpperCase();
  renderRelatedRecords(record);
  document.getElementById("detailCast").textContent=String(record.label||"INDEPENDENT PRESSING").toUpperCase();
  document.getElementById("detailLists").textContent=record.sideA||"SIDE A NOT LISTED";
  document.getElementById("detailListsRow").hidden=false;
  document.getElementById("detailSideB").textContent=record.sideB||"SIDE B NOT LISTED";
  document.getElementById("detailSideBRow").hidden=false;
  const notes=record.overview||"Liner notes are not included in this sample entry.";
  document.getElementById("detailOverview").textContent=notes;
  document.getElementById("detailSynopsisRow").hidden=false;
  document.getElementById("reverseTitle").textContent=record.title;
  document.getElementById("reverseOverview").textContent=notes;
  document.getElementById("reverseYear").textContent=String(record.year||"—");
  document.getElementById("reverseRuntime").textContent="33⅓ RPM";
  document.getElementById("detailRating").textContent=record.staffPick?"STAFF PICK":"33⅓ RPM · STEREO";

  const flipButton=document.getElementById("flipCover");
  flipButton.setAttribute("aria-pressed","false");
  flipButton.innerHTML="FLIP RECORD <b>↻</b>";
  document.getElementById("detailCoverFrame").classList.remove("is-flipped");

  presentTapeInWorld(tape);
  crosshair.classList.remove("is-targeting");
  tapeModal.hidden=false;
  tapeModal.classList.remove("is-opening");
  void tapeModal.offsetWidth;
  tapeModal.classList.add("is-opening");
  focusDialog(tapeModal);
  focusPrompt.hidden=true;
  if(document.pointerLockElement)document.exitPointerLock();
  if(tape.anomaly&&survivalMode)collectAnomaly(tape.anomalyIndex);
  interactionHint.textContent="THE RECORD IS IN YOUR HANDS.";
}

function currentBrowseGenre() {
  return browseGenreOptions[browseGenreIndex];
}

function currentBrowseLetter() {
  return browseLetterOptions[browseLetterIndex];
}

function getBrowseResultCount() {
  return recordLibrary.reduce(function (count, record) {
    return count + (currentBrowseGenre().pattern.test(record.genre || "") &&
      inBrowseLetterRange(record.title) ? 1 : 0);
  }, 0);
}

function updateBrowseSelectors() {
  const genreButton = document.getElementById("genreFilter");
  const letterButton = document.getElementById("letterFilter");
  const count = getBrowseResultCount();
  const resultLabel = count + " ALBUM" + (count === 1 ? "" : "S");
  genreButton.textContent = "‹ " + currentBrowseGenre().label;
  letterButton.textContent = currentBrowseLetter() + " ›";
  genreButton.setAttribute("aria-label",
    "Genre section: " + currentBrowseGenre().label + ". " + resultLabel + " match both filters. Change section.");
  letterButton.setAttribute("aria-label",
    "Alphabetical section: " + currentBrowseLetter() + ". " + resultLabel + " match both filters. Change range.");
  if (browseCount) browseCount.textContent = count ?
    resultLabel + " IN THIS VIEW" : "NO ALBUMS MATCH THESE FILTERS";
  interactionHint.textContent = count ?
    resultLabel + " AVAILABLE IN " + currentBrowseGenre().label + " · " + currentBrowseLetter() + "." :
    "NO ALBUMS MATCH BOTH FILTERS. CHANGE THE GENRE OR LETTER RANGE.";
  if (!count) showToast("NO ALBUMS MATCH BOTH FILTERS · CHANGE SECTION.");
}

function normalizeDiscoveryText(value){
  return String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
}
function findTapeInstanceForMovie(movie){
  if(!movie)return null;let found=null,best=Infinity;
  allTapes.forEach(function(tape){
    if(!tape.movie||tape.movie.releaseGroupMbid!==movie.releaseGroupMbid||(movie.rackId&&tape.rackId!==movie.rackId))return;
    const score=Math.abs(tape.segment.position.z+tape.localZ-camera.position.z)+Math.abs(tape.localX-camera.position.x)*.65;
    if(score<best){best=score;found=tape;}
  });return found;
}
function makeDiscoverCard(record){
  const button=document.createElement("button");button.type="button";button.className="discover-card";button.dataset.releaseGroupMbid=record.releaseGroupMbid||"";
  button.setAttribute("aria-label","Open "+record.title+" by "+record.artist);
  const cover=document.createElement("img");cover.alt="";cover.loading="lazy";cover.decoding="async";const url=record.coverUrl||record.posterUrl||"";if(url)cover.src=url;
  cover.onerror=function(){this.onerror=null;this.classList.add("is-missing");this.removeAttribute("src");};
  const copy=document.createElement("span");copy.className="discover-card-copy";
  const title=document.createElement("strong");title.textContent=record.title;const artist=document.createElement("small");artist.textContent=record.artist;
  const meta=document.createElement("em");meta.textContent=[record.year||"YEAR UNKNOWN",record.genre||"GENRE UNKNOWN"].join(" · ");
  copy.append(title,artist,meta);button.append(cover,copy);button.addEventListener("click",function(){selectDiscoverRecord(record);});return button;
}
function updateDiscoverResults(){
  if(!discoverResults)return;const query=normalizeDiscoveryText(discoverSearch?discoverSearch.value:""),rack=discoverRack?discoverRack.value:"all",sort=discoverSort?discoverSort.value:"title";
  const results=recordLibrary.filter(function(record){
    if(rack!=="all"&&record.rackId!==rack)return false;if(!query)return true;
    return normalizeDiscoveryText([record.title,record.artist,record.genre,record.year,record.rackId,...(Array.isArray(record.genres)?record.genres:[])].join(" ")).includes(query);
  });
  results.sort(function(a,b){
    if(sort==="artist")return a.artist.localeCompare(b.artist)||a.title.localeCompare(b.title);
    if(sort==="year-desc")return (b.year||0)-(a.year||0)||a.title.localeCompare(b.title);
    if(sort==="year-asc")return (a.year||9999)-(b.year||9999)||a.title.localeCompare(b.title);return a.title.localeCompare(b.title);
  });
  discoverResults.replaceChildren();if(results.length)results.forEach(r=>discoverResults.appendChild(makeDiscoverCard(r)));
  else{const empty=document.createElement("p");empty.className="discover-empty";empty.textContent="NO RECORDS MATCH. TRY ANOTHER ARTIST, TITLE OR STYLE.";discoverResults.appendChild(empty);}
  runtimeDiagnostics.discoveryResults=results.length;discoverResultCount.textContent=results.length+" / "+recordLibrary.length+" RECORDS";
}
function renderRelatedRecords(movie){
  const container=document.getElementById("relatedResults");if(!container)return;container.replaceChildren();
  const tags=new Set((movie.genres||[]).map(normalizeDiscoveryText));
  recordLibrary.filter(r=>r.releaseGroupMbid!==movie.releaseGroupMbid).map(function(r){
    const shared=(r.genres||[]).filter(tag=>tags.has(normalizeDiscoveryText(tag))).length;
    return {record:r,score:shared*2+(r.rackId===movie.rackId?3:0)};
  }).sort((a,b)=>b.score-a.score||a.record.title.localeCompare(b.record.title)).slice(0,3).forEach(function(item){
    const button=document.createElement("button");button.type="button";button.className="related-record";
    button.setAttribute("aria-label","Also explore "+item.record.title+" by "+item.record.artist);
    const image=document.createElement("img");image.alt="";image.loading="lazy";image.decoding="async";const url=item.record.coverUrl||item.record.posterUrl||"";if(url)image.src=url;
    image.onerror=function(){this.onerror=null;this.removeAttribute("src");};
    const copy=document.createElement("span"),title=document.createElement("strong"),artist=document.createElement("small");
    title.textContent=item.record.title;artist.textContent=item.record.artist;copy.append(title,artist);button.append(image,copy);
    button.addEventListener("click",function(){const tape=findTapeInstanceForMovie(item.record);if(tape)openTape(tape);});
    container.appendChild(button);
  });
}
function openDiscoverPanel(){
  if(discoverOpen||activeInfo||!tapeModal.hidden||!pauseLayer.hidden)return;
  discoveryReturnFocus=document.activeElement;releaseGameplayInputs();discoverOpen=true;discoverPanel.hidden=false;updateDiscoverResults();
  focusDialog(discoverPanel);discoverSearch.focus();if(document.pointerLockElement)document.exitPointerLock();
}
function closeDiscoverPanel(){
  if(!discoverOpen)return;const target=discoveryReturnFocus;discoveryReturnFocus=null;discoverOpen=false;discoverPanel.hidden=true;
  restoreDialogFocus(target||discoverButton);if(gameStarted&&!isTouchDevice&&!e2eMode&&tapeModal.hidden&&!activeInfo)requestGamePointerLock();
}
function selectDiscoverRecord(movie){
  const tape=findTapeInstanceForMovie(movie);if(!tape){showToast("THIS RECORD IS NOT PRESENT IN THE CURRENT DISPLAY.");return;}
  discoverOpen=false;discoverPanel.hidden=true;discoveryReturnFocus=null;restoreDialogFocus(discoverButton);openTape(tape);
}

function updateFocusPrompt(record) {
  const movie = record && record.movie ? record.movie : null;
  focusRecordTitle.textContent = movie ? movie.title : "";
  focusRecordArtist.textContent = movie ? movie.artist : "";
  focusPromptAction.textContent = isTouchDevice ?
    "USE ARROWS TO THUMB · TAP PICK UP" :
    "SCROLL TO THUMB THROUGH BIN · CLICK / E TO PICK UP";
  if(touchBrowsePrevious)touchBrowsePrevious.hidden=!movie;
  if(touchBrowseNext)touchBrowseNext.hidden=!movie;
  focusPrompt.hidden = !movie;
  if (movie) {
    interactionHint.textContent = "Selected " + movie.title + " by " + movie.artist + ". " +
      (isTouchDevice ? "Tap browse to inspect this album." : "Press E or click to inspect this album.");
  } else {
    const count = getBrowseResultCount();
    interactionHint.textContent = count ?
      "Point the centre reticle at a record in " + currentBrowseGenre().label + " · " + currentBrowseLetter() + "." :
      "No albums match both filters. Change the genre or letter range.";
  }
}

function inBrowseLetterRange(title) {
  const range = currentBrowseLetter();
  if (range === "ALL") return true;
  const initial = String(title || "").replace(/^[^A-Z]*/i, "").charAt(0).toUpperCase();
  const bounds = range.split("-");
  return initial >= bounds[0] && initial <= bounds[1];
}

function matchesBrowseSelection(record) {
  if (!record || !record.movie) return false;
  return currentBrowseGenre().pattern.test(record.movie.genre || "") &&
    inBrowseLetterRange(record.movie.title);
}

function cycleBrowseGenre() {
  browseGenreIndex = (browseGenreIndex + 1) % browseGenreOptions.length;
  setTapeFocus(null);
  updateFocusPrompt(null);
  updateBrowseSelectors();
  const count = getBrowseResultCount();
  if (count) showToast("SECTION · " + currentBrowseGenre().label + " · " + count + " ALBUMS");
  updateFocus();
}

function cycleBrowseLetters() {
  browseLetterIndex = (browseLetterIndex + 1) % browseLetterOptions.length;
  setTapeFocus(null);
  updateFocusPrompt(null);
  updateBrowseSelectors();
  const count = getBrowseResultCount();
  if (count) showToast("SHELF RANGE · " + currentBrowseLetter() + " · " + count + " ALBUMS");
  updateFocus();
}

function interact() {
  if (tapeFocus) openTape(tapeFocus);
  else showToast("MOVE CLOSER TO A RECORD.");
}

function requestGamePointerLock() {
  if (!gameStarted || isTouchDevice) return false;
  const handleFailure = function (error) {
    console.warn("Midnight Records: pointer lock could not be acquired.", error);
    pauseSessionTimer();
    if (tapeModal.hidden && !activeInfo && !discoverOpen) {
      pauseReturnFocus = canvas;
      pauseLayer.hidden = false;
      restoreDialogFocus(resumeBtn);
      showToast("MOUSE CONTROL WAS BLOCKED · CLICK BACK INSIDE TO RETRY.");
    }
  };
  try {
    if (typeof canvas.requestPointerLock !== "function") {
      handleFailure(new Error("Pointer Lock API is unavailable."));
      return false;
    }
    const request = canvas.requestPointerLock();
    if (request && typeof request.catch === "function") request.catch(handleFailure);
    return true;
  } catch (error) {
    handleFailure(error);
    return false;
  }
}

function pauseExperience() {
  if (!gameStarted || !pauseLayer.hidden) return;
  pauseReturnFocus = document.activeElement;
  pauseSessionTimer();
  if (document.pointerLockElement) document.exitPointerLock();
  releaseGameplayInputs();
  focusPrompt.hidden = true;
  pauseLayer.hidden = false;
  restoreDialogFocus(resumeBtn);
}

function getDialogFocusableElements(dialog) {
  return Array.from(dialog.querySelectorAll(
    'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  )).filter(function (element) {
    return element.getClientRects().length > 0 &&
      getComputedStyle(element).visibility !== "hidden";
  });
}

function focusDialog(dialog) {
  const focusable = getDialogFocusableElements(dialog);
  const target = focusable[0] || dialog;
  try { target.focus({ preventScroll: true }); } catch (error) { target.focus(); }
}

function trapDialogFocus(event) {
  if (event.key !== "Tab") return;
  const dialog = !tapeModal.hidden ? tapeModal :
    (discoverOpen ? discoverPanel :
      (activeInfo ? document.getElementById("informationModal") :
        (!pauseLayer.hidden ? pauseLayer : null)));
  if (!dialog) return;
  const focusable = getDialogFocusableElements(dialog);
  if (!focusable.length) {
    event.preventDefault();
    try { dialog.focus({ preventScroll: true }); } catch (error) { dialog.focus(); }
    return;
  }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
    event.preventDefault();
    first.focus();
  }
}

function restoreDialogFocus(target) {
  const focusTarget = target && target.isConnected ? target : canvas;
  if (!focusTarget || typeof focusTarget.focus !== "function") return;
  try { focusTarget.focus({ preventScroll: true }); } catch (error) { focusTarget.focus(); }
}

function closeTapePanel() {
  const focusTarget = tapeReturnFocus;
  resetSelectedTapeDisc();
  tapeReturnFocus = null;
  tapeModal.hidden = true;
  tapeModal.classList.remove("is-opening");
  if (selectedTapeRecord && selectedTapeDisplay && selectedTapeDisplay.visible) {
    beginTapeReturnAnimation();
  } else {
    finishTapeReturn(selectedTapeRecord);
  }
  crosshair.classList.remove("is-targeting");
  selectedTapeIsFlipped = false;
  document.getElementById("flipCover").setAttribute("aria-pressed", "false");
  document.getElementById("flipCover").innerHTML = "FLIP RECORD <b>↻</b>";
  document.getElementById("detailCoverFrame").classList.remove("is-flipped");
  focusPrompt.hidden = true;
  setTapeFocus(null);
  updateFocusPrompt(null);
  restoreDialogFocus(focusTarget);
  if (gameStarted && !isTouchDevice && !e2eMode &&
      !(selectedTapeAnimation && selectedTapeAnimation.returning)) requestGamePointerLock();
  interactionHint.textContent = "BROWSE THE CRATES. FIND YOUR NEXT RECORD.";
}

function openInformation() {
  if (activeInfo) return;
  informationReturnFocus = document.activeElement;
  releaseGameplayInputs();
  activeInfo = true;
  const dialog = document.getElementById("informationModal");
  dialog.hidden = false;
  focusDialog(dialog);
  focusPrompt.hidden = true;
  if (document.pointerLockElement) document.exitPointerLock();
}

function closeInformation() {
  const focusTarget = informationReturnFocus;
  informationReturnFocus = null;
  activeInfo = false;
  document.getElementById("informationModal").hidden = true;
  focusPrompt.hidden = true;
  setTapeFocus(null);
  updateFocusPrompt(null);
  restoreDialogFocus(focusTarget);
  if (gameStarted && !isTouchDevice && tapeModal.hidden && !e2eMode) requestGamePointerLock();
}

function formatTime(seconds) {
  const hrs = Math.floor(seconds / 3600).toString();
  const mins = Math.floor((seconds % 3600) / 60).toString().padStart(2, "0");
  const secs = Math.floor(seconds % 60).toString().padStart(2, "0");
  return hrs + ":" + mins + ":" + secs;
}

function pauseSessionTimer() {
  if (sessionTimerPaused) return;
  sessionAccumulatedSeconds += Math.max(0, (performance.now() - sessionResumeAt) / 1000);
  sessionResumeAt = 0;
  sessionTimerPaused = true;
  elapsedSeconds = sessionAccumulatedSeconds;
}

function resumeSessionTimer() {
  if (!gameStarted || !sessionTimerPaused) return;
  sessionResumeAt = performance.now();
  sessionTimerPaused = false;
}

let renderLoopSuspendedForVisibility = false;
let resumeSessionTimerAfterVisibility = false;

function handleDocumentVisibilityChange(isHidden) {
  if (!renderer || !clock) return;

  if (isHidden) {
    // WebXR owns its own presentation lifecycle; do not interrupt a headset session.
    if (renderer.xr && renderer.xr.isPresenting) return;
    if (renderLoopSuspendedForVisibility) return;

    releaseGameplayInputs();

    resumeSessionTimerAfterVisibility = gameStarted && !sessionTimerPaused &&
      pauseLayer.hidden && tapeModal.hidden && !activeInfo;
    if (resumeSessionTimerAfterVisibility) pauseSessionTimer();

    renderLoopSuspendedForVisibility = true;
    runtimeDiagnostics.renderLoopSuspended = true;
    renderer.setAnimationLoop(null);
    return;
  }

  if (!renderLoopSuspendedForVisibility) return;
  renderLoopSuspendedForVisibility = false;
  runtimeDiagnostics.renderLoopSuspended = false;

  if (runtimeDiagnostics.ready && !visualFallbackActive &&
      !(renderer.xr && renderer.xr.isPresenting)) {
    clock.start();
    renderer.setAnimationLoop(animate);
  }

  if (resumeSessionTimerAfterVisibility && gameStarted && sessionTimerPaused &&
      pauseLayer.hidden && tapeModal.hidden && !activeInfo) {
    resumeSessionTimer();
  }
  resumeSessionTimerAfterVisibility = false;
}

function updateTimers() {
  elapsedSeconds = sessionAccumulatedSeconds;
  if (gameStarted && !sessionTimerPaused && sessionResumeAt) {
    elapsedSeconds += Math.max(0, (performance.now() - sessionResumeAt) / 1000);
  }
  const displaySecond = Math.floor(elapsedSeconds);
  if (displaySecond === lastTimerDisplaySecond) return;
  lastTimerDisplaySecond = displaySecond;
  const formatted = formatTime(displaySecond);
  const sessionNode = document.getElementById("sessionTimer");
  const entryNode = document.getElementById("entryTimer");
  if (sessionNode) sessionNode.textContent = formatted;
  if (entryNode) entryNode.textContent = formatTime(Math.floor((performance.now() - pageStartTime) / 1000));
}

function setSurvivalMode(next) {
  survivalMode = next;
  survivalToggle.setAttribute("aria-pressed", String(survivalMode));
  const touchRareButton = document.getElementById("touchRare");
  if (touchRareButton) touchRareButton.setAttribute("aria-pressed", String(survivalMode));
  survivalToggle.querySelector("b").textContent = survivalMode ? "ON" : "OFF";
  anomalyCounter.hidden = !survivalMode;
  anomalyMeshes.forEach(function (mesh, index) {
    mesh.visible = survivalMode && !anomalyFound.has(index);
  });
  showToast(survivalMode ? "RARE PRESSING HUNT · FIND ALL 38." : "RARE PRESSING HUNT DISABLED.");
}







function buildTitleLogo() {
  titleLogo = new THREE.Group();
  titleLogo.position.set(0, 1.98, -4.35);
  titleLogo.rotation.y = 0;
  titleLogo.scale.set(window.innerWidth < 760 ? .43 : .66, window.innerWidth < 760 ? .55 : .86, window.innerWidth < 760 ? .43 : .66);
  scene.add(titleLogo);
  const glow = new THREE.PointLight(0x8dbfd1, 3.2, 11, 2);
  glow.position.set(0, .3, 1.05);
  titleLogo.add(glow);
  const redGlow = new THREE.PointLight(0x9e7747, 1.3, 8, 2);
  redGlow.position.set(-2.2, -.55, .8);
  titleLogo.add(redGlow);
  const loader = new FontLoader();
  loader.load("https://cdn.jsdelivr.net/npm/three@0.187.0/examples/fonts/helvetiker_bold.typeface.json", function (font) {
    const chrome = new THREE.MeshPhysicalMaterial({ color: 0xdce7e7, metalness: .97, roughness: .16, clearcoat: 1, clearcoatRoughness: .1, reflectivity: 1 });
    const blue = new THREE.MeshStandardMaterial({ color: 0x9fe5ff, emissive: 0x318eb8, emissiveIntensity: 2.0, metalness: .42, roughness: .28 });
    const title = new TextGeometry("MIDNIGHT", { font: font, size: 1.12, depth: .34, curveSegments: 12, bevelEnabled: true, bevelThickness: .055, bevelSize: .035, bevelSegments: 4 });
    title.computeBoundingBox();
    title.translate(-(title.boundingBox.max.x - title.boundingBox.min.x) / 2, 0, 0);
    const titleMesh = new THREE.Mesh(title, chrome);
    titleMesh.position.y = .34;
    titleMesh.castShadow = true;
    titleLogo.add(titleMesh);
    const subtitle = new TextGeometry("RECORDS", { font: font, size: .92, depth: .25, curveSegments: 12, bevelEnabled: true, bevelThickness: .045, bevelSize: .03, bevelSegments: 4 });
    subtitle.computeBoundingBox();
    subtitle.translate(-(subtitle.boundingBox.max.x - subtitle.boundingBox.min.x) / 2, 0, 0);
    const subtitlePlate = new THREE.Mesh(getBoxGeometry(3.55, .5, .15), new THREE.MeshStandardMaterial({ color: 0x1c3446, emissive: 0x315e78, emissiveIntensity: .72, roughness: .42, metalness: .6 }));
    subtitlePlate.position.set(0, -.77, .12);
    titleLogo.add(subtitlePlate);
    const subtitleMesh = new THREE.Mesh(subtitle, blue);
    subtitleMesh.position.y = -.72;
    subtitleMesh.position.z = .22;
    subtitleMesh.castShadow = true;
    titleLogo.add(subtitleMesh);
    const underline = new THREE.Mesh(getBoxGeometry(4.0, .035, .045), new THREE.MeshBasicMaterial({ color: 0xb9c9cd }));
    underline.position.set(0, -.92, .18);
    titleLogo.add(underline);
  }, undefined, function (error) {
    console.info("Midnight Records: 3D title font unavailable; using the lightweight world-sign fallback.", error);
    addWorldSign(titleLogo, "MIDNIGHT RECORDS", [0, 0, 0], 0, 4.2, .76, "#468fa8");
  });
}

function buildEntranceFeatureWall() {
  const group = new THREE.Group();
  group.position.set(0, 2.25, -12.5);

  const wallMaterial = new THREE.MeshBasicMaterial({
    color: 0x7895a1,
    side: THREE.DoubleSide
  });
  const wall = new THREE.Mesh(getPlaneGeometry(7.8, 4.7), wallMaterial);
  group.add(wall);

  const edgeMaterial = new THREE.MeshBasicMaterial({ color: 0x173b50 });
  const brassMaterial = new THREE.MeshBasicMaterial({ color: 0xd5bd85 });
  const header = new THREE.Mesh(getBoxGeometry(7.85, .62, .16), edgeMaterial);
  header.position.set(0, 1.78, .08);
  group.add(header);

  const signCanvas = document.createElement("canvas");
  signCanvas.width = 1200;
  signCanvas.height = 180;
  const signContext = signCanvas.getContext("2d");
  signContext.fillStyle = "#173b50";
  signContext.fillRect(0, 0, signCanvas.width, signCanvas.height);
  signContext.fillStyle = "#eee9dc";
  signContext.font = "600 76px monospace";
  signContext.textAlign = "center";
  signContext.fillText("MIDNIGHT RECORDS", 600, 91);
  signContext.fillStyle = "#d5bd85";
  signContext.font = "500 28px monospace";
  signContext.fillText("NEW ARRIVALS  ·  BUY  ·  SELL  ·  TRADE", 600, 145);
  const signTexture = new THREE.CanvasTexture(signCanvas);
  signTexture.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(
    getPlaneGeometry(7.25, .48),
    new THREE.MeshBasicMaterial({ map: signTexture, side: THREE.DoubleSide })
  );
  sign.position.set(0, 1.78, .17);
  group.add(sign);

  const ledge = new THREE.Mesh(getBoxGeometry(7.55, .13, .32), brassMaterial);
  ledge.position.set(0, -.77, .12);
  group.add(ledge);

  const positions = [-3.05, -1.83, -.61, .61, 1.83, 3.05];
  positions.forEach(function (x, index) {
    const frame = new THREE.Mesh(
      getBoxGeometry(1.05, 1.05, .08),
      new THREE.MeshBasicMaterial({ color: 0x29495a })
    );
    frame.position.set(x, .18, .065);
    group.add(frame);

    const cover = new THREE.Mesh(
      getPlaneGeometry(.96, .96),
      new THREE.MeshBasicMaterial({
        map: posterTextures[index % posterTextures.length],
        side: THREE.DoubleSide
      })
    );
    cover.position.set(x, .18, .115);
    group.add(cover);

    const labelCanvas = document.createElement("canvas");
    labelCanvas.width = 320;
    labelCanvas.height = 64;
    const labelContext = labelCanvas.getContext("2d");
    labelContext.fillStyle = "#173b50";
    labelContext.fillRect(0, 0, 320, 64);
    labelContext.fillStyle = "#f0eadb";
    labelContext.font = "600 27px monospace";
    labelContext.textAlign = "center";
    labelContext.fillText(recordLibrary[index % recordLibrary.length].title, 160, 42, 300);
    const labelTexture = new THREE.CanvasTexture(labelCanvas);
    labelTexture.colorSpace = THREE.SRGBColorSpace;
    const labelMesh = new THREE.Mesh(
      getPlaneGeometry(1.0, .20),
      new THREE.MeshBasicMaterial({ map: labelTexture, side: THREE.DoubleSide })
    );
    labelMesh.position.set(x, -.43, .14);
    group.add(labelMesh);
  });

  const base = new THREE.Mesh(
    getBoxGeometry(7.8, .48, .55),
    new THREE.MeshBasicMaterial({ color: 0x1d4055 })
  );
  base.position.set(0, -1.38, .12);
  group.add(base);

  const trim = new THREE.Mesh(getBoxGeometry(7.95, .055, .20), brassMaterial);
  trim.position.set(0, -1.64, .17);
  group.add(trim);
  scene.add(group);
  return group;
}


function buildAmbientDust() {
  if (prefersReducedMotion) return;
  const count = isTouchDevice ? 20 : 44;
  const positions = new Float32Array(count * 3);
  ambientDustBasePositions = new Float32Array(count * 3);
  ambientDustPhases = new Float32Array(count);
  for (let index = 0; index < count; index++) {
    const offset = index * 3;
    const x = (seeded(index, 71) * 2 - 1) * 1.08;
    const y = .88 + seeded(index, 73) * 2.92;
    const z = camera.position.z - (4.5 + seeded(index, 79) * 19);
    positions[offset] = ambientDustBasePositions[offset] = x;
    positions[offset + 1] = ambientDustBasePositions[offset + 1] = y;
    positions[offset + 2] = ambientDustBasePositions[offset + 2] = z;
    ambientDustPhases[index] = seeded(index, 83) * Math.PI * 2;
  }

  // A tiny procedural soft-dot texture keeps the atmosphere asset-free and batched.
  const textureSize = 16;
  const pixels = new Uint8Array(textureSize * textureSize * 4);
  for (let y = 0; y < textureSize; y++) {
    for (let x = 0; x < textureSize; x++) {
      const nx = ((x + .5) / textureSize) * 2 - 1;
      const ny = ((y + .5) / textureSize) * 2 - 1;
      const radius = Math.sqrt(nx * nx + ny * ny);
      const alpha = Math.pow(Math.max(0, 1 - radius), 2.1);
      const pixel = (y * textureSize + x) * 4;
      pixels[pixel] = 255;
      pixels[pixel + 1] = 247;
      pixels[pixel + 2] = 229;
      pixels[pixel + 3] = Math.round(alpha * 255);
    }
  }
  const dustTexture = new THREE.DataTexture(pixels, textureSize, textureSize, THREE.RGBAFormat);
  dustTexture.colorSpace = THREE.SRGBColorSpace;
  dustTexture.magFilter = THREE.LinearFilter;
  dustTexture.minFilter = THREE.LinearFilter;
  dustTexture.generateMipmaps = false;
  dustTexture.needsUpdate = true;

  const geometry = new THREE.BufferGeometry();
  const positionAttribute = new THREE.BufferAttribute(positions, 3);
  positionAttribute.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("position", positionAttribute);
  const material = new THREE.PointsMaterial({
    color: 0xd9c69d,
    size: isTouchDevice ? .026 : .030,
    map: dustTexture,
    transparent: true,
    opacity: .30,
    alphaTest: .018,
    depthWrite: false,
    sizeAttenuation: true
  });
  ambientDust = new THREE.Points(geometry, material);
  ambientDust.frustumCulled = false;
  ambientDust.renderOrder = 1;
  scene.add(ambientDust);
  runtimeDiagnostics.ambientDustPoints = count;
  runtimeDiagnostics.ambientDustEnabled = true;
}

function updateAmbientDust(delta) {
  if (!ambientDust || !camera || prefersReducedMotion) return;
  ambientDustTime += Number.isFinite(delta) ? Math.max(0, delta) : 0;
  const attribute = ambientDust.geometry.attributes.position;
  const cameraZ = camera.position.z;
  for (let index = 0; index < ambientDustPhases.length; index++) {
    const offset = index * 3;
    const phase = ambientDustPhases[index];
    const x = ambientDustBasePositions[offset];
    const y = ambientDustBasePositions[offset + 1];
    let z = ambientDustBasePositions[offset + 2];
    if (z > cameraZ - 4.2) {
      z = cameraZ - 19 - seeded(index, 89) * 8;
      ambientDustBasePositions[offset + 2] = z;
    } else if (z < cameraZ - 29) {
      z = cameraZ - 7 - seeded(index, 97) * 4;
      ambientDustBasePositions[offset + 2] = z;
    }
    attribute.setXYZ(
      index,
      x + Math.sin(ambientDustTime * .34 + phase) * .022,
      y + Math.sin(ambientDustTime * .43 + phase * 1.7) * .028,
      z + Math.cos(ambientDustTime * .24 + phase) * .014
    );
  }
  attribute.needsUpdate = true;
}

function drawVisualFallback() {
  if (!visualFallback) return;
  const width = Math.max(1, window.innerWidth);
  const height = Math.max(1, window.innerHeight);
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  visualFallback.width = Math.round(width * dpr);
  visualFallback.height = Math.round(height * dpr);
  const ctx = visualFallback.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const horizon = height * .47;
  const wall = ctx.createLinearGradient(0, 0, 0, horizon);
  wall.addColorStop(0, "#7b98a4");
  wall.addColorStop(1, "#b8c5bd");
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, width, horizon);

  ctx.fillStyle = "#405c6a";
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(width, 0);
  ctx.lineTo(width * .72, height * .18); ctx.lineTo(width * .28, height * .18);
  ctx.closePath(); ctx.fill();

  ctx.strokeStyle = "rgba(224,231,222,.32)";
  ctx.lineWidth = 3;
  for (let i = 0; i <= 8; i++) {
    const x = width * (.28 + i * .055);
    ctx.beginPath(); ctx.moveTo(width / 2, height * .18); ctx.lineTo(x, 0); ctx.stroke();
  }
  for (let i = 1; i < 5; i++) {
    const y = height * (.18 - i * .028);
    ctx.beginPath(); ctx.moveTo(width * .28, y); ctx.lineTo(width * .72, y); ctx.stroke();
  }

  ctx.fillStyle = "#91a9a8";
  ctx.beginPath();
  ctx.moveTo(0, height * .16); ctx.lineTo(width * .28, horizon);
  ctx.lineTo(width * .28, height * .74); ctx.lineTo(0, height * .64);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#a9b9b1";
  ctx.beginPath();
  ctx.moveTo(width, height * .16); ctx.lineTo(width * .72, horizon);
  ctx.lineTo(width * .72, height * .74); ctx.lineTo(width, height * .64);
  ctx.closePath(); ctx.fill();

  const floor = ctx.createLinearGradient(0, horizon, 0, height);
  floor.addColorStop(0, "#5e7071");
  floor.addColorStop(1, "#253e4a");
  ctx.fillStyle = floor;
  ctx.beginPath();
  ctx.moveTo(width * .28, horizon); ctx.lineTo(width * .72, horizon);
  ctx.lineTo(width, height); ctx.lineTo(0, height); ctx.closePath(); ctx.fill();

  ctx.strokeStyle = "rgba(220,220,202,.28)";
  ctx.lineWidth = 2;
  for (let i = -7; i <= 7; i++) {
    const bottomX = width / 2 + i * width * .09;
    ctx.beginPath(); ctx.moveTo(width / 2 + i * width * .012, horizon);
    ctx.lineTo(bottomX, height); ctx.stroke();
  }
  for (let t = 0; t < 9; t++) {
    const p = t / 9;
    const y = horizon + Math.pow(p, 1.65) * (height - horizon);
    ctx.beginPath(); ctx.moveTo(width * p * .5, y); ctx.lineTo(width - width * p * .5, y); ctx.stroke();
  }

  function drawWallRack(side) {
    const x0 = side < 0 ? width * .035 : width * .70;
    const rackW = width * .265;
    const y0 = height * .25;
    const rackH = height * .32;
    ctx.fillStyle = "#24485f";
    ctx.fillRect(x0, y0, rackW, rackH);
    ctx.fillStyle = "#c9c4b1";
    ctx.fillRect(x0 + 5, y0 + 5, rackW - 10, rackH - 10);
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 4; col++) {
        const x = x0 + 13 + col * (rackW - 26) / 4;
        const y = y0 + 13 + row * (rackH - 26) / 2;
        const size = Math.min((rackW - 36) / 4, (rackH - 34) / 2);
        const coverIndex = (row * 4 + col + (side < 0 ? 0 : 13)) % posterCanvases.length;
        if (posterCanvases[coverIndex]) ctx.drawImage(posterCanvases[coverIndex], x, y, size, size);
      }
    }
    ctx.fillStyle = "#6e5038";
    ctx.fillRect(x0 - 4, y0 + rackH, rackW + 8, 12);
  }
  drawWallRack(-1);
  drawWallRack(1);

  function drawCrate(x, y, w, h, count, offset) {
    ctx.fillStyle = "#21475e";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#ded8c8";
    ctx.fillRect(x + 7, y + 7, w - 14, h - 14);
    const gap = (w - 24) / count;
    for (let i = 0; i < count; i++) {
      const px = x + 12 + i * gap;
      ctx.fillStyle = ["#d9cfbb", "#a9b9b2", "#495e6d", "#d0a878"][i % 4];
      ctx.fillRect(px, y + 10, gap - 3, h - 22);
      ctx.fillStyle = "#243c4d";
      ctx.fillRect(px + 2, y + 15, Math.max(2, gap - 7), h - 32);
      ctx.fillStyle = "#e8e1cf";
      ctx.font = "10px monospace";
      ctx.fillText(["A–B", "C–F", "G–L", "M–R", "S–Z"][(i + offset) % 5], px + 2, y + h - 5);
    }
    ctx.fillStyle = "#704c33";
    ctx.fillRect(x - 5, y - 10, w + 10, 12);
  }
  drawCrate(width * .035, height * .67, width * .34, height * .25, 8, 0);
  drawCrate(width * .625, height * .67, width * .34, height * .25, 8, 2);

  ctx.fillStyle = "rgba(16,35,48,.85)";
  ctx.fillRect(width * .38, height * .07, width * .24, 42);
  ctx.strokeStyle = "rgba(213,189,133,.8)";
  ctx.strokeRect(width * .38, height * .07, width * .24, 42);
  ctx.fillStyle = "#f0eadb";
  ctx.textAlign = "center";
  ctx.font = "600 16px monospace";
  ctx.fillText("MIDNIGHT RECORDS", width / 2, height * .07 + 27);
}

function setup() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !isTouchDevice, powerPreference: "high-performance", alpha: false });
  } catch (error) {
    showStartupError(error);
    return;
  }
  renderQualityScale = isTouchDevice ? 1.0 : 1.2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, renderQualityScale));
  renderer.setSize(window.innerWidth, window.innerHeight);
  canvas.addEventListener("webglcontextlost", function (event) {
    event.preventDefault();
    renderer.setAnimationLoop(null);
    runtimeDiagnostics.ready = false;
    clearTouchKeyPointers();
    Object.keys(keys).forEach(function (code) { keys[code] = false; });
    playerVelocity.set(0, 0, 0);
    const reason = event.statusMessage || "Browser or GPU reset the WebGL context.";
    console.error("Midnight Records: WebGL context lost.", {
      reason: reason,
      canvasSize: [canvas.width, canvas.height],
      dpr: window.devicePixelRatio,
      renderCalls: renderer.info.render.calls
    });
    try { drawVisualFallback(); } catch (fallbackError) { console.warn("Visual backup could not be painted:", fallbackError); }
    visualFallback.hidden = false;
    visualFallbackActive = true;
    showToast("GRAPHICS CONTEXT LOST · " + reason.toUpperCase().slice(0, 70));
  });
  canvas.addEventListener("webglcontextrestored", function () {
    visualFallbackActive = false;
    visualFallback.hidden = true;
    cameraRecoveryAttempted = false;
    noDrawCallFrames = 0;
    renderer.shadowMap.needsUpdate = true;
    runtimeDiagnostics.ready = true;
    showToast("3D GRAPHICS RESTORED");
    if (renderer && typeof renderer.setAnimationLoop === "function" && !document.hidden) {
      clock.start();
      renderer.setAnimationLoop(animate);
    } else {
      renderLoopSuspendedForVisibility = true;
      runtimeDiagnostics.renderLoopSuspended = true;
    }
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.88;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.info.autoReset = false;
  renderer.xr.enabled = true;

  scene = new THREE.Scene();
  setupReflectionEnvironment();
  pbrSurfaces = {
    plaster: makePbrSurfaceMaps("plaster", PROCEDURAL_SURFACE_SIZE, 17),
    wood: makePbrSurfaceMaps("wood", PROCEDURAL_SURFACE_SIZE, 29),
    steel: makePbrSurfaceMaps("steel", PROCEDURAL_SURFACE_SIZE, 41),
    tile: makePbrSurfaceMaps("tile", PROCEDURAL_SURFACE_SIZE, 53)
  };
  scene.background = new THREE.Color(0x263e50);
  scene.fog = new THREE.FogExp2(0x93aeb3, .0034);
  camera = new THREE.PerspectiveCamera(78, window.innerWidth / window.innerHeight, .06, 145);
  camera.position.set(0, PLAYER_STANDING_HEIGHT, 3.5);
  camera.rotation.order = "YXZ";
  camera.rotation.set(pitch, yaw, 0, "YXZ");
  scene.add(camera);
  buildFirstPersonHands();

  scene.add(new THREE.AmbientLight(0xc8d4d0, .22));
  const fillLight = new THREE.HemisphereLight(0xe2e8e2, 0x314454, .58);
  scene.add(fillLight);
  storeKeyLight = new THREE.DirectionalLight(0xffead0, .72);
  const keyLight = storeKeyLight;
  keyLight.position.set(-4.5, 7.5, 4.0);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(isTouchDevice ? 1024 : 2048, isTouchDevice ? 1024 : 2048);
  keyLight.shadow.camera.near = .5;
  keyLight.shadow.camera.far = 28;
  keyLight.shadow.camera.left = -7;
  keyLight.shadow.camera.right = 7;
  keyLight.shadow.camera.top = 6;
  keyLight.shadow.camera.bottom = -6;
  keyLight.shadow.bias = -0.00008;
  keyLight.shadow.normalBias = .018;
  keyLight.shadow.radius = isTouchDevice ? 2 : 3;
  scene.add(keyLight);
  scene.add(keyLight.target);
  const farLight = new THREE.PointLight(0xb9d7e8, .58, 36, 1.5);
  farLight.position.set(0, 2.9, -18);
  scene.add(farLight);
  const warmLight = new THREE.PointLight(0xe4c89e, .28, 18, 1.8);
  warmLight.position.set(-2.2, 2.4, 2);
  scene.add(warmLight);
  const coolFill = new THREE.PointLight(0xa8d8ef, .24, 16, 1.8);
  coolFill.position.set(2.4, 3.1, -5.2);
  scene.add(coolFill);

  const floorCanvas=document.createElement("canvas");
  floorCanvas.width=256;floorCanvas.height=256;
  const floorCtx=floorCanvas.getContext("2d");
  const floorCellSize=64;
  for(let ty=0;ty<4;ty++){
    for(let tx=0;tx<4;tx++){
      const light=(tx+ty)%2===0;
      floorCtx.fillStyle=light?"#666963":"#444a49";
      floorCtx.fillRect(tx*floorCellSize,ty*floorCellSize,floorCellSize,floorCellSize);
      floorCtx.strokeStyle="rgba(21,27,28,.62)";floorCtx.lineWidth=3;
      floorCtx.strokeRect(tx*floorCellSize+2,ty*floorCellSize+2,floorCellSize-4,floorCellSize-4);
      floorCtx.save();floorCtx.translate(tx*floorCellSize+32,ty*floorCellSize+32);
      floorCtx.strokeStyle=light?"rgba(28,35,34,.45)":"rgba(205,197,173,.28)";
      floorCtx.lineWidth=2;
      for(let ring=0;ring<3;ring++){floorCtx.beginPath();floorCtx.arc(0,0,8+ring*8,0,Math.PI*2);floorCtx.stroke();}
      floorCtx.beginPath();floorCtx.moveTo(-25,0);floorCtx.lineTo(25,0);floorCtx.moveTo(0,-25);floorCtx.lineTo(0,25);floorCtx.stroke();
      floorCtx.fillStyle=light?"#353d3c":"#a8a28d";
      floorCtx.beginPath();floorCtx.moveTo(0,-20);floorCtx.lineTo(8,0);floorCtx.lineTo(0,20);floorCtx.lineTo(-8,0);floorCtx.closePath();floorCtx.fill();
      floorCtx.restore();
    }
  }
  for(let i=0;i<1800;i++){
    const x=seeded(i,7)*256,y=seeded(i,19)*256;
    floorCtx.fillStyle="rgba(232,232,218,"+(seeded(i,29)*.06)+")";
    floorCtx.fillRect(x,y,1+seeded(i,5)*2,1);
  }
  const floorTexture=new THREE.CanvasTexture(floorCanvas);
  floorTexture.wrapS=THREE.RepeatWrapping;floorTexture.wrapT=THREE.RepeatWrapping;
  floorTexture.repeat.set(6,140);floorTexture.colorSpace=THREE.SRGBColorSpace;
  floorTexture.anisotropy=renderer.capabilities.getMaxAnisotropy();
  const floorMaterial=new THREE.MeshStandardMaterial({
    map:floorTexture,color:0xb0b0a7,roughness:.82,metalness:.018,
    normalMap:cloneSurfaceMap(pbrSurfaces.tile.normalMap,6,140),
    roughnessMap:cloneSurfaceMap(pbrSurfaces.tile.roughnessMap,6,140),
    normalScale:new THREE.Vector2(.24,.24)
  });
  scannedMaterialTargets.floor.push(floorMaterial);
  floorMesh=new THREE.Mesh(getPlaneGeometry(12,700),floorMaterial);
  floorMesh.rotation.x=-Math.PI/2;floorMesh.position.set(0,-.09,camera.position.z-200);floorMesh.receiveShadow=true;scene.add(floorMesh);

  const ceilingCanvas=document.createElement("canvas");
  ceilingCanvas.width=256;ceilingCanvas.height=256;
  const ceilingContext=ceilingCanvas.getContext("2d");
  const ceilingGradient=ceilingContext.createLinearGradient(0,0,0,256);
  ceilingGradient.addColorStop(0,"#536b7b");ceilingGradient.addColorStop(1,"#42596a");
  ceilingContext.fillStyle=ceilingGradient;ceilingContext.fillRect(0,0,256,256);
  ceilingContext.strokeStyle="rgba(13,28,40,.35)";ceilingContext.lineWidth=3;
  for(let y=0;y<=256;y+=64){ceilingContext.beginPath();ceilingContext.moveTo(0,y);ceilingContext.lineTo(256,y);ceilingContext.stroke();}
  for(let x=0;x<=256;x+=128){ceilingContext.beginPath();ceilingContext.moveTo(x,0);ceilingContext.lineTo(x,256);ceilingContext.stroke();}
  for(let i=0;i<1200;i++){const x=seeded(i,17)*256,y=seeded(i,31)*256;ceilingContext.fillStyle="rgba(225,234,232,"+(seeded(i,7)*.035)+")";ceilingContext.fillRect(x,y,1,1);}
  const ceilingTexture=new THREE.CanvasTexture(ceilingCanvas);
  ceilingTexture.wrapS=THREE.RepeatWrapping;ceilingTexture.wrapT=THREE.RepeatWrapping;
  ceilingTexture.repeat.set(5,90);ceilingTexture.colorSpace=THREE.SRGBColorSpace;
  const ceilingMaterial=new THREE.MeshStandardMaterial({
    map:ceilingTexture,color:0xd9e1df,roughness:.91,metalness:0,
    normalMap:cloneSurfaceMap(pbrSurfaces.plaster.normalMap,5,90),
    roughnessMap:cloneSurfaceMap(pbrSurfaces.plaster.roughnessMap,5,90),
    normalScale:new THREE.Vector2(.09,.09)
  });
  scannedMaterialTargets.ceiling.push(ceilingMaterial);
  ceilingMesh=new THREE.Mesh(getPlaneGeometry(12,700),ceilingMaterial);
  ceilingMesh.rotation.x=Math.PI/2;ceilingMesh.position.set(0,4.42,camera.position.z-200);scene.add(ceilingMesh);

  const plasterTexture=makePegboard();
  const longWallTexture=plasterTexture.clone();
  longWallTexture.wrapS=THREE.RepeatWrapping;longWallTexture.wrapT=THREE.RepeatWrapping;
  longWallTexture.repeat.set(90,1);longWallTexture.needsUpdate=true;
  const wallMaterial=new THREE.MeshStandardMaterial({
    map:longWallTexture,color:0xd1dad3,roughness:.94,metalness:0,
    normalMap:cloneSurfaceMap(pbrSurfaces.plaster.normalMap,90,1),
    roughnessMap:cloneSurfaceMap(pbrSurfaces.plaster.roughnessMap,90,1),
    normalScale:new THREE.Vector2(.28,.28)
  });
  scannedMaterialTargets.wall.push(wallMaterial);
  const leftWall = new THREE.Mesh(getPlaneGeometry(700, 4.5), wallMaterial);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-4.3, 2.15, camera.position.z - 200);
  scene.add(leftWall);
  const rightWall = leftWall.clone();
  rightWall.position.x = 4.3;
  rightWall.rotation.y = -Math.PI / 2;
  scene.add(rightWall);
  endlessWalls = [leftWall, rightWall];

  const distantWall = new THREE.Mesh(
    getPlaneGeometry(7.2, 4.5),
    wallMaterial
  );
  distantWall.position.set(0, 2.15, -34);
  scene.add(distantWall);
  const backWindowMaterial=new THREE.MeshBasicMaterial({color:0x9dbbd0,transparent:true,opacity:.6,side:THREE.DoubleSide});
  const backWindow=new THREE.Mesh(getPlaneGeometry(4.2,2.1),backWindowMaterial);
  backWindow.position.set(0,2.55,-33.94);scene.add(backWindow);
  const backFrame=new THREE.MeshStandardMaterial({color:0x172b3b,roughness:.55,metalness:.45});
  for(const x of [-2.15,-1.05,0,1.05,2.15]){
    const mullion=new THREE.Mesh(getBoxGeometry(.075,2.2,.06),backFrame);
    mullion.position.set(x,2.55,-33.88);scene.add(mullion);
  }
  for(const y of [1.50,2.55,3.60]){
    const rail=new THREE.Mesh(getBoxGeometry(4.35,.07,.06),backFrame);
    rail.position.set(0,y,-33.88);scene.add(rail);
  }
  const airConditioner=new THREE.Mesh(getBoxGeometry(1.65,.34,.42),new THREE.MeshStandardMaterial({color:0xd9d8c8,roughness:.78}));
  airConditioner.position.set(0,3.93,-33.72);scene.add(airConditioner);
  const acVent=new THREE.Mesh(getBoxGeometry(1.36,.06,.03),new THREE.MeshStandardMaterial({color:0x69716c,roughness:.72}));
  acVent.position.set(0,3.82,-33.49);scene.add(acVent);

  recordLibrary.forEach(function (movie, index) { makePoster(movie, index); });
  recordLibrary.forEach(function (movie, index) { makeSpineTexture(movie, index); });
  buildEntranceFeatureWall();
  buildSelectedTapeDisplay();
  const anomalyTextures = Array.from({ length: 38 }, function (_, index) { return makeAnomalyTexture(index); });
  for (let i = -7; i <= 7; i++) {
    const segment = buildSegment(i, plasterTexture);
    segmentGroups.push(segment);
    scene.add(segment);
  }
  buildWallPosterInstances();
  buildInstancedTapes();
  buildTitleLogo();
  buildAmbientDust();

  const anomalyIndices = new Set();
  for (let i = 0; i < 38; i++) anomalyIndices.add(Math.floor(i * (allTapes.length - 1) / 37));
  let anomalyNumber = 0;
  allTapes.forEach(function (record, index) {
    if (!anomalyIndices.has(index)) return;
    const anomalyIndex = anomalyNumber++;
    record.anomaly = true;
    record.anomalyIndex = anomalyIndex;
    const markerMaterial = new THREE.MeshBasicMaterial({
      map: anomalyTextures[anomalyIndex],
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const marker = new THREE.Mesh(getPlaneGeometry(.19, .28), markerMaterial);
    marker.visible = false;
    marker.renderOrder = 8;
    marker.userData.anomalyIndex = anomalyIndex;
    record.markerMesh = marker;
    anomalyMeshes[anomalyIndex] = marker;
    scene.add(marker);
    updateTapeMarkerPosition(record);
  });

  clock = new THREE.Clock();

  if (navigator.xr && typeof navigator.xr.isSessionSupported === "function") {
    navigator.xr.isSessionSupported("immersive-vr").then(function (supported) {
      document.getElementById("vrButton").hidden = !supported;
    }).catch(function () {});
  }

  document.getElementById("stopButton").addEventListener("click", beginExperience);
  resumeBtn.addEventListener("click", function () {
    const focusTarget = pauseReturnFocus;
    pauseReturnFocus = null;
    pauseLayer.hidden = true;
    restoreDialogFocus(focusTarget);
    if (isTouchDevice) {
      resumeSessionTimer();
      return;
    }
    if (canvas) canvas.focus();
    requestGamePointerLock();
  });
  tapeModal.addEventListener("click", function (event) { if (event.target === tapeModal) closeTapePanel(); });
  document.getElementById("closeTapeBottom").addEventListener("click", closeTapePanel);
  document.getElementById("infoButton").addEventListener("click", openInformation);
  document.getElementById("hudInfoButton").addEventListener("click", openInformation);
  document.getElementById("closeInfo").addEventListener("click", closeInformation);
  survivalToggle.addEventListener("click", function () { setSurvivalMode(!survivalMode); });
  document.getElementById("touchRare").addEventListener("click", function () {
    setSurvivalMode(!survivalMode);
    this.setAttribute("aria-pressed", String(survivalMode));
  });
  document.getElementById("touchPause").addEventListener("click", pauseExperience);
  document.getElementById("flipCover").addEventListener("click", toggleCoverSide);
  document.getElementById("extractVinyl").addEventListener("click", toggleVinylExtraction);
  document.getElementById("genreFilter").addEventListener("click", cycleBrowseGenre);
  document.getElementById("letterFilter").addEventListener("click", cycleBrowseLetters);
  updateBrowseSelectors();
  document.getElementById("touchInspect").addEventListener("click", interact);
  document.getElementById("vrButton").addEventListener("click", enterVR);
  discoverButton.addEventListener("click", openDiscoverPanel);
  document.getElementById("closeDiscover").addEventListener("click", closeDiscoverPanel);
  discoverSearch.addEventListener("input", updateDiscoverResults);
  discoverRack.addEventListener("change", updateDiscoverResults);
  discoverSort.addEventListener("change", updateDiscoverResults);
  document.getElementById("clearDiscover").addEventListener("click",function(){discoverSearch.value="";discoverRack.value="all";discoverSort.value="title";updateDiscoverResults();discoverSearch.focus();});
  touchBrowsePrevious.addEventListener("click",function(){browseAdjacentRecord(-1);});
  touchBrowseNext.addEventListener("click",function(){browseAdjacentRecord(1);});

  document.addEventListener("keydown", function (event) {
    const dialogOpen = !tapeModal.hidden || activeInfo || discoverOpen || !pauseLayer.hidden;
    if (event.key === "Tab" && dialogOpen) {
      trapDialogFocus(event);
      return;
    }
    if (event.code === "Escape" && activeInfo) { closeInformation(); return; }
    if (event.code === "Escape" && !tapeModal.hidden) { closeTapePanel(); return; }
    if (event.code === "Escape" && discoverOpen) { closeDiscoverPanel(); return; }
    if (dialogOpen) {
      if (event.code === "KeyR" && !tapeModal.hidden) {
        event.preventDefault();
        toggleCoverSide();
      }
      return;
    }
    if (event.code === "Space" && gameStarted) {
      if (!event.repeat) jumpRequested = true;
      event.preventDefault();
    }
    keys[event.code] = true;
    if (event.code === "KeyE" && gameStarted) interact();
    if (event.code === "KeyV" && gameStarted) setSurvivalMode(!survivalMode);
    if (event.code === "KeyF" && gameStarted) openDiscoverPanel();
    if (event.code === "KeyQ" && gameStarted) cycleBrowseGenre();
    if (event.code === "KeyZ" && gameStarted) cycleBrowseLetters();
  });
  document.addEventListener("keyup", function (event) {
    keys[event.code] = (activeTouchKeyCounts.get(event.code) || 0) > 0;
    if (event.code === "Space" && !keys.Space) jumpRequested = false;
  });
  const clearHeldControls = releaseGameplayInputs;
  window.addEventListener("blur", clearHeldControls);
  document.addEventListener("visibilitychange", function () {
    handleDocumentVisibilityChange(document.hidden);
  });
  document.addEventListener("pointerlockerror", function () {
    if (!gameStarted || isTouchDevice || !tapeModal.hidden || activeInfo) return;
    pauseSessionTimer();
    pauseReturnFocus = canvas;
    pauseLayer.hidden = false;
    restoreDialogFocus(resumeBtn);
    showToast("MOUSE CAPTURE BLOCKED · USE BACK INSIDE TO RETRY.");
  });
  document.addEventListener("pointerlockchange", function () {
    pointerLocked = document.pointerLockElement === canvas;
    if (!pointerLocked) {
      Object.keys(keys).forEach(function (code) { keys[code] = false; });
      playerVelocity.set(0, 0, 0);
      jumpRequested = false;
    }
    if (!gameStarted || isTouchDevice || !tapeModal.hidden || activeInfo || discoverOpen) return;
    if (pointerLocked) {
      pauseLayer.hidden = true;
      pauseReturnFocus = canvas;
      resumeSessionTimer();
    } else {
      pauseSessionTimer();
      pauseReturnFocus = canvas;
      pauseLayer.hidden = false;
      restoreDialogFocus(resumeBtn);
    }
  });
  document.addEventListener("mousemove", function (event) {
    if (!pointerLocked || !gameStarted) return;
    const movementX = Number.isFinite(event.movementX) ? event.movementX : 0;
    const movementY = Number.isFinite(event.movementY) ? event.movementY : 0;
    yaw -= movementX * .00215;
    pitch = THREE.MathUtils.clamp(pitch - movementY * .00185, -1.26, 1.26);
  });

  canvas.addEventListener("click", function () {
    if (!tapeModal.hidden || activeInfo) return;
    if (!gameStarted) { beginExperience(); return; }
    if (pointerLocked && tapeFocus) interact();
    else if (!isTouchDevice && !pointerLocked) requestGamePointerLock();
  });
  canvas.addEventListener("wheel",function(event){
    if(isTouchDevice||!gameStarted||!tapeModal.hidden||discoverOpen||activeInfo||!pauseLayer.hidden||!tapeFocus)return;
    event.preventDefault();browseAdjacentRecord(event.deltaY>0?1:-1);
  },{passive:false});
  canvas.addEventListener("pointerdown", function (event) {
    if (!isTouchDevice || !gameStarted) return;
    touchLook = { x: event.clientX, y: event.clientY, id: event.pointerId };
    try { canvas.setPointerCapture(event.pointerId); } catch (error) {}
  });
  canvas.addEventListener("pointermove", function (event) {
    if (!isTouchDevice || !gameStarted || !pauseLayer.hidden || !touchLook || touchLook.id !== event.pointerId) return;
    const dx = event.clientX - touchLook.x;
    const dy = event.clientY - touchLook.y;
    yaw -= dx * .006;
    pitch = THREE.MathUtils.clamp(pitch - dy * .004, -1.1, 1.1);
    touchLook.x = event.clientX;
    touchLook.y = event.clientY;
  });
  canvas.addEventListener("pointerup", function () { touchLook = null; });
  canvas.addEventListener("pointercancel", function () { touchLook = null; });
  document.querySelectorAll("#touchControls [data-key]").forEach(function (button) {
    const code = button.dataset.key;
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("pointerdown", function (event) {
      if (!isTouchDevice || !code) return;
      event.preventDefault();
      if (event.pointerId !== undefined && activeTouchPointers.has(event.pointerId)) return;
      if (event.pointerId !== undefined) {
        activeTouchPointers.set(event.pointerId, code);
        activeTouchKeyCounts.set(code, (activeTouchKeyCounts.get(code) || 0) + 1);
      }
      keys[code] = true;
      button.setAttribute("aria-pressed", "true");
      if (code === "Space") jumpRequested = true;
      if (event.pointerId !== undefined && typeof button.setPointerCapture === "function") {
        try { button.setPointerCapture(event.pointerId); } catch (error) {}
      }
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (name) {
      button.addEventListener(name, releaseTouchKeyPointer);
    });
  });
  // Release held controls even when a finger ends outside its original button.
  window.addEventListener("pointerup", releaseTouchKeyPointer, true);
  window.addEventListener("pointercancel", releaseTouchKeyPointer, true);
  document.addEventListener("contextmenu", function (event) { if (isTouchDevice) event.preventDefault(); });

  window.addEventListener("resize", onResize);
  updateAnomalyCounter();
  loadPhotogrammetryTextures();
  loadRealCoverTextures();
  renderer.shadowMap.needsUpdate = true;
  runtimeDiagnostics.ready = true;
  runtimeDiagnostics.lastError = null;
  renderer.setAnimationLoop(animate);
}

function beginExperience(options) {
  if (gameStarted) return;
  const skipPointerLock = Boolean(options && options.skipPointerLock);
  gameStarted = true;
  sessionStartedAt = performance.now();
  sessionAccumulatedSeconds = 0;
  elapsedSeconds = 0;
  sessionTimerPaused = true;
  resumeSessionTimer();
  entryGate.hidden = true;
  hud.hidden = false;
  if (titleLogo) titleLogo.visible = false;
  if (isTouchDevice) touchControls.hidden = false;
  else if (!skipPointerLock) requestGamePointerLock();
}

async function enterVR() {
  if (!navigator.xr) return showToast("WEBXR IS NOT AVAILABLE IN THIS BROWSER.");
  try {
    if (!gameStarted) {
      gameStarted = true;
      sessionStartedAt = performance.now();
      sessionAccumulatedSeconds = 0;
      elapsedSeconds = 0;
      sessionTimerPaused = true;
      resumeSessionTimer();
      entryGate.hidden = true;
      hud.hidden = false;
      if (titleLogo) titleLogo.visible = false;
    }
    activeInfo = false;
    document.getElementById("informationModal").hidden = true;
    const session = await navigator.xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor", "bounded-floor"] });
    await renderer.xr.setSession(session);
    session.addEventListener("select", function () {
      if (tapeModal.hidden && !activeInfo && tapeFocus) interact();
    });
    session.addEventListener("end", function () {
      if (gameStarted && !isTouchDevice) pauseExperience();
    });
    showToast("WELCOME INSIDE.");
  } catch (error) {
    showToast("VR SESSION COULD NOT BE STARTED.");
  }
}

function resizeRenderPipeline() {
  const ratio = Math.min(window.devicePixelRatio || 1, renderQualityScale);
  renderer.setPixelRatio(ratio);
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function onResize() {
  if (!renderer || !camera) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  resizeRenderPipeline();
  if (visualFallbackActive) drawVisualFallback();
}

function updateStoreKeyLight() {
  if (!storeKeyLight || !camera) return;
  // Preserve the original light direction, but recenter its shadow frustum
  // on the player's active aisle instead of leaving it at the entrance.
  storeKeyLight.target.position.set(camera.position.x, 0, camera.position.z - 3.5);
  storeKeyLight.position.set(camera.position.x - 4.5, 7.5, camera.position.z + .5);
  storeKeyLight.target.updateMatrixWorld(true);
  storeKeyLight.updateMatrixWorld(true);
}

function updateStreaming() {
  const z = camera.position.z;
  const playerSection = Math.round(z / SEGMENT_LENGTH);
  if (playerSection === lastStreamingSection) return;
  lastStreamingSection = playerSection;
  let minZ = Math.min.apply(null, segmentGroups.map(function (g) { return g.position.z; }));
  let maxZ = Math.max.apply(null, segmentGroups.map(function (g) { return g.position.z; }));
  let segmentMoved = false;

  for (const group of segmentGroups) {
    let moved = false;
    if (group.position.z > z + SEGMENT_LENGTH * 7) {
      group.position.z = minZ - SEGMENT_LENGTH;
      minZ = group.position.z;
      moved = true;
    } else if (group.position.z < z - SEGMENT_LENGTH * 7) {
      group.position.z = maxZ + SEGMENT_LENGTH;
      maxZ = group.position.z;
      moved = true;
    }
    if (moved) {
      const sectionIndex = Math.round(group.position.z / SEGMENT_LENGTH);
      group.userData.segmentIndex = sectionIndex;
      updateWallPosterInstancesForSegment(group);
      updateTapeInstancesForSegment(group);
      segmentMoved = true;
    }
  }

  // Re-evaluate the whole nearby lighting ring as the player crosses a section.
  // This keeps the next rows illuminated instead of leaving shadows/lights tied to spawn.
  if (playerSection !== lastLightingSection || segmentMoved) {
    updateStoreKeyLight();
    const palettes = [0xd5d3c4, 0xb7d2dc, 0xd5bca4, 0x9ca5c5, 0xd5d3c4];
    segmentGroups.forEach(function (group) {
      const sectionIndex = group.userData.segmentIndex;
      const sectionDistance = Math.abs(sectionIndex - playerSection);
      const castNearbyShadows = !isTouchDevice && sectionDistance <= 2;
      (group.userData.shadowCandidates || []).forEach(function (mesh) {
        mesh.castShadow = castNearbyShadows;
      });
      if (group.userData.ceilingLight) {
        group.userData.ceilingLight.color.setHex(palettes[Math.abs(sectionIndex) % palettes.length]);
        group.userData.ceilingLight.visible = sectionDistance <= 3;
        group.userData.baseLightIntensity = group.userData.ceilingLight.visible ? 1.35 : 0;
        group.userData.ceilingLight.intensity = group.userData.baseLightIntensity;
      }
    });
    renderer.shadowMap.needsUpdate = true;
    lastLightingSection = playerSection;
  }

  if (floorMesh) floorMesh.position.z = z - 200;
  if (ceilingMesh) ceilingMesh.position.z = z - 200;
  endlessWalls.forEach(function (wall) { wall.position.z = z - 200; });
}

function playerCollides(x, z) {
  const radius = PLAYER_RADIUS;
  let testedBoxes = 0;
  for (const segment of segmentGroups) {
    const boxes = segment.userData.collisionBoxes;
    const bounds = segment.userData.collisionBounds;
    if (!boxes || !boxes.length || !bounds) continue;
    const localZ = z - segment.position.z;
    if (localZ < bounds.minZ - radius || localZ > bounds.maxZ + radius ||
        x < bounds.minX - radius || x > bounds.maxX + radius) continue;
    for (const box of boxes) {
      if (localZ < box.minZ - radius || localZ > box.maxZ + radius ||
          x < box.minX - radius || x > box.maxX + radius) continue;
      testedBoxes++;
      const nearestX = THREE.MathUtils.clamp(x, box.minX, box.maxX);
      const nearestZ = THREE.MathUtils.clamp(localZ, box.minZ, box.maxZ);
      const dx = x - nearestX;
      const dz = localZ - nearestZ;
      if (dx * dx + dz * dz < radius * radius) {
        runtimeDiagnostics.lastCollisionBoxesChecked = testedBoxes;
        return true;
      }
    }
  }
  runtimeDiagnostics.lastCollisionBoxesChecked = testedBoxes;
  return false;
}

function updatePlayer(delta) {
  if (!Number.isFinite(delta) || delta < 0) delta = 1 / 60;
  delta = THREE.MathUtils.clamp(delta, 0, .05);
  const inVR = renderer.xr.isPresenting;
  if (!gameStarted || !tapeModal.hidden || activeInfo || discoverOpen || !pauseLayer.hidden ||
      (selectedTapeAnimation && selectedTapeAnimation.returning) ||
      (!isTouchDevice && !pointerLocked && !inVR)) return;
  if (!Number.isFinite(yaw)) yaw = 0;
  if (!Number.isFinite(pitch)) pitch = -0.065;
  if (!Number.isFinite(camera.position.x) || !Number.isFinite(camera.position.y) || !Number.isFinite(camera.position.z)) {
    console.warn("Midnight Records: invalid camera coordinates recovered at the aisle entrance.");
    camera.position.set(0, PLAYER_STANDING_HEIGHT, 3.5);
    playerVelocity.set(0, 0, 0);
    verticalVelocity = 0;
    jumpHeight = 0;
  }
  if (!Number.isFinite(playerVelocity.x) || !Number.isFinite(playerVelocity.y) || !Number.isFinite(playerVelocity.z)) {
    playerVelocity.set(0, 0, 0);
  }
  // Keys absent from the sparse map are undefined; converting them directly with
  // Number(undefined) yields NaN and breaks the entire movement vector.
  let forward = Number(Boolean(keys.KeyW || keys.ArrowUp)) - Number(Boolean(keys.KeyS || keys.ArrowDown));
  let strafe = Number(Boolean(keys.KeyD || keys.ArrowRight)) - Number(Boolean(keys.KeyA || keys.ArrowLeft));
  if (inVR) {
    const session = renderer.xr.getSession();
    if (session) {
      for (const source of session.inputSources) {
        if (!source.gamepad) continue;
        const axes = source.gamepad.axes || [];
        const x = axes.length >= 4 ? axes[2] : axes[0];
        const y = axes.length >= 4 ? axes[3] : axes[1];
        if (Math.abs(x || 0) > .12 || Math.abs(y || 0) > .12) {
          strafe = x || 0;
          forward = -(y || 0);
        }
        const buttons = source.gamepad.buttons || [];
        const jumpPressed = Boolean(buttons[3] && buttons[3].pressed);
        if (jumpPressed && !vrJumpStates.get(source)) jumpRequested = true;
        vrJumpStates.set(source, jumpPressed);
      }
    }
  }
  const running = Boolean(keys.ShiftLeft || keys.ShiftRight);
  const speed = running ? 5.2 : 2.65;
  if (inVR) {
    renderer.xr.getCamera(camera).getWorldDirection(moveDirection);
    moveDirection.y = 0;
    moveDirection.normalize();
  } else {
    moveDirection.set(-Math.sin(yaw), 0, -Math.cos(yaw));
  }
  moveRight.crossVectors(moveDirection, playerWorldUp).normalize();
  moveInput.copy(moveDirection).multiplyScalar(forward).addScaledVector(moveRight, strafe);
  if (moveInput.lengthSq() > 1) moveInput.normalize();
  const hasMoveInput = moveInput.lengthSq() > 0;
  moveTargetVelocity.copy(moveInput).multiplyScalar(speed);
  const acceleration = hasMoveInput ? 11.5 : 8.5;
  playerVelocity.lerp(moveTargetVelocity, 1 - Math.exp(-acceleration * delta));

  // Resolve each horizontal axis separately so the player naturally slides along crate corners.
  const proposedX = THREE.MathUtils.clamp(camera.position.x + playerVelocity.x * delta, -1.17, 1.17);
  if (!playerCollides(proposedX, camera.position.z)) camera.position.x = proposedX;
  else playerVelocity.x = 0;

  const proposedZ = camera.position.z + playerVelocity.z * delta;
  if (!playerCollides(camera.position.x, proposedZ)) camera.position.z = proposedZ;
  else playerVelocity.z = 0;

  const crouched = keys.KeyC || keys.ControlLeft;
  if (jumpRequested) {
    if (jumpHeight === 0) verticalVelocity = PLAYER_JUMP_IMPULSE;
    jumpRequested = false;
  }
  verticalVelocity -= PLAYER_GRAVITY * delta;
  jumpHeight = Math.max(0, jumpHeight + verticalVelocity * delta);
  if (jumpHeight === 0) verticalVelocity = 0;
  const targetHeight = crouched ? PLAYER_CROUCH_HEIGHT : PLAYER_STANDING_HEIGHT;
  const moving = playerVelocity.lengthSq() > .08;
  const gait = running ? 12.5 : 9.0;
  const bobAmount = running ? .035 : .019;
  const bob = moving ? Math.abs(Math.sin(performance.now() * .001 * gait)) * bobAmount : 0;
  const targetCameraY = targetHeight + jumpHeight + bob;
  // Stable exponential damping: the response factor must remain between 0 and 1.
  const heightFollow = 1 - Math.exp(-PLAYER_HEIGHT_RESPONSE * delta);
  camera.position.y += (targetCameraY - camera.position.y) * heightFollow;
  if (!renderer.xr.isPresenting) camera.rotation.set(pitch, yaw, 0, "YXZ");
  if (!Number.isFinite(camera.position.x) || !Number.isFinite(camera.position.y) || !Number.isFinite(camera.position.z)) {
    console.error("Midnight Records: locomotion produced invalid coordinates; player reset.");
    camera.position.set(0, PLAYER_STANDING_HEIGHT, 3.5);
    playerVelocity.set(0, 0, 0);
    verticalVelocity = 0;
    jumpHeight = 0;
  }
  updateStreaming();
}

function updateFocus() {
  if(!gameStarted||!tapeModal.hidden||activeInfo||discoverOpen||!pauseLayer.hidden)return;
  if(handBrowseLockUntil>performance.now()){
    const changed=Math.abs(yaw-handBrowseLockYaw)>.075||Math.abs(pitch-handBrowseLockPitch)>.075;
    if(!changed&&tapeFocus)return;
  }
  handBrowseLockUntil=0;
  const activeCamera=renderer.xr.isPresenting?renderer.xr.getCamera(camera):camera;
  const rayCamera=activeCamera.isArrayCamera&&activeCamera.cameras.length?activeCamera.cameras[0]:activeCamera;
  focusRaycaster.setFromCamera(focusNdc,rayCamera);
  focusRaycaster.far=4.2;
  focusHits.length=0;
  runtimeDiagnostics.focusRaycasts++;
  const hits=focusRaycaster.intersectObjects(tapeMeshes,false,focusHits);
  let next=null;
  for(const hit of hits){
    const record=hit.object.userData.items[hit.instanceId];
    if(matchesBrowseSelection(record)){next=record;break;}
  }
  if(next!==tapeFocus){
    setTapeFocus(next);
    updateFocusPrompt(tapeFocus);
    crosshair.classList.toggle("is-targeting",Boolean(tapeFocus));
    if(tapeFocus && tapeFocus.anomaly && survivalMode) {
      interactionHint.textContent="RARE PRESSING · "+tapeFocus.movie.title+". "+interactionHint.textContent;
    }
  }
}

function animate() {
  if (!renderer || !scene) return;
  try {
    const rawDelta = clock.getDelta();
    const safeRawDelta = Number.isFinite(rawDelta) && rawDelta > 0 ? rawDelta : 0;
    const delta = Math.min(safeRawDelta, .04);
    qualitySampleTime += safeRawDelta;
    qualitySampleFrames++;
    if (qualitySampleFrames >= 180) {
      const averageFrameMs = qualitySampleTime * 1000 / qualitySampleFrames;
      const deviceCap = isTouchDevice ? 1.12 : 1.42;
      const deviceFloor = isTouchDevice ? .82 : .90;
      runtimeDiagnostics.averageFrameMs = Number(averageFrameMs.toFixed(2));
      runtimeDiagnostics.fps = averageFrameMs > 0 ? Math.round(1000 / averageFrameMs) : 0;
      let nextQuality = renderQualityScale;
      if (averageFrameMs > 22 && renderQualityScale > deviceFloor) {
        nextQuality = Math.max(deviceFloor, renderQualityScale - .08);
      } else if (averageFrameMs < 15.8 && renderQualityScale < deviceCap) {
        nextQuality = Math.min(deviceCap, renderQualityScale + .025);
      }
      if (Math.abs(nextQuality - renderQualityScale) >= .005) {
        renderQualityScale = nextQuality;
        resizeRenderPipeline();
      }
      runtimeDiagnostics.qualityScale = Number(renderQualityScale.toFixed(2));
      qualitySampleFrames = 0;
      qualitySampleTime = 0;
    }
    updatePlayer(delta);
    updateSelectedTapeAnimation();
    updateSelectedTapeDiscAnimation();
    updateSelectedTapeCarryMotion(delta);
    updateRackBrowseMotion(delta);
    animationFrameCount++;
    if ((animationFrameCount & 1) === 0) updateAmbientDust(delta * 2);
    if (gameStarted && animationFrameCount % 4 === 0 && !activeInfo && !discoverOpen) updateFocus();
    updateFirstPersonHands(delta);
    updateTimers();
    if ((animationFrameCount & 3) === 0) {
      const flickerTime = performance.now() * .002;
      segmentGroups.forEach(function (group, index) {
        const light = group.userData.ceilingLight;
        if (light && light.visible) {
          light.intensity = group.userData.baseLightIntensity *
            (0.985 + Math.sin(flickerTime + index * 1.7) * .015);
        }
      });
    }
    renderer.info.reset();
    renderer.render(scene, camera);
    runtimeDiagnostics.frameCount++;
    runtimeDiagnostics.drawCalls = renderer.info.render.calls;
    runtimeDiagnostics.triangles = renderer.info.render.triangles;
    runtimeDiagnostics.geometries = renderer.info.memory.geometries;
    runtimeDiagnostics.textures = renderer.info.memory.textures;

    // A blank, background-only frame is almost always a camera/scene visibility problem.
    // Recover the initial view once, then surface a useful diagnostic rather than leaving a
    // featureless screen in front of the player.
    if (gameStarted && !renderer.xr.isPresenting) {
      const visibleDrawCalls = renderer.info.render.calls;
      if (visibleDrawCalls === 0) {
        noDrawCallFrames++;
        stableDrawFrames = 0;
        if (noDrawCallFrames >= 90 && !cameraRecoveryAttempted) {
          cameraRecoveryAttempted = true;
          yaw = -0.06;
          pitch = -0.085;
          camera.position.set(0, PLAYER_STANDING_HEIGHT, 3.5);
          camera.rotation.set(pitch, yaw, 0, "YXZ");
          console.warn("Midnight Records: no visible geometry draw calls; camera reset to entrance crates.");
        }
        // Only show the 2D preview when WebGL reports that it drew no geometry at all.
        // Never infer a blank frame from readPixels on a non-preserved default framebuffer.
        if (noDrawCallFrames >= 300 && !visualFallbackActive) {
          visualFallbackActive = true;
          drawVisualFallback();
          visualFallback.hidden = false;
          showToast("3D ENGINE NOT DRAWING · STORE PREVIEW ACTIVE");
          console.error("Midnight Records: renderer reported zero visible geometry.", {
            drawCalls: visibleDrawCalls,
            sceneChildren: scene.children.length,
            canvas: [canvas.width, canvas.height]
          });
        }
      } else {
        noDrawCallFrames = 0;
        stableDrawFrames++;
        if (visualFallbackActive && stableDrawFrames >= 60) {
          visualFallbackActive = false;
          visualFallback.hidden = true;
          showToast("LIVE 3D STORE RESTORED");
        }
      }
    }
  } catch (error) {
    showStartupError(error);
  }
}

loadSourcedCatalogue().then(function () {
  try {
    setup();
  } catch (error) {
    showStartupError(error);
  }
}).catch(showStartupError);