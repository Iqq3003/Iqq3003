import { THEME } from '../ui/RetroUI.js';

/**
 * Reusable 4-stage cinematic Possession Animation controller for Phaser 3.
 * Visual effects are completely decoupled from possession math & stat fusion.
 *
 * Stages (Success):
 *   1. Soul Extraction — Soul separates into a glowing cyan orb with floating pulse & moves to target.
 *   2. Soul Invasion   — Orb enters target, impact ring, cyan particles, monster dark silhouette, camera shake/zoom.
 *   3. Body Takeover   — Monster eyes glow cyan, swirling energy, brief white/cyan flash, transition to possessed form.
 *   4. Complete        — Commits active character change on player side, plays idle, shows 'POSSESSION COMPLETE'.
 *
 * Failure:
 *   - Soul orb streaks toward target, target resists with red/purple burst, Soul is pushed back to origin.
 */
export class PossessionAnimation {
  constructor(scene, audioHooks = {}) {
    this.scene = scene;
    this.audio = audioHooks || {};
    this.isPlaying = false;
    this.destroyed = false;

    this.activeObjects = new Set();
    this.activeTweens = new Set();
    this.activeTimers = new Set();

    // Auto-cleanup when scene shuts down or is destroyed
    if (scene?.events) {
      this._onShutdown = () => this.destroy();
      scene.events.once('shutdown', this._onShutdown);
      scene.events.once('destroy', this._onShutdown);
    }
  }

  // ==================== SAFE LIFECYCLE HELPERS ====================

  isSceneValid() {
    return Boolean(!this.destroyed && this.scene && this.scene.sys && this.scene.sys.isActive());
  }

  trackObject(obj) {
    if (obj) this.activeObjects.add(obj);
    return obj;
  }

  destroyObject(obj) {
    if (!obj) return;
    this.activeObjects.delete(obj);
    if (obj.active !== false && typeof obj.destroy === 'function') {
      obj.destroy();
    }
  }

  callHook(name) {
    const fn = this.audio?.[name];
    if (typeof fn === 'function') {
      try {
        fn();
      } catch {
        // Optional audio hook must never interrupt animation flow
      }
    }
  }

  delayAsync(ms) {
    return new Promise((resolve) => {
      if (!this.isSceneValid()) {
        resolve(false);
        return;
      }
      const timer = this.scene.time.delayedCall(ms, () => {
        this.activeTimers.delete(timer);
        resolve(this.isSceneValid());
      });
      this.activeTimers.add(timer);
    });
  }

  tweenAsync(config) {
    return new Promise((resolve) => {
      if (!this.isSceneValid()) {
        resolve(false);
        return;
      }
      const origOnComplete = config.onComplete;
      const tween = this.scene.tweens.add({
        ...config,
        onComplete: (...args) => {
          this.activeTweens.delete(tween);
          origOnComplete?.(...args);
          resolve(this.isSceneValid());
        }
      });
      this.activeTweens.add(tween);
    });
  }

  cleanupTransient() {
    for (const timer of this.activeTimers) {
      if (timer && typeof timer.remove === 'function') {
        timer.remove(false);
      }
    }
    this.activeTimers.clear();

    for (const tween of this.activeTweens) {
      if (tween && typeof tween.stop === 'function') {
        tween.stop();
      }
    }
    this.activeTweens.clear();

    for (const obj of this.activeObjects) {
      if (obj && typeof obj.destroy === 'function') {
        obj.destroy();
      }
    }
    this.activeObjects.clear();

    if (this.scene?.cameras?.main) {
      this.scene.cameras.main.setZoom(1);
    }
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.isPlaying = false;
    this.cleanupTransient();
  }

  // ==================== PIXEL-ART VFX PRIMITIVES ====================

  createOrb(x, y) {
    const hasTex = this.scene.textures?.exists('fx_soul_orb');
    const orb = hasTex
      ? this.scene.add.image(x, y, 'fx_soul_orb').setScale(1.1)
      : this.scene.add.rectangle(x, y, 16, 16, 0x5ef2ff, 1);
    orb.setDepth(24);
    return this.trackObject(orb);
  }

