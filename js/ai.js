// Smart CPU Fighting AI (Easy / Medium / Hard)
window.GAME = window.GAME || {};

class FighterAI {
  constructor(difficulty = 'medium') {
    this.difficulty = difficulty;
    this.thinkTimer = 0;
    this.currentInput = this.emptyInput();
  }

  emptyInput() {
    return { left: false, right: false, up: false, down: false, punch: false, kick: false, special: false, taunt: false };
  }

  decide(dt, self, opponent) {
    this.thinkTimer -= dt;
    if (this.thinkTimer > 0) {
      // Keep movement/block held, clear one-shot attack buttons
      this.currentInput.punch = false;
      this.currentInput.kick = false;
      this.currentInput.special = false;
      this.currentInput.taunt = false;
      this.currentInput.up = false;
      return this.currentInput;
    }

    const cfg = {
      easy:   { delay: 0.34, aggro: 0.38, blockChance: 0.25, specialChance: 0.25 },
      medium: { delay: 0.20, aggro: 0.62, blockChance: 0.48, specialChance: 0.55 },
      hard:   { delay: 0.11, aggro: 0.84, blockChance: 0.72, specialChance: 0.80 }
    }[this.difficulty] || { delay: 0.2, aggro: 0.62, blockChance: 0.48, specialChance: 0.55 };

    this.thinkTimer = cfg.delay * (0.7 + Math.random() * 0.6);
    const inp = this.emptyInput();

    const dx = opponent.x - self.x;
    const dist = Math.abs(dx);
    const towardLeft = dx < 0;

    // React to incoming attack by blocking or jumping
    if (opponent.isAttacking() && dist < 2.4 && Math.random() < cfg.blockChance) {
      if (opponent.state === 'sweep') {
        inp.up = true; // Jump over low sweep!
      } else {
        inp.down = true;
      }
      this.currentInput = inp;
      return inp;
    }

    // If airborne, execute flying kick!
    if (self.y > 0.3 && dist < 2.6) {
      inp.kick = true;
      this.currentInput = inp;
      return inp;
    }

    // Far away: close distance or occasionally taunt
    if (dist > 2.3) {
      if (Math.random() < 0.08 && dist > 3.6) {
        inp.taunt = true;
      } else if (Math.random() < 0.16) {
        // Jump-in attack!
        inp.up = true;
        if (towardLeft) inp.left = true; else inp.right = true;
      } else {
        if (towardLeft) inp.left = true; else inp.right = true;
      }
      this.currentInput = inp;
      return inp;
    }

    // Mid / Close range combat decisions
    if (Math.random() < cfg.aggro) {
      const r = Math.random();
      if (self.meter >= 50 && r < cfg.specialChance * 0.35) {
        inp.special = true;
      } else if (dist < 1.55 && r < 0.45) {
        inp.punch = true;
      } else if (r < 0.72) {
        inp.kick = true;
      } else if (r < 0.90) {
        inp.down = true;
        inp.kick = true; // Low sweep!
      } else {
        inp.up = true;
        if (towardLeft) inp.left = true; else inp.right = true;
      }
    } else {
      // Footwork spacing: step slightly back or hold guard
      if (Math.random() < 0.5) {
        if (towardLeft) inp.right = true; else inp.left = true;
      } else {
        inp.down = true;
      }
    }

    this.currentInput = inp;
    return inp;
  }
}

window.GAME.FighterAI = FighterAI;
