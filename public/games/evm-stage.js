// Everyone Vs. Mike: the animated big-screen scenes for the action games, built with the
// Phaser game engine (https://phaser.io, MIT) and Kenney's CC0 art and sounds (public/assets/kenney).
//
// Only the TV runs this. evm.js decides what is happening (it gets the game state from the
// server); this file just makes it move: sprites, particles, camera shake, sound. The characters
// are the same drawings as everywhere else, turned into sprites. If the engine can't load, evm.js
// falls back to its plain scenes.
window.EvmStage = (() => {
  const W = 1600;
  const H = 800;
  const A = '/assets/kenney/';
  let state = 'idle'; // idle -> loading -> ready | failed
  let game = null;
  let holder = null; // the element Phaser draws into; moved into the page slot on every render
  let cur = null; // { v, now } from the last render
  let running = null; // 'shark:12' = scene and round on stage right now

  const art = () => window.GameViews.evm.art;
  const castKey = (c) => (c.one ? 'mike' : `c-${c.avatar.g}-${c.avatar.a}`);

  function preload() {
    if (state !== 'idle') return;
    state = 'loading';
    const s = document.createElement('script');
    s.src = '/vendor/phaser.min.js';
    s.onload = boot;
    s.onerror = () => (state = 'failed');
    document.head.appendChild(s);
  }

  // Turn one of our SVG drawings into a sprite texture.
  function svgTexture(scene, key, svg, w, h) {
    return new Promise((done) => {
      if (scene.textures.exists(key)) return done();
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        if (!scene.textures.exists(key)) scene.textures.addCanvas(key, c);
        done();
      };
      img.onerror = () => done();
      // A standalone image needs the namespace and one size; drop page-only attributes.
      const xml = svg
        .replace(/<svg([^>]*)>/, (m, attrs) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"${attrs.replace(/\s(width|height|class|aria-label)="[^"]*"/g, '')}>`)
        .replace(/\sclass="[^"]*"/g, '');
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
    });
  }

  function boot() {
    const Phaser = window.Phaser;

    // Shared by every scene: load the cast, build once they're ready, then follow the game state.
    class Base extends Phaser.Scene {
      init(data) {
        this.n = data.n;
        this.built = false;
      }
      create() {
        const v = cur.v;
        const a = art();
        const jobs = [svgTexture(this, 'mike', a.mike(400), 400, 447), svgTexture(this, 'net', a.netArt(), 60, 150), ...v.cast.filter((c) => !c.one).map((c) => svgTexture(this, castKey(c), a.crowd(c.avatar, 300), 300, 444)), ...this.extraArt(a)];
        Promise.all(jobs).then(() => {
          if (!this.sys.isActive() || !cur || !cur.v.round) return;
          this.build(cur.v);
          this.built = true;
        });
      }
      extraArt() {
        return [];
      }
      update(time, dt) {
        const v = cur && cur.v;
        if (!this.built || !v || !v.round || v.round.n !== this.n || v.phase !== 'play') return;
        this.step(v, cur.now() - v.round.startedAt, dt, time);
      }
      // --- little helpers ---
      backdrop(key) {
        this.add.image(W / 2, H / 2, key).setDisplaySize(W, H);
      }
      clouds(y0 = 60, y1 = 260) {
        for (let i = 0; i < 4; i++) {
          const c = this.add.image(Phaser.Math.Between(0, W), Phaser.Math.Between(y0, y1), `cloud${1 + (i % 3)}`).setAlpha(0.9).setScale(0.8 + Math.random() * 0.6);
          this.tweens.add({ targets: c, x: c.x + W + 400, duration: 40000 + Math.random() * 30000, repeat: -1, onRepeat: () => (c.x = -300) });
        }
      }
      label(x, y, text, size = 26, bg = '#ffffff') {
        return this.add.text(x, y, text, { fontFamily: 'ui-rounded, Arial Rounded MT Bold, system-ui, sans-serif', fontSize: `${size}px`, fontStyle: 'bold', color: '#1b1638', backgroundColor: bg, padding: { x: 10, y: 3 } }).setOrigin(0.5);
      }
      // Big comic-book word that pops and fades.
      pop(x, y, text, color = '#ffd23f', size = 110) {
        const t = this.add.text(x, y, text, { fontFamily: 'ui-rounded, Arial Rounded MT Bold, system-ui, sans-serif', fontSize: `${size}px`, fontStyle: 'bold', color, stroke: '#1b1638', strokeThickness: 14 }).setOrigin(0.5).setDepth(50).setScale(0.2).setAngle(-8);
        this.tweens.add({ targets: t, scale: 1, angle: 4, duration: 260, ease: 'Back.out' });
        this.tweens.add({ targets: t, alpha: 0, y: y - 60, delay: 900, duration: 400, onComplete: () => t.destroy() });
      }
      sfx(key, volume = 0.6) {
        try {
          this.sound.play(key, { volume });
        } catch (e) {
          /* sound is a bonus */
        }
      }
      burst(key, x, y, n = 14, tint = 0xffffff, config = {}) {
        const e = this.add.particles(x, y, key, { speed: { min: 120, max: 420 }, angle: { min: 0, max: 360 }, scale: { start: 0.5, end: 0 }, lifespan: 700, tint, emitting: false, ...config }).setDepth(40);
        e.explode(n);
        this.time.delayedCall(1200, () => e.destroy());
      }
    }

    // ---------- Shark Attack ----------
    class Shark extends Base {
      extraArt(a) {
        return [svgTexture(this, 'shark', a.sharkMike(), 680, 460)];
      }
      build(v) {
        const p = v.round.pub;
        const g = this.add.graphics();
        g.fillGradientStyle(0x58c7ff, 0x58c7ff, 0x0a4f9e, 0x0a4f9e, 1).fillRect(0, 0, W, H);
        // light rays
        for (let i = 0; i < 5; i++) {
          const ray = this.add.rectangle(200 + i * 300, 300, 90, 900, 0xffffff, 0.07).setAngle(18);
          this.tweens.add({ targets: ray, alpha: 0.02, duration: 1800 + i * 300, yoyo: true, repeat: -1 });
        }
        // the sea bed: faded plants at the back, sand, then weeds and rocks (Kenney Fish Pack)
        for (let x = 60; x < W; x += 150) this.add.image(x, H - 150, 'fish', Phaser.Math.Between(64, 71)).setScale(1.6).setAlpha(0.6);
        for (let x = 64; x < W + 128; x += 128) this.add.image(x, H - 60, 'fish', Phaser.Math.Between(2, 9));
        for (let x = 40; x < W; x += Phaser.Math.Between(90, 190)) {
          const weed = this.add.image(x, H - 96, 'fish', Phaser.Math.RND.pick([10, 11, 14, 15, 28, 29, 32, 33, 46, 47, 48, 82, 83, 84, 85])).setOrigin(0.5, 1).setScale(1.1);
          this.tweens.add({ targets: weed, angle: { from: -4, to: 4 }, duration: 1400 + Math.random() * 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        }
        // little fish minding their own business
        for (let i = 0; i < 7; i++) {
          const f = this.add.image(W + 100 + i * 260, Phaser.Math.Between(120, 560), 'fish', Phaser.Math.RND.pick([72, 74, 76, 78, 80])).setScale(0.7).setAlpha(0.8);
          this.tweens.add({ targets: f, x: -120, duration: 14000 + Math.random() * 9000, repeat: -1, delay: i * 700 });
          this.tweens.add({ targets: f, y: f.y + 30, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        }
        this.add.particles(0, H, 'fish', { frame: [123, 125], x: { min: 0, max: W }, speedY: { min: -160, max: -70 }, scale: { start: 0.5, end: 0.9 }, alpha: { start: 0.7, end: 0 }, lifespan: 5200, frequency: 240 });
        // the shark
        this.shark = this.add.image(230, H / 2, 'shark').setDisplaySize(620, 420).setDepth(10);
        this.tweens.add({ targets: this.shark, y: H / 2 + 26, angle: 3, duration: 620, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        // the swimmers
        this.swimmers = {};
        const n = p.swimmers.length;
        p.swimmers.forEach((w, i) => {
          const c = v.cast.find((x) => x.id === w.id) || { avatar: { g: 'boy', a: 0 } };
          const y = n === 1 ? 400 : 170 + ((i * 3) % n) * (450 / (n - 1));
          const body = this.add.image(0, 0, castKey(c)).setDisplaySize(135, 200).setAngle(72);
          const tag = this.label(0, 86, w.name, 22);
          const box = this.add.container(1300, y, [body, tag]).setDepth(12);
          const splash = this.add.particles(0, 0, 'dot', { speedX: { min: -260, max: -120 }, speedY: { min: -70, max: 70 }, scale: { start: 0.22, end: 0 }, alpha: { start: 0.9, end: 0 }, lifespan: 500, frequency: 70, tint: 0xffffff }).setDepth(11);
          splash.startFollow(box, -70, 0);
          this.swimmers[w.id] = { box, body, splash, eaten: false, phase: Math.random() * 6 };
        });
        this.sfx('go');
      }
      step(v, t, dt, time) {
        const p = v.round.pub;
        const sea = window.GameViews.evm.seaNow(v.round);
        for (const [id, s] of Object.entries(this.swimmers)) {
          if (s.eaten) continue;
          if (sea.caught.includes(id)) {
            s.eaten = true;
            s.splash.stop();
            const { x, y } = s.box;
            this.tweens.add({ targets: this.shark, x: Math.max(260, x - 220), duration: 160, yoyo: true, ease: 'Quad.out' });
            this.cameras.main.shake(260, 0.014);
            this.pop(x, y - 60, 'CHOMP!', '#ff5d5d');
            this.burst('dot', x, y, 22, 0xffffff);
            this.sfx('chomp', 0.9);
            s.body.setTexture('fish', 96).setAngle(0).setDisplaySize(130, 130); // just bones left
            this.tweens.add({ targets: s.box, y: H - 120, alpha: 0.5, duration: 2200, ease: 'Sine.in' });
            continue;
          }
          const gap = Math.max(0, p.head + (sea.pos[id] || 0) - p.speed * sea.s);
          const tx = 520 + Math.min(1, gap / (p.head * 1.5)) * 960;
          s.box.x += (tx - s.box.x) * Math.min(1, dt / 160);
          s.body.setAngle(72 + Math.sin(time / 90 + s.phase) * 9); // kicking
        }
      }
    }

    // ---------- Jump Rope ----------
    class Jump extends Base {
      build(v) {
        this.backdrop('bg-grass');
        this.add.image(1380, 130, 'sun').setScale(0.9);
        this.clouds();
        const line = v.cast.filter((c) => !c.bench).slice(0, 11);
        const gap = Math.min(250, 1300 / line.length);
        const x0 = W / 2 - (gap * (line.length - 1)) / 2;
        const size = Math.min(1, 6 / Math.max(4, line.length));
        this.ground = 690;
        this.back = this.add.graphics().setDepth(1);
        this.front = this.add.graphics().setDepth(5);
        this.jumpers = line.map((c, i) => {
          const h = (c.one ? 400 : 300) * (0.7 + size * 0.3);
          const x = x0 + i * gap;
          const shadow = this.add.ellipse(x, this.ground + 6, h * 0.42, 26, 0x000000, 0.22).setDepth(2);
          const body = this.add.image(x, this.ground, castKey(c)).setOrigin(0.5, 1).setDisplaySize(h * (c.one ? 0.895 : 0.676), h).setDepth(3);
          this.label(x, this.ground + 44, c.name, 22, c.one ? '#ffb703' : '#ffffff').setDepth(6);
          return { id: c.id, body, shadow, out: false };
        });
        this.count = this.add.text(W / 2, 50, '', { fontFamily: 'ui-rounded, system-ui, sans-serif', fontSize: '52px', fontStyle: 'bold', color: '#1b1638', stroke: '#ffffff', strokeThickness: 8 }).setOrigin(0.5).setDepth(8);
        this.lastSwing = -1;
      }
      step(v, t) {
        const r = v.round;
        const sw = window.GameViews.evm.swings(r.pub);
        const next = sw.findIndex((s) => s.at > t);
        const to = next < 0 ? sw[sw.length - 1].at : sw[next].at;
        const from = next > 0 ? sw[next - 1].at : to - r.pub.base;
        const turn = Math.min(1, Math.max(0, (t - from) / (to - from)));
        const sag = 300 * Math.cos(turn * Math.PI * 2);
        const inFront = turn > 0.5;
        const y0 = this.ground - 250;
        const curve = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(40, y0), new Phaser.Math.Vector2(W / 2, y0 + sag * 2 - 50), new Phaser.Math.Vector2(W - 40, y0));
        for (const [gfx, on, width, color] of [[this.back, !inFront, 12, 0xb3541e], [this.front, inFront, 22, 0xff7b2e]]) {
          gfx.clear();
          if (!on) continue;
          gfx.lineStyle(width + 8, 0x1b1638, 1);
          curve.draw(gfx, 48);
          gfx.lineStyle(width, color, 1);
          curve.draw(gfx, 48);
        }
        // everyone still standing hops as the rope comes under
        const u = turn > 0.8 ? (turn - 0.8) / 0.32 : turn < 0.12 ? (turn + 0.2) / 0.32 : -1;
        const hop = u >= 0 ? Math.sin(u * Math.PI) * 130 : 0;
        const outs = r.outIds || [];
        for (const j of this.jumpers) {
          if (!j.out && outs.includes(j.id)) {
            j.out = true;
            this.tweens.add({ targets: j.body, angle: 88, y: this.ground - 30, duration: 320, ease: 'Bounce.out' });
            j.body.setTint(0x9a9ab0);
            this.burst('smoke', j.body.x, this.ground - 20, 10, 0xffffff, { speed: { min: 60, max: 200 }, scale: { start: 0.9, end: 0.2 }, alpha: { start: 0.8, end: 0 } });
            this.pop(j.body.x, this.ground - 330, 'OUT!', '#ff5d5d', 80);
            this.cameras.main.shake(140, 0.006);
            this.sfx('trip', 0.9);
          }
          if (j.out) continue;
          j.body.y = this.ground - hop;
          j.shadow.setScale(1 - hop / 400);
        }
        if (t < r.pub.countdown * 1000) this.count.setText(`Get ready… ${Math.ceil((r.pub.countdown * 1000 - t) / 1000)}`);
        else if (next >= 0) {
          this.count.setText(`Swing ${next + 1}`);
          if (next !== this.lastSwing) {
            this.lastSwing = next;
            if (next > 0) this.sfx('drop', 0.35);
            else this.sfx('go');
          }
        }
      }
    }

    // ---------- T. Rex Chase ----------
    class Rex extends Base {
      extraArt(a) {
        return [svgTexture(this, 'rex', a.rexMike(), 580, 580), svgTexture(this, 'jeep', a.jeep(), 520, 340)];
      }
      build(v) {
        this.sky = this.add.tileSprite(W / 2, H / 2, W, H, 'bg-desert').setTileScale(H / 1024);
        this.add.rectangle(W / 2, H - 50, W, 100, 0xd9a45b).setStrokeStyle(6, 0x1b1638);
        this.dust = this.add.particles(0, 0, 'smoke', { speedX: { min: 160, max: 380 }, speedY: { min: -90, max: -10 }, scale: { start: 0.5, end: 1.3 }, alpha: { start: 0.7, end: 0 }, lifespan: 700, frequency: 60, tint: 0xf3dfb5 }).setDepth(4);
        this.jeep = this.add.image(300, H - 190, 'jeep').setDisplaySize(400, 262).setDepth(5);
        this.dust.startFollow(this.jeep, 170, 90);
        this.tweens.add({ targets: this.jeep, y: this.jeep.y - 14, angle: { from: -2, to: 2 }, duration: 170, yoyo: true, repeat: -1 });
        this.rex = this.add.image(900, H - 96, 'rex').setOrigin(0.5, 1).setDisplaySize(560, 560).setDepth(6);
        this.tweens.add({ targets: this.rex, scaleY: this.rex.scaleY * 0.94, duration: 230, yoyo: true, repeat: -1, onYoyo: () => this.cameras.main.shake(70, 0.004) });
        this.note = this.add.text(W / 2, 60, '', { fontFamily: 'ui-rounded, system-ui, sans-serif', fontSize: '54px', fontStyle: 'bold', color: '#1b1638', stroke: '#ffffff', strokeThickness: 8 }).setOrigin(0.5).setDepth(8);
        this.seenQ = 0;
        this.caught = false;
      }
      step(v, t, dt) {
        const p = v.round.pub;
        this.sky.tilePositionX -= dt * 0.45;
        const tx = 520 + Math.min(10, Math.max(0, p.gap)) * 105;
        this.rex.x += (tx - this.rex.x) * Math.min(1, dt / 260);
        this.note.setText(p.gap <= 0 ? '' : `${p.gap} step${p.gap === 1 ? '' : 's'} behind   🦖 ${p.score.one} – ${p.score.crowd} 🚙`);
        if (p.reveal && this.seenQ !== p.q) {
          this.seenQ = p.q;
          if (p.reveal.side === 'one') {
            this.pop(this.rex.x - 120, 250, 'ROAR!', '#7ae582');
            this.cameras.main.shake(320, 0.014);
            this.sfx('chomp', 0.8);
          } else if (p.reveal.side === 'crowd') {
            this.pop(360, 250, 'ZOOM!', '#ffd23f');
            this.burst('smoke', 470, H - 110, 16, 0xf3dfb5, { speedX: { min: 200, max: 600 }, speedY: { min: -160, max: 0 }, scale: { start: 0.8, end: 1.8 } });
            this.sfx('ding');
          }
        }
        if (p.gap <= 0 && !this.caught) {
          this.caught = true;
          this.dust.stop();
          this.tweens.killTweensOf(this.jeep);
          this.tweens.add({ targets: this.jeep, angle: 170, y: H - 230, duration: 500, ease: 'Back.out' });
          this.pop(W / 2, 330, 'CAUGHT!', '#ff5d5d', 150);
          this.cameras.main.shake(500, 0.02);
          this.sfx('chomp', 1);
        }
      }
    }

    // ---------- Egg Scramble ----------
    class Eggs extends Base {
      extraArt(a) {
        return [svgTexture(this, 'bird', a.bird(), 280, 220), svgTexture(this, 'egg', a.eggArt(), 200, 248)];
      }
      build(v) {
        this.backdrop('bg-forest');
        this.clouds(40, 200);
        this.ground = 720;
        this.bird = this.add.image(200, 110, 'bird').setDisplaySize(190, 150).setDepth(9);
        this.tweens.add({ targets: this.bird, x: W - 200, duration: 4200, yoyo: true, repeat: -1, ease: 'Sine.inOut', onYoyo: () => this.bird.setFlipX(true), onRepeat: () => this.bird.setFlipX(false) });
        this.bird.setFlipX(false);
        this.tweens.add({ targets: this.bird, scaleY: this.bird.scaleY * 0.82, y: 130, duration: 190, yoyo: true, repeat: -1 });
        const runner = (x, key, h, one) => {
          const body = this.add.image(0, 0, key).setOrigin(0.5, 1).setDisplaySize(h * (one ? 0.895 : 0.676), h);
          const net = this.add.image(one ? -h * 0.42 : h * 0.3, -h * 0.5, 'net').setOrigin(0.5, 1).setDisplaySize(h * 0.24, h * 0.6).setAngle(one ? -14 : 14);
          const box = this.add.container(x, this.ground, [net, body]).setDepth(6);
          this.tweens.add({ targets: box, x: x + Phaser.Math.Between(40, 110) * (Math.random() < 0.5 ? -1 : 1), duration: Phaser.Math.Between(500, 1000), yoyo: true, repeat: -1, ease: 'Sine.inOut' });
          this.tweens.add({ targets: body, angle: { from: -5, to: 5 }, duration: 240, yoyo: true, repeat: -1 });
          return box;
        };
        this.mike = runner(280, 'mike', 330, true);
        const others = v.cast.filter((c) => !c.one && !c.bench).slice(0, 7);
        this.crowd = others.map((c, i) => runner(others.length === 1 ? 1180 : 860 + i * (620 / (others.length - 1)), castKey(c), 230, false));
        this.score = { one: this.label(280, this.ground + 44, '🥚 0', 34, '#ffb703').setDepth(8), crowd: this.label(1180, this.ground + 44, '🥚 0', 34, '#2ec4b6').setDepth(8) };
        this.eggs = [];
        this.word = 0;
        this.revealed = 0;
      }
      drop(letters) {
        for (const e of this.eggs) e.destroy();
        const gap = Math.min(150, 1100 / letters.length);
        const x0 = W / 2 - (gap * (letters.length - 1)) / 2;
        this.eggs = [...letters].map((ch, i) => {
          const egg = this.add.image(0, 0, 'egg').setDisplaySize(120, 149);
          const txt = this.add.text(0, 8, ch, { fontFamily: 'ui-rounded, system-ui, sans-serif', fontSize: '74px', fontStyle: 'bold', color: '#1b1638' }).setOrigin(0.5);
          const box = this.add.container(this.bird.x, 150, [egg, txt]).setDepth(7).setScale(0.3);
          this.tweens.add({ targets: box, x: x0 + i * gap, y: 360, scale: 1, angle: { from: -40, to: Phaser.Math.Between(-8, 8) }, duration: 700, delay: i * 110, ease: 'Bounce.out' });
          this.tweens.add({ targets: box, y: 376, duration: 900 + i * 60, delay: 900 + i * 110, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
          box.txt = txt;
          return box;
        });
        this.sfx('drop', 0.5);
      }
      step(v) {
        const p = v.round.pub;
        if (p.n !== this.word && p.letters) {
          this.word = p.n;
          this.drop(p.letters);
        }
        this.score.one.setText(`🥚 ${p.eggs.one}`);
        this.score.crowd.setText(`🥚 ${p.eggs.crowd}`);
        if (!p.reveal || this.revealed === p.n) return;
        this.revealed = p.n;
        const side = p.reveal.side;
        [...p.reveal.word].forEach((ch, i) => this.eggs[i] && this.eggs[i].txt.setText(ch));
        for (const e of this.eggs) this.tweens.killTweensOf(e);
        if (!side) {
          for (const e of this.eggs) this.tweens.add({ targets: e, y: this.ground - 20, scaleY: 0.4, scaleX: 1.3, duration: 420, ease: 'Quad.in', onComplete: () => this.burst('dot', e.x, this.ground - 20, 8, 0xffd23f) });
          this.pop(W / 2, 300, 'SPLAT!', '#ffd23f');
          this.sfx('trip', 0.9);
          return;
        }
        const who = side === 'one' ? [this.mike] : this.crowd;
        for (const b of who) this.tweens.add({ targets: b, y: this.ground - 300, duration: 330, yoyo: true, ease: 'Quad.out' });
        const tx = side === 'one' ? 280 : 1180;
        this.eggs.forEach((e, i) =>
          this.tweens.add({ targets: e, x: tx + (i - this.eggs.length / 2) * 22, y: this.ground - 330, scale: 0.4, duration: 420, delay: 180 + i * 50, ease: 'Back.in', onComplete: () => this.burst('star', e.x, e.y, 6, side === 'one' ? 0xffd23f : 0x2ec4b6) }),
        );
        this.pop(tx, 260, side === 'one' ? 'SWIPED!' : 'GOT IT!', side === 'one' ? '#ffb703' : '#2ec4b6');
        this.sfx('ding', 0.9);
      }
    }

    // Loads Kenney's art and sounds once, then waits.
    class Boot extends Phaser.Scene {
      preload() {
        this.load.spritesheet('fish', `${A}fish.png`, { frameWidth: 128, frameHeight: 128 });
        for (const k of ['bg-grass', 'bg-desert', 'bg-forest', 'cloud1', 'cloud2', 'cloud3', 'sun', 'star', 'smoke', 'dot', 'spark', 'dirt']) this.load.image(k, `${A}${k}.png`);
        for (const k of ['go', 'ready', 'chomp', 'trip', 'ding', 'drop', 'jingle']) this.load.audio(k, `${A}${k}.ogg`);
        this.load.on('loaderror', () => {}); // a missing sound shouldn't stop the show
      }
      create() {
        state = 'ready';
      }
    }

    try {
      holder = document.createElement('div');
      game = new Phaser.Game({ type: Phaser.AUTO, parent: holder, width: W, height: H, transparent: false, backgroundColor: '#8fd3ff', scale: { mode: Phaser.Scale.NONE }, audio: { noAudio: false }, banner: false });
      game.scene.add('boot', Boot, true);
      for (const [key, cls] of [['shark', Shark], ['jump', Jump], ['rex', Rex], ['eggs', Eggs]]) game.scene.add(key, cls, false);
    } catch (e) {
      state = 'failed';
    }
  }

  // Called after every render of the big screen. `slot` is the #evm-phaser element, or null
  // when the page isn't showing an action game.
  function mount(slot, v, ctx) {
    cur = { v, now: ctx.now };
    if (state !== 'ready') return;
    const wanted = slot && v.phase === 'play' && v.round && game.scene.keys[v.round.game.id] ? `${v.round.game.id}:${v.raceNo}:${v.round.n}` : null;
    if (wanted !== running) {
      if (running) game.scene.stop(running.split(':')[0]);
      running = wanted;
      if (wanted) game.scene.start(v.round.game.id, { n: v.round.n });
    }
    if (slot && holder.parentNode !== slot) slot.appendChild(holder);
    if (wanted) game.loop.wake();
    else game.loop.sleep();
  }

  return { preload, mount, ok: () => state === 'ready' };
})();