  createEyeGlow(x, y) {
    const hasTex = this.scene.textures?.exists('fx_eye_glow');
    const eyes = hasTex
      ? this.scene.add.image(x, y, 'fx_eye_glow').setScale(1.2)
      : this.scene.add.rectangle(x, y, 14, 4, 0x5ef2ff, 1);
    eyes.setDepth(26);
    return this.trackObject(eyes);
  }

  spawnPixelBurst(x, y, colors = [0x5ef2ff], count = 14, spread = 38, duration = 360) {
    if (!this.isSceneValid()) return;
    const hasParticle = this.scene.textures?.exists('fx_particle');

    for (let i = 0; i < count; i++) {
      const tint = colors[i % colors.length];
      const p = hasParticle
        ? this.scene.add.image(x, y, 'fx_particle').setTint(tint)
        : this.scene.add.rectangle(x, y, 4, 4, tint, 1);
      p.setDepth(23);
      this.trackObject(p);

      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const dist = 14 + Math.random() * spread;

      const tween = this.scene.tweens.add({
        targets: p,
        x: Math.round(x + Math.cos(angle) * dist),
        y: Math.round(y + Math.sin(angle) * dist),
        alpha: 0,
        scale: 0.3,
        duration: duration + Math.random() * 140,
        ease: 'Quad.easeOut',
        onComplete: () => {
          this.activeTweens.delete(tween);
          this.destroyObject(p);
        }
      });
      this.activeTweens.add(tween);
    }
  }

