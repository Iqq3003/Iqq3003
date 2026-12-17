import test from 'node:test';
import assert from 'node:assert/strict';

import { PossessionAnimation } from '../src/systems/PossessionAnimation.js';

function createMockDisplayObject(kind, x = 0, y = 0) {
  return {
    kind,
    x,
    y,
    alpha: 1,
    scale: 1,
    scaleX: 1,
    scaleY: 1,
    active: true,
    destroyed: false,
    tint: null,
    setScale(s) {
      this.scale = s;
      return this;
    },
    setDepth() {
      return this;
    },
    setOrigin() {
      return this;
    },
    setAlpha(a) {
      this.alpha = a;
      return this;
    },
    setPosition(nx, ny) {
      this.x = nx;
      this.y = ny;
      return this;
    },
    setStrokeStyle() {
      return this;
    },
    setTint(t) {
      this.tint = t;
      return this;
    },
    setTintFill(t) {
      this.tint = t;
      return this;
    },
    clearTint() {
      this.tint = null;
      return this;
    },
    destroy() {
      this.active = false;
      this.destroyed = true;
    }
  };
}

function createMockScene({ hasTextures = true, manualMode = false } = {}) {
  const shutdownHandlers = [];
  const createdObjects = [];
  const pendingCallbacks = [];

  const scene = {
    sys: {
      active: true,
      isActive() {
        return this.active;
      }
    },
    textures: {
      exists: () => hasTextures
    },
    events: {
      once(evt, fn) {
        if (evt === 'shutdown' || evt === 'destroy') shutdownHandlers.push(fn);
      },
      emitShutdown() {
        scene.sys.active = false;
        for (const fn of shutdownHandlers) fn();
      }
    },
    cameras: {
      main: {
        zoom: 1,
        shook: 0,
        shake() {
          this.shook += 1;
        },
        zoomTo(z) {
          this.zoom = z;
        },
        setZoom(z) {
          this.zoom = z;
        }
      }
    },
    add: {
      image(x, y) {
        const obj = createMockDisplayObject('image', x, y);
        createdObjects.push(obj);
        return obj;
      },
      rectangle(x, y) {
        const obj = createMockDisplayObject('rectangle', x, y);
        createdObjects.push(obj);
        return obj;
      },
      text(x, y) {
        const obj = createMockDisplayObject('text', x, y);
        createdObjects.push(obj);
        return obj;
      }
    },
    time: {
      delayedCall(_ms, cb) {
        const timer = {
          removed: false,
          remove() {
            this.removed = true;
          }
        };
        if (manualMode) {
          pendingCallbacks.push(() => {
            if (!timer.removed) cb();
          });
        } else {
          queueMicrotask(() => {
            if (!timer.removed) cb();
          });
        }
        return timer;
      }
    },
    tweens: {
      add(config) {
        const tween = {
          stopped: false,
          stop() {
            this.stopped = true;
          }
        };
        const run = () => {
          if (tween.stopped) return;
          config.onUpdate?.();
          config.onComplete?.();
        };
        if (manualMode) {
          pendingCallbacks.push(run);
        } else {
          queueMicrotask(run);
        }
        return tween;
      }
    },
    _createdObjects: createdObjects,
    _pendingCallbacks: pendingCallbacks
  };

  return scene;
}

test('1 & 3. Successful possession plays all 4 stages, fires audio hooks, commits active change, and cleans up', async () => {
  const scene = createMockScene({ hasTextures: true });
  const hookLog = [];
  const anim = new PossessionAnimation(scene, {
    onExtract: () => hookLog.push('extract'),
    onMove: () => hookLog.push('move'),
    onImpact: () => hookLog.push('impact'),
    onTransform: () => hookLog.push('transform'),
    onFailure: () => hookLog.push('failure')
  });

  const playerSprite = createMockDisplayObject('sprite', 148, 166);
  const enemySprite = createMockDisplayObject('sprite', 422, 146);
  let committed = false;

  const res = await anim.playSuccess({
    playerSprite,
    playerX: 148,
    playerY: 166,
    enemySprite,
    enemyX: 422,
    enemyY: 146,
    onCommitPossession: () => {
      committed = true;
    }
  });

  assert.equal(res.completed, true);
  assert.equal(res.outcome, 'success');
  assert.deepEqual(res.stagesCompleted, ['extraction', 'invasion', 'takeover', 'complete']);
  assert.deepEqual(hookLog, ['extract', 'move', 'impact', 'transform']);
  assert.equal(committed, true);
  assert.equal(anim.isPlaying, false);
  assert.equal(anim.activeObjects.size, 0);
  assert.equal(anim.activeTweens.size, 0);
  assert.equal(anim.activeTimers.size, 0);
  assert.equal(scene.cameras.main.zoom, 1);
  assert.equal(playerSprite.alpha, 1);
  assert.equal(enemySprite.tint, null);
});

test('2. Failed possession plays failure sequence, fires onFailure hook, and preserves sprites', async () => {
  const scene = createMockScene({ hasTextures: false }); // Also tests graceful missing-texture fallback!
  const hookLog = [];
  const anim = new PossessionAnimation(scene, {
    onExtract: () => hookLog.push('extract'),
    onMove: () => hookLog.push('move'),
    onFailure: () => hookLog.push('failure')
  });

  const playerSprite = createMockDisplayObject('sprite', 148, 166);
  const enemySprite = createMockDisplayObject('sprite', 422, 146);

  const res = await anim.playFailure({
    playerSprite,
    playerX: 148,
    playerY: 166,
    enemySprite,
    enemyX: 422,
    enemyY: 146
  });

  assert.equal(res.completed, true);
  assert.equal(res.outcome, 'failure');
  assert.deepEqual(hookLog, ['extract', 'move', 'failure']);
  assert.equal(anim.isPlaying, false);
  assert.equal(anim.activeObjects.size, 0);
  assert.equal(playerSprite.x, 148);
  assert.equal(playerSprite.alpha, 1);
  assert.equal(enemySprite.tint, null);
});

test('6 & 7. Concurrent possession calls are blocked while animation is playing (no duplicate sequences)', async () => {
  const scene = createMockScene({ manualMode: true });
  const anim = new PossessionAnimation(scene); // Also tests omitted optional audioHooks

  const playerSprite = createMockDisplayObject('sprite', 148, 166);
  const enemySprite = createMockDisplayObject('sprite', 422, 146);

  const firstPromise = anim.playSuccess({
    playerSprite,
    playerX: 148,
    playerY: 166,
    enemySprite,
    enemyX: 422,
    enemyY: 146
  });

  assert.equal(anim.isPlaying, true);

  // Second call while first is mid-flight must be skipped immediately
  const duplicateRes = await anim.playSuccess({
    playerSprite,
    playerX: 148,
    playerY: 166,
    enemySprite,
    enemyX: 422,
    enemyY: 146
  });
  assert.equal(duplicateRes.skipped, true);
  assert.equal(duplicateRes.completed, false);

  // Clean up via scene shutdown
  scene.events.emitShutdown();
  assert.equal(anim.isPlaying, false);
  assert.equal(anim.activeObjects.size, 0);
  assert.equal(anim.activeTweens.size, 0);
  assert.equal(anim.activeTimers.size, 0);
  // First promise does not leak any objects
  void firstPromise;
});