  spawnTrailDot(x, y, color = 0x5ef2ff) {
    if (!this.isSceneValid()) return;
    const dot = this.trackObject(this.scene.add.rectangle(x, y, 5, 5, color, 0.85).setDepth(22));
    const tween = this.scene.tweens.add({
      targets: dot,
      alpha: 0,
      scale: 0.25,
      duration: 240,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.activeTweens.delete(tween);
        this.destroyObject(dot);
      }
    });
    this.activeTweens.add(tween);
  }

  spawnImpactRing(x, y, color = 0x5ef2ff) {
    if (!this.isSceneValid()) return;
    const ring = this.trackObject(this.scene.add.rectangle(x, y, 16, 16, color, 0).setDepth(23));
    ring.setStrokeStyle(2, color, 1);
    const tween = this.scene.tweens.add({
      targets: ring,
      scaleX: 3.4,
      scaleY: 3.4,
      alpha: 0,
      duration: 280,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        this.activeTweens.delete(tween);
        this.destroyObject(ring);
      }
    });
    this.activeTweens.add(tween);
  }

  spawnScreenFlash(color = 0x9ef9ff, peakAlpha = 0.45, duration = 260) {
    if (!this.isSceneValid()) return;
    const flash = this.trackObject(
      this.scene.add.rectangle(0, 0, 640, 360, color, peakAlpha).setOrigin(0, 0).setDepth(28)
    );
    const tween = this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      duration,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.activeTweens.delete(tween);
        this.destroyObject(flash);
      }
    });
    this.activeTweens.add(tween);
  }

  // ==================== SUCCESSFUL POSSESSION (4 STAGES) ====================

  async playSuccess(options) {
    if (this.isPlaying || !this.isSceneValid()) {
      return { completed: false, skipped: true };
    }

    const {
      playerSprite,
      playerX,
      playerY,
      enemySprite,
      enemyX,
      enemyY,
      onCommitPossession
    } = options;

    this.isPlaying = true;
    const stagesCompleted = [];

    try {
      // ---------- STAGE 1: SOUL EXTRACTION ----------
      this.callHook('onExtract');
      if (playerSprite && playerSprite.active) {
        await this.tweenAsync({
          targets: playerSprite,
          alpha: 0.18,
          y: playerY - 8,
          duration: 160,
          ease: 'Quad.easeOut'
        });
      }
      if (!this.isSceneValid()) return { completed: false, aborted: true };

      const orb = this.createOrb(playerX, playerY - 8);
      this.spawnPixelBurst(playerX, playerY - 8, [0x5ef2ff, 0xc8fcff], 10, 26, 260);

      // Subtle floating hover pulse before launching
      await this.tweenAsync({
        targets: orb,
        y: playerY - 18,
        scale: 1.25,
        duration: 180,
        ease: 'Sine.easeInOut'
      });
      if (!this.isSceneValid()) return { completed: false, aborted: true };

      // Move Soul orb toward target monster with ghostly pixel trail
      this.callHook('onMove');
      let trailTick = 0;
      await this.tweenAsync({
        targets: orb,
        x: enemyX,
        y: enemyY - 4,
        duration: 360,
        ease: 'Cubic.easeIn',
        onUpdate: () => {
          trailTick += 1;
          if (trailTick % 2 === 0 && orb.active) {
            this.spawnTrailDot(orb.x, orb.y, 0x5ef2ff);
          }
        }
      });
      if (!this.isSceneValid()) return { completed: false, aborted: true };
      stagesCompleted.push('extraction');

      // ---------- STAGE 2: SOUL INVASION ----------
      this.destroyObject(orb);
      this.callHook('onImpact');
      this.spawnImpactRing(enemyX, enemyY, 0x5ef2ff);
      this.spawnPixelBurst(enemyX, enemyY, [0x5ef2ff, 0x188899, 0xc8fcff], 18, 42, 360);

      // Temporarily darken / silhouette the monster sprite
      if (enemySprite && enemySprite.active) {
        if (typeof enemySprite.setTintFill === 'function') {
          enemySprite.setTintFill(0x120924);
        } else if (typeof enemySprite.setTint === 'function') {
          enemySprite.setTint(0x120924);
        }
      }

      if (this.scene.cameras?.main) {
        this.scene.cameras.main.shake(170, 0.008);
        this.scene.cameras.main.zoomTo(1.06, 180);
      }

      if (!(await this.delayAsync(320))) return { completed: false, aborted: true };
      stagesCompleted.push('invasion');

      // ---------- STAGE 3: BODY TAKEOVER ----------
      this.callHook('onTransform');

      // Glowing cyan eyes over the darkened monster silhouette
      const eyeGlow = this.createEyeGlow(enemyX - 6, enemyY - 12);
      this.spawnPixelBurst(enemyX, enemyY, [0x5ef2ff, 0xa66cff, 0xffffff], 20, 48, 420);

      await this.tweenAsync({
        targets: eyeGlow,
        scale: 1.5,
        duration: 240,
        yoyo: true,
        ease: 'Sine.easeInOut'
      });
      if (!this.isSceneValid()) return { completed: false, aborted: true };

      // Brief white/cyan transformation flash
      this.spawnScreenFlash(0x9ef9ff, 0.5, 280);
      if (enemySprite && enemySprite.active && typeof enemySprite.setTintFill === 'function') {
        enemySprite.setTintFill(0xffffff);
      }

      if (this.scene.cameras?.main) {
        this.scene.cameras.main.zoomTo(1.0, 200);
      }

      if (!(await this.delayAsync(200))) return { completed: false, aborted: true };
      this.destroyObject(eyeGlow);
      if (enemySprite && enemySprite.active && typeof enemySprite.clearTint === 'function') {
        enemySprite.clearTint();
      }
      stagesCompleted.push('takeover');

      // ---------- STAGE 4: POSSESSION COMPLETE ----------
      // Commit active character transformation (stats, sprite texture, flipX, idle anim, UI)
      if (typeof onCommitPossession === 'function') {
        onCommitPossession();
      }

      if (playerSprite && playerSprite.active) {
        playerSprite.setPosition(playerX - 18, playerY);
        playerSprite.setAlpha(0.2);
        this.spawnPixelBurst(playerX, playerY, [0x5ef2ff, 0xc8fcff], 18, 36, 360);
        await this.tweenAsync({
          targets: playerSprite,
          x: playerX,
          y: playerY,
          alpha: 1,
          duration: 240,
          ease: 'Back.easeOut'
        });
      }
      if (!this.isSceneValid()) return { completed: false, aborted: true };

      // Short 'POSSESSION COMPLETE' pixel-art banner
      const banner = this.trackObject(
        this.scene.add
          .text(320, 74, 'POSSESSION COMPLETE', {
            fontFamily: THEME.fontFamily,
            fontSize: '15px',
            fontStyle: 'bold',
            color: THEME.textCyan,
            backgroundColor: '#120a24',
            padding: { x: 10, y: 4 },
            stroke: '#07040f',
            strokeThickness: 3
          })
          .setOrigin(0.5)
          .setDepth(29)
      );

      await this.delayAsync(360);
      if (banner.active) {
        await this.tweenAsync({
          targets: banner,
          alpha: 0,
          y: 62,
          duration: 240,
          ease: 'Quad.easeOut'
        });
      }
      this.destroyObject(banner);
      stagesCompleted.push('complete');

      return { completed: true, outcome: 'success', stagesCompleted };
    } finally {
      this.cleanupTransient();
      if (playerSprite && playerSprite.active) {
        playerSprite.setPosition(playerX, playerY);
        playerSprite.setAlpha(1);
      }
      if (enemySprite && enemySprite.active && typeof enemySprite.clearTint === 'function') {
        enemySprite.clearTint();
      }
      this.isPlaying = false;
    }
  }

  // ==================== FAILED POSSESSION SEQUENCE ====================

  async playFailure(options) {
    if (this.isPlaying || !this.isSceneValid()) {
      return { completed: false, skipped: true };
    }

    const { playerSprite, playerX, playerY, enemySprite, enemyX, enemyY } = options;
    this.isPlaying = true;

    try {
      // Stage 1: Soul moves toward target
      this.callHook('onExtract');
      if (playerSprite && playerSprite.active) {
        playerSprite.setAlpha(0.35);
      }

      const orb = this.createOrb(playerX, playerY - 6);
      this.callHook('onMove');

      let trailTick = 0;
      await this.tweenAsync({
        targets: orb,
        x: enemyX - 12,
        y: enemyY - 4,
        duration: 300,
        ease: 'Quad.easeIn',
        onUpdate: () => {
          trailTick += 1;
          if (trailTick % 2 === 0 && orb.active) {
            this.spawnTrailDot(orb.x, orb.y, 0x5ef2ff);
          }
        }
      });
      if (!this.isSceneValid()) return { completed: false, aborted: true };

      // Stage 2: Monster resists with red/purple burst
      this.callHook('onFailure');
      if (enemySprite && enemySprite.active && typeof enemySprite.setTint === 'function') {
        enemySprite.setTint(0xff3b5c);
      }
      this.spawnImpactRing(enemyX, enemyY, 0xe83b52);
      this.spawnPixelBurst(enemyX, enemyY, [0xe83b52, 0xa66cff, 0xff5c77], 20, 44, 380);
      this.spawnScreenFlash(0xe83b52, 0.22, 200);

      if (this.scene.cameras?.main) {
        this.scene.cameras.main.shake(190, 0.01);
      }

      if (orb.active && typeof orb.setTint === 'function') {
        orb.setTint(0xff5c77);
      }

      const resistText = this.trackObject(
        this.scene.add
          .text(enemyX, enemyY - 34, 'RESISTED!', {
            fontFamily: THEME.fontFamily,
            fontSize: '11px',
            fontStyle: 'bold',
            color: THEME.textRed,
            stroke: '#090612',
            strokeThickness: 3
          })
          .setOrigin(0.5)
          .setDepth(27)
      );

      // Push Soul orb back to original position
      let recoilTick = 0;
      await this.tweenAsync({
        targets: orb,
        x: playerX,
        y: playerY,
        duration: 300,
        ease: 'Back.easeOut',
        onUpdate: () => {
          recoilTick += 1;
          if (recoilTick % 2 === 0 && orb.active) {
            this.spawnTrailDot(orb.x, orb.y, 0xe83b52);
          }
        }
      });

      this.destroyObject(orb);
      this.destroyObject(resistText);
      if (enemySprite && enemySprite.active && typeof enemySprite.clearTint === 'function') {
        enemySprite.clearTint();
      }
      if (playerSprite && playerSprite.active) {
        playerSprite.setPosition(playerX, playerY);
        playerSprite.setAlpha(1);
      }

      return { completed: true, outcome: 'failure' };
    } finally {
      this.cleanupTransient();
      if (playerSprite && playerSprite.active) {
        playerSprite.setPosition(playerX, playerY);
        playerSprite.setAlpha(1);
      }
      if (enemySprite && enemySprite.active && typeof enemySprite.clearTint === 'function') {
        enemySprite.clearTint();
      }
      this.isPlaying = false;
    }
  }
}
