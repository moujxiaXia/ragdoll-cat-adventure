/**
 * Ragdoll Cat Adventure Game
 * 偶猫历险记 - HTML5 Canvas + JavaScript Platform Game
 */

// ==================== CONSTANTS ====================
const GRAVITY = 0.6;
const JUMP_FORCE = -14;
const MOVE_SPEED = 5;
const FRICTION = 0.85;
const PLAYER_WIDTH = 50;
const PLAYER_HEIGHT = 40;
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;

// ==================== GAME STATES ====================
const GameState = {
    MENU: 'menu',
    PLAYING: 'playing',
    PAUSED: 'paused',
    LEVEL_COMPLETE: 'level_complete',
    GAME_OVER: 'game_over',
    VICTORY: 'victory'
};

// ==================== COLOR PALETTE ====================
const Colors = {
    // Cat colors (ragdoll - cream/white/blue eyes)
    catBody: '#F5DEB3',       // Wheat/cream
    catFace: '#FFFAF0',       // Floral white
    catEars: '#D2B48C',       // Tan
    catEyes: '#4169E1',       // Royal blue
    catNose: '#FFB6C1',       // Light pink
    catTail: '#DEB887',       // Burlywood

    // Environment
    grass: '#90EE90',        // Light green
    grassDark: '#228B22',    // Forest green
    dirt: '#8B4513',         // Saddle brown
    dirtLight: '#CD853F',    // Peru
    sky: '#87CEEB',          // Sky blue
    skyNight: '#2F4F4F',     // Dark slate gray
    cloud: '#FFFFFF',

    // Platforms
    wood: '#DEB887',
    woodDark: '#8B4513',
    brick: '#CD5C5C',
    brickDark: '#8B0000',
    stone: '#708090',
    stoneDark: '#2F4F4F',

    // Collectibles
    fish: '#FF6347',         // Tomato (orange-red fish)
    fishGold: '#FFD700',     // Gold
    yarn: '#FF69B4',         // Hot pink
    yarnBlue: '#00BFFF',     // Deep sky blue
    milk: '#FFFAF0',         // Floral white
    catnip: '#32CD32',       // Lime green

    // Enemies
    dog: '#D2691E',          // Chocolate
    dogDark: '#8B4513',
    vacuum: '#4A4A4A',       // Dark gray
    vacuumLight: '#808080',
    bird: '#FFD700',         // Gold (yellow bird)
    birdWings: '#FFA500',

    // Hazards
    spikes: '#1C1C1C',
    water: '#1E90FF',
    waterLight: '#87CEEB',

    // UI
    uiText: '#FFFFFF',
    uiAccent: '#FFD700'
};

// ==================== PLAYER CLASS ====================
class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = PLAYER_WIDTH;
        this.height = PLAYER_HEIGHT;
        this.vx = 0;
        this.vy = 0;
        this.onGround = false;
        this.lives = 3;
        this.score = 0;
        this.direction = 1; // 1 = right, -1 = left
        this.invincible = false;
        this.invincibleTimer = 0;
        this.invincibleDuration = 2000; // 2 seconds
        this.catnipPowered = false;
        this.catnipTimer = 0;
        this.catnipDuration = 5000; // 5 seconds
        this.animFrame = 0;
        this.animTimer = 0;
        this.hurt = false;
        this.hurtTimer = 0;
    }

    update(keys, platforms, levelWidth) {
        // Horizontal movement
        if (keys.left) {
            this.vx = -MOVE_SPEED;
            this.direction = -1;
        } else if (keys.right) {
            this.vx = MOVE_SPEED;
            this.direction = 1;
        } else {
            this.vx *= FRICTION;
        }

        // Jumping
        if (keys.jump && this.onGround) {
            this.vy = JUMP_FORCE;
            this.onGround = false;
        }

        // Apply gravity
        this.vy += GRAVITY;

        // Update position
        this.x += this.vx;
        this.y += this.vy;

        // Keep player within level bounds
        if (this.x < 0) this.x = 0;
        if (this.x + this.width > levelWidth) {
            this.x = levelWidth - this.width;
        }

        // Platform collision
        this.onGround = false;
        for (const platform of platforms) {
            this.checkPlatformCollision(platform);
        }

        // Fall off screen = death
        if (this.y > CANVAS_HEIGHT + 100) {
            this.die();
        }

        // Update timers
        if (this.invincible) {
            this.invincibleTimer -= 16;
            if (this.invincibleTimer <= 0) {
                this.invincible = false;
            }
        }

        if (this.catnipPowered) {
            this.catnipTimer -= 16;
            if (this.catnipTimer <= 0) {
                this.catnipPowered = false;
                this.invincible = false;
            }
        }

        if (this.hurt) {
            this.hurtTimer -= 16;
            if (this.hurtTimer <= 0) {
                this.hurt = false;
            }
        }

        // Animation
        this.animTimer += 16;
        if (this.animTimer > 100) {
            this.animTimer = 0;
            this.animFrame = (this.animFrame + 1) % 4;
        }
    }

    checkPlatformCollision(platform) {
        // Check if player is colliding with platform
        if (this.x < platform.x + platform.width &&
            this.x + this.width > platform.x &&
            this.y < platform.y + platform.height &&
            this.y + this.height > platform.y) {

            // Landing on top of platform
            if (this.vy > 0 && this.y + this.height - this.vy <= platform.y) {
                this.y = platform.y - this.height;
                this.vy = 0;
                this.onGround = true;
            }
            // Hitting bottom of platform
            else if (this.vy < 0 && this.y - this.vy >= platform.y + platform.height) {
                this.y = platform.y + platform.height;
                this.vy = 0;
            }
            // Side collision
            else {
                if (this.vx > 0) {
                    this.x = platform.x - this.width;
                } else if (this.vx < 0) {
                    this.x = platform.x + platform.width;
                }
                this.vx = 0;
            }
        }
    }

    takeDamage() {
        if (this.invincible || this.catnipPowered) return false;

        this.lives--;
        this.hurt = true;
        this.hurtTimer = 500;
        this.invincible = true;
        this.invincibleTimer = this.invincibleDuration;

        // Knockback
        this.vy = -8;
        this.vx = -this.direction * 5;

        if (this.lives <= 0) {
            return true; // Player died
        }
        return false;
    }

    die() {
        this.lives = 0;
    }

    addScore(points) {
        this.score += points;
    }

    heal() {
        if (this.lives < 5) {
            this.lives++;
        }
    }

    powerUp() {
        this.catnipPowered = true;
        this.catnipTimer = this.catnipDuration;
        this.invincible = true;
        this.invincibleTimer = this.catnipDuration;
    }

    draw(ctx, cameraX) {
        const drawX = this.x - cameraX;
        const drawY = this.y;

        // Flash when invincible
        if (this.invincible && Math.floor(this.invincibleTimer / 100) % 2 === 0) {
            ctx.globalAlpha = 0.5;
        }

        // Hurt flash
        if (this.hurt) {
            ctx.globalAlpha = 0.7;
        }

        // Draw ragdoll cat
        this.drawCat(ctx, drawX, drawY);

        ctx.globalAlpha = 1;

        // Draw catnip effect
        if (this.catnipPowered) {
            ctx.strokeStyle = Colors.catnip;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(drawX + this.width/2, drawY + this.height/2,
                    this.width/2 + 10 + Math.sin(this.animTimer/50) * 5, 0, Math.PI * 2);
            ctx.stroke();
        }
    }

    drawCat(ctx, x, y) {
        const w = this.width;
        const h = this.height;

        // Body (fluffy)
        ctx.fillStyle = Colors.catBody;
        ctx.beginPath();
        ctx.ellipse(x + w/2, y + h - 10, w/2 - 2, h/2 - 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Head
        ctx.fillStyle = Colors.catFace;
        ctx.beginPath();
        ctx.ellipse(x + w/2, y + h/2 - 5, w/2 - 3, h/2 - 3, 0, 0, Math.PI * 2);
        ctx.fill();

        // Ears
        ctx.fillStyle = Colors.catEars;
        // Left ear
        ctx.beginPath();
        ctx.moveTo(x + 8, y + 8);
        ctx.lineTo(x + 15, y - 8);
        ctx.lineTo(x + 22, y + 8);
        ctx.closePath();
        ctx.fill();
        // Right ear
        ctx.beginPath();
        ctx.moveTo(x + w - 22, y + 8);
        ctx.lineTo(x + w - 15, y - 8);
        ctx.lineTo(x + w - 8, y + 8);
        ctx.closePath();
        ctx.fill();

        // Inner ears (pink)
        ctx.fillStyle = Colors.catNose;
        ctx.beginPath();
        ctx.moveTo(x + 12, y + 5);
        ctx.lineTo(x + 15, y - 2);
        ctx.lineTo(x + 18, y + 5);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x + w - 18, y + 5);
        ctx.lineTo(x + w - 15, y - 2);
        ctx.lineTo(x + w - 12, y + 5);
        ctx.closePath();
        ctx.fill();

        // Eyes (beautiful blue)
        ctx.fillStyle = Colors.catEyes;
        const eyeOffset = this.direction > 0 ? 3 : -3;
        // Left eye
        ctx.beginPath();
        ctx.ellipse(x + w/2 - 10 + eyeOffset, y + h/2 - 5, 5, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        // Right eye
        ctx.beginPath();
        ctx.ellipse(x + w/2 + 10 + eyeOffset, y + h/2 - 5, 5, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Eye shine
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(x + w/2 - 8 + eyeOffset, y + h/2 - 7, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + w/2 + 12 + eyeOffset, y + h/2 - 7, 2, 0, Math.PI * 2);
        ctx.fill();

        // Nose
        ctx.fillStyle = Colors.catNose;
        ctx.beginPath();
        ctx.moveTo(x + w/2, y + h/2);
        ctx.lineTo(x + w/2 - 3, y + h/2 + 4);
        ctx.lineTo(x + w/2 + 3, y + h/2 + 4);
        ctx.closePath();
        ctx.fill();

        // Mouth
        ctx.strokeStyle = Colors.catNose;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + w/2 - 5, y + h/2 + 8);
        ctx.quadraticCurveTo(x + w/2, y + h/2 + 12, x + w/2 + 5, y + h/2 + 8);
        ctx.stroke();

        // Whiskers
        ctx.strokeStyle = '#CCCCCC';
        ctx.lineWidth = 1;
        // Left whiskers
        ctx.beginPath();
        ctx.moveTo(x + w/2 - 12, y + h/2 + 2);
        ctx.lineTo(x - 5, y + h/2);
        ctx.moveTo(x + w/2 - 12, y + h/2 + 5);
        ctx.lineTo(x - 5, y + h/2 + 5);
        ctx.moveTo(x + w/2 - 12, y + h/2 + 8);
        ctx.lineTo(x - 5, y + h/2 + 10);
        ctx.stroke();
        // Right whiskers
        ctx.beginPath();
        ctx.moveTo(x + w/2 + 12, y + h/2 + 2);
        ctx.lineTo(x + w + 5, y + h/2);
        ctx.moveTo(x + w/2 + 12, y + h/2 + 5);
        ctx.lineTo(x + w + 5, y + h/2 + 5);
        ctx.moveTo(x + w/2 + 12, y + h/2 + 8);
        ctx.lineTo(x + w + 5, y + h/2 + 10);
        ctx.stroke();

        // Tail (animated)
        ctx.fillStyle = Colors.catTail;
        const tailWave = Math.sin(this.animTimer / 100) * 8;
        ctx.beginPath();
        ctx.moveTo(x + w/2 - this.direction * 15, y + h - 5);
        ctx.quadraticCurveTo(
            x + w/2 - this.direction * 25 + tailWave,
            y + h - 15,
            x + w/2 - this.direction * 35 + tailWave * 1.5,
            y + h - 20
        );
        ctx.quadraticCurveTo(
            x + w/2 - this.direction * 40 + tailWave * 2,
            y + h - 25,
            x + w/2 - this.direction * 45 + tailWave * 2,
            y + h - 30
        );
        ctx.lineWidth = 6;
        ctx.strokeStyle = Colors.catTail;
        ctx.stroke();

        // Fluffy chest
        ctx.fillStyle = Colors.catFace;
        ctx.beginPath();
        ctx.ellipse(x + w/2, y + h - 5, 8, 5, 0, 0, Math.PI);
        ctx.fill();
    }
}

// ==================== PLATFORM CLASS ====================
class Platform {
    constructor(x, y, width, height, type = 'grass') {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.type = type;
        this.moving = false;
        this.moveDir = 0;
        this.moveRange = 0;
        this.moveSpeed = 2;
        this.originalX = x;
    }

    setMoving(dir, range, speed = 2) {
        this.moving = true;
        this.moveDir = dir;
        this.moveRange = range;
        this.moveSpeed = speed;
        this.originalX = this.x;
    }

    update() {
        if (this.moving) {
            this.x += this.moveDir * this.moveSpeed;
            if (this.x > this.originalX + this.moveRange || this.x < this.originalX - this.moveRange) {
                this.moveDir *= -1;
            }
        }
    }

    draw(ctx, cameraX) {
        const drawX = this.x - cameraX;
        const drawY = this.y;

        // Don't draw if off screen
        if (drawX + this.width < 0 || drawX > CANVAS_WIDTH) return;

        switch (this.type) {
            case 'grass':
                this.drawGrassPlatform(ctx, drawX, drawY);
                break;
            case 'wood':
                this.drawWoodPlatform(ctx, drawX, drawY);
                break;
            case 'brick':
                this.drawBrickPlatform(ctx, drawX, drawY);
                break;
            case 'stone':
                this.drawStonePlatform(ctx, drawX, drawY);
                break;
            default:
                this.drawGrassPlatform(ctx, drawX, drawY);
        }
    }

    drawGrassPlatform(ctx, x, y) {
        // Dirt base
        ctx.fillStyle = Colors.dirt;
        ctx.fillRect(x, y + 5, this.width, this.height - 5);

        // Dirt texture
        ctx.fillStyle = Colors.dirtLight;
        for (let i = 0; i < this.width; i += 20) {
            ctx.fillRect(x + i + 5, y + 10, 8, 4);
            ctx.fillRect(x + i + 15, y + 20, 6, 3);
        }

        // Grass top
        ctx.fillStyle = Colors.grass;
        ctx.fillRect(x, y, this.width, 8);

        // Grass blades
        ctx.fillStyle = Colors.grassDark;
        for (let i = 0; i < this.width; i += 8) {
            ctx.beginPath();
            ctx.moveTo(x + i, y);
            ctx.lineTo(x + i + 4, y - 4);
            ctx.lineTo(x + i + 8, y);
            ctx.closePath();
            ctx.fill();
        }
    }

    drawWoodPlatform(ctx, x, y) {
        // Wood base
        ctx.fillStyle = Colors.wood;
        ctx.fillRect(x, y, this.width, this.height);

        // Wood grain
        ctx.strokeStyle = Colors.woodDark;
        ctx.lineWidth = 1;
        for (let i = 0; i < this.height; i += 8) {
            ctx.beginPath();
            ctx.moveTo(x, y + i);
            ctx.lineTo(x + this.width, y + i);
            ctx.stroke();
        }

        // Wood planks
        ctx.strokeStyle = Colors.woodDark;
        ctx.lineWidth = 2;
        for (let i = 0; i < this.width; i += 40) {
            ctx.beginPath();
            ctx.moveTo(x + i, y);
            ctx.lineTo(x + i, y + this.height);
            ctx.stroke();
        }

        // Border
        ctx.strokeStyle = Colors.woodDark;
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, this.width, this.height);
    }

    drawBrickPlatform(ctx, x, y) {
        ctx.fillStyle = Colors.brick;
        ctx.fillRect(x, y, this.width, this.height);

        // Brick pattern
        ctx.strokeStyle = Colors.brickDark;
        ctx.lineWidth = 1;
        const brickW = 30;
        const brickH = 15;
        for (let row = 0; row < Math.ceil(this.height / brickH); row++) {
            const offset = (row % 2) * (brickW / 2);
            for (let col = 0; col < Math.ceil(this.width / brickW) + 1; col++) {
                const bx = x + col * brickW - offset;
                const by = y + row * brickH;
                if (bx >= x && bx + brickW <= x + this.width) {
                    ctx.strokeRect(bx, by, brickW, brickH);
                }
            }
        }

        ctx.strokeStyle = Colors.brickDark;
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, this.width, this.height);
    }

    drawStonePlatform(ctx, x, y) {
        ctx.fillStyle = Colors.stone;
        ctx.fillRect(x, y, this.width, this.height);

        // Stone texture
        ctx.fillStyle = Colors.stoneDark;
        for (let i = 0; i < 5; i++) {
            const sx = x + Math.random() * (this.width - 20);
            const sy = y + Math.random() * (this.height - 10);
            ctx.fillRect(sx, sy, 10 + Math.random() * 10, 5 + Math.random() * 5);
        }

        ctx.strokeStyle = Colors.stoneDark;
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, this.width, this.height);
    }
}

// ==================== COLLECTIBLE CLASS ====================
class Collectible {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.width = 30;
        this.height = 25;
        this.type = type;
        this.collected = false;
        this.animTimer = 0;
        this.floatOffset = 0;
    }

    update() {
        this.animTimer += 16;
        this.floatOffset = Math.sin(this.animTimer / 200) * 3;
    }

    getPoints() {
        switch (this.type) {
            case 'fish': return 10;
            case 'yarn': return 25;
            case 'goldfish': return 50;
            case 'milk': return 0; // Power-up, no points
            case 'catnip': return 0;
            default: return 10;
        }
    }

    checkCollision(player) {
        if (this.collected) return false;

        const px = player.x;
        const py = player.y;
        const pw = player.width;
        const ph = player.height;

        if (px < this.x + this.width &&
            px + pw > this.x &&
            py < this.y + this.height + this.floatOffset &&
            py + ph > this.y + this.floatOffset) {
            this.collected = true;
            return true;
        }
        return false;
    }

    draw(ctx, cameraX) {
        if (this.collected) return;

        const drawX = this.x - cameraX;
        const drawY = this.y + this.floatOffset;

        if (drawX + this.width < 0 || drawX > CANVAS_WIDTH) return;

        switch (this.type) {
            case 'fish':
                this.drawFish(ctx, drawX, drawY, Colors.fish);
                break;
            case 'goldfish':
                this.drawFish(ctx, drawX, drawY, Colors.fishGold);
                // Sparkle effect
                ctx.fillStyle = '#FFFFFF';
                ctx.beginPath();
                ctx.arc(drawX + 8, drawY + 5, 2 + Math.sin(this.animTimer/50) * 1, 0, Math.PI * 2);
                ctx.fill();
                break;
            case 'yarn':
                this.drawYarn(ctx, drawX, drawY);
                break;
            case 'milk':
                this.drawMilk(ctx, drawX, drawY);
                break;
            case 'catnip':
                this.drawCatnip(ctx, drawX, drawY);
                break;
        }
    }

    drawFish(ctx, x, y, color) {
        ctx.fillStyle = color;

        // Fish body
        ctx.beginPath();
        ctx.ellipse(x + 12, y + 12, 12, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Tail
        ctx.beginPath();
        ctx.moveTo(x + 22, y + 12);
        ctx.lineTo(x + 30, y + 5);
        ctx.lineTo(x + 30, y + 19);
        ctx.closePath();
        ctx.fill();

        // Eye
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(x + 6, y + 10, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(x + 5, y + 10, 2, 0, Math.PI * 2);
        ctx.fill();

        // Fin
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x + 12, y + 4);
        ctx.lineTo(x + 15, y - 2);
        ctx.lineTo(x + 18, y + 4);
        ctx.closePath();
        ctx.fill();
    }

    drawYarn(ctx, x, y) {
        ctx.fillStyle = Colors.yarn;

        // Yarn ball
        ctx.beginPath();
        ctx.arc(x + 15, y + 12, 12, 0, Math.PI * 2);
        ctx.fill();

        // Yarn texture
        ctx.strokeStyle = Colors.yarnBlue;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x + 15, y + 12, 8, 0, Math.PI * 1.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x + 15, y + 12, 5, Math.PI * 0.5, Math.PI);
        ctx.stroke();

        // Yarn strand
        ctx.strokeStyle = Colors.yarn;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 27, y + 12);
        ctx.quadraticCurveTo(x + 35, y + 15, x + 40, y + 25);
        ctx.stroke();
    }

    drawMilk(ctx, x, y) {
        // Bottle
        ctx.fillStyle = Colors.milk;
        ctx.fillRect(x + 8, y + 5, 14, 20);

        // Bottle neck
        ctx.fillRect(x + 10, y, 10, 5);

        // Cap
        ctx.fillStyle = '#FF69B4';
        ctx.fillRect(x + 9, y - 2, 12, 4);

        // Label
        ctx.fillStyle = '#FFB6C1';
        ctx.fillRect(x + 9, y + 10, 12, 8);

        // Milk text
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '6px Arial';
        ctx.fillText('奶', x + 13, y + 16);
    }

    drawCatnip(ctx, x, y) {
        // Leaf shape
        ctx.fillStyle = Colors.catnip;
        ctx.beginPath();
        ctx.moveTo(x + 15, y);
        ctx.quadraticCurveTo(x + 25, y + 8, x + 20, y + 20);
        ctx.quadraticCurveTo(x + 15, y + 25, x + 10, y + 20);
        ctx.quadraticCurveTo(x + 5, y + 8, x + 15, y);
        ctx.fill();

        // Stem
        ctx.strokeStyle = '#228B22';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 15, y + 25);
        ctx.lineTo(x + 15, y + 35);
        ctx.stroke();

        // Vein
        ctx.strokeStyle = '#1D6F1D';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 15, y + 3);
        ctx.lineTo(x + 15, y + 22);
        ctx.stroke();
    }
}

// ==================== ENEMY CLASS ====================
class Enemy {
    constructor(x, y, type, patrolRange = 100) {
        this.x = x;
        this.y = y;
        this.originalX = x;
        this.width = 40;
        this.height = 35;
        this.type = type;
        this.vx = 1.5;
        this.vy = 0;
        this.direction = 1;
        this.patrolRange = patrolRange;
        this.animTimer = 0;
        this.active = true;
        this.flyPattern = null; // For birds
    }

    setFlying(pattern) {
        this.flyPattern = pattern;
        this.vy = 0;
    }

    update() {
        if (!this.active) return;

        this.animTimer += 16;

        switch (this.type) {
            case 'dog':
                this.updateDog();
                break;
            case 'vacuum':
                this.updateVacuum();
                break;
            case 'bird':
                this.updateBird();
                break;
        }
    }

    updateDog() {
        this.x += this.vx * this.direction;
        if (this.x > this.originalX + this.patrolRange) {
            this.direction = -1;
        } else if (this.x < this.originalX - this.patrolRange) {
            this.direction = 1;
        }
    }

    updateVacuum() {
        this.x += this.vx * this.direction * 0.8;
        if (this.x > this.originalX + this.patrolRange) {
            this.direction = -1;
        } else if (this.x < this.originalX - this.patrolRange) {
            this.direction = 1;
        }
    }

    updateBird() {
        if (this.flyPattern === 'wave') {
            this.x += this.vx * this.direction;
            this.y += Math.sin(this.animTimer / 100) * 0.5;
            if (this.x > this.originalX + this.patrolRange) {
                this.direction = -1;
            } else if (this.x < this.originalX - this.patrolRange) {
                this.direction = 1;
            }
        } else if (this.flyPattern === 'circle') {
            this.x = this.originalX + Math.cos(this.animTimer / 200) * this.patrolRange;
            this.y = this.y + Math.sin(this.animTimer / 200) * 30;
        }
    }

    checkCollision(player) {
        if (!this.active) return false;

        const px = player.x;
        const py = player.y;
        const pw = player.width;
        const ph = player.height;

        if (px < this.x + this.width &&
            px + pw > this.x &&
            py < this.y + this.height &&
            py + ph > this.y) {
            return true;
        }
        return false;
    }

    draw(ctx, cameraX) {
        if (!this.active) return;

        const drawX = this.x - cameraX;
        const drawY = this.y;

        if (drawX + this.width < -50 || drawX > CANVAS_WIDTH + 50) return;

        switch (this.type) {
            case 'dog':
                this.drawDog(ctx, drawX, drawY);
                break;
            case 'vacuum':
                this.drawVacuum(ctx, drawX, drawY);
                break;
            case 'bird':
                this.drawBird(ctx, drawX, drawY);
                break;
        }
    }

    drawDog(ctx, x, y) {
        const wobble = Math.sin(this.animTimer / 100) * 2;

        // Body
        ctx.fillStyle = Colors.dog;
        ctx.beginPath();
        ctx.ellipse(x + 20 + wobble, y + 20, 18, 14, 0, 0, Math.PI * 2);
        ctx.fill();

        // Head
        ctx.fillStyle = Colors.dog;
        ctx.beginPath();
        ctx.ellipse(x + 35 + wobble, y + 12, 12, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        // Ears (floppy)
        ctx.fillStyle = Colors.dogDark;
        // Left ear
        ctx.beginPath();
        ctx.ellipse(x + 28 + wobble, y + 5, 5, 8, -0.3, 0, Math.PI * 2);
        ctx.fill();
        // Right ear
        ctx.beginPath();
        ctx.ellipse(x + 40 + wobble, y + 5, 5, 8, 0.3, 0, Math.PI * 2);
        ctx.fill();

        // Eyes
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(x + 32 + wobble, y + 10, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(x + 33 + wobble, y + 10, 2, 0, Math.PI * 2);
        ctx.fill();

        // Nose
        ctx.fillStyle = '#2F2F2F';
        ctx.beginPath();
        ctx.ellipse(x + 42 + wobble, y + 14, 3, 2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Mouth
        ctx.strokeStyle = Colors.dogDark;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 40 + wobble, y + 18);
        ctx.lineTo(x + 45 + wobble, y + 16);
        ctx.stroke();

        // Legs
        ctx.fillStyle = Colors.dogDark;
        const legOffset = Math.sin(this.animTimer / 80) * 3;
        ctx.fillRect(x + 5, y + 30 - legOffset, 6, 8);
        ctx.fillRect(x + 15, y + 30 + legOffset, 6, 8);
        ctx.fillRect(x + 25, y + 30 - legOffset, 6, 8);
        ctx.fillRect(x + 35, y + 30 + legOffset, 6, 8);

        // Tail
        ctx.strokeStyle = Colors.dog;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x + 2, y + 15);
        ctx.quadraticCurveTo(x - 5, y + 10 + Math.sin(this.animTimer/50) * 5,
                             x - 8, y + 5 + Math.sin(this.animTimer/50) * 8);
        ctx.stroke();
    }

    drawVacuum(ctx, x, y) {
        // Main body
        ctx.fillStyle = Colors.vacuum;
        ctx.fillRect(x + 5, y + 5, 30, 25);

        // Top detail
        ctx.fillStyle = Colors.vacuumLight;
        ctx.fillRect(x + 10, y + 8, 20, 5);

        // Wheels
        ctx.fillStyle = '#333333';
        ctx.beginPath();
        ctx.arc(x + 10, y + 35, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + 30, y + 35, 5, 0, Math.PI * 2);
        ctx.fill();

        // Handle
        ctx.strokeStyle = Colors.vacuumLight;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + 20, y + 5);
        ctx.lineTo(x + 20, y - 10);
        ctx.lineTo(x + 35, y - 15);
        ctx.stroke();

        // Noise indicator (wavy lines)
        ctx.strokeStyle = '#FF6B6B';
        ctx.lineWidth = 1;
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(x + 35 + i * 5, y + 15);
            ctx.quadraticCurveTo(x + 37 + i * 5, y + 12,
                                 x + 40 + i * 5, y + 15);
            ctx.stroke();
        }

        // Front nozzle
        ctx.fillStyle = Colors.vacuum;
        ctx.fillRect(x, y + 15, 8, 10);
    }

    drawBird(ctx, x, y) {
        const wingFlap = Math.sin(this.animTimer / 50) * 15;

        // Body
        ctx.fillStyle = Colors.bird;
        ctx.beginPath();
        ctx.ellipse(x + 20, y + 15, 12, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Head
        ctx.fillStyle = Colors.bird;
        ctx.beginPath();
        ctx.ellipse(x + 30, y + 12, 8, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Wings
        ctx.fillStyle = Colors.birdWings;
        // Left wing
        ctx.beginPath();
        ctx.moveTo(x + 15, y + 15);
        ctx.lineTo(x + 5, y + 15 - wingFlap);
        ctx.lineTo(x + 10, y + 20);
        ctx.closePath();
        ctx.fill();
        // Right wing
        ctx.beginPath();
        ctx.moveTo(x + 25, y + 15);
        ctx.lineTo(x + 35, y + 15 - wingFlap);
        ctx.lineTo(x + 30, y + 20);
        ctx.closePath();
        ctx.fill();

        // Eye
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(x + 32, y + 10, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(x + 33, y + 10, 1.5, 0, Math.PI * 2);
        ctx.fill();

        // Beak
        ctx.fillStyle = '#FF8C00';
        ctx.beginPath();
        ctx.moveTo(x + 38, y + 12);
        ctx.lineTo(x + 45, y + 14);
        ctx.lineTo(x + 38, y + 16);
        ctx.closePath();
        ctx.fill();

        // Tail
        ctx.fillStyle = Colors.birdWings;
        ctx.beginPath();
        ctx.moveTo(x + 8, y + 15);
        ctx.lineTo(x, y + 10);
        ctx.lineTo(x, y + 20);
        ctx.closePath();
        ctx.fill();
    }
}

// ==================== HAZARD CLASS ====================
class Hazard {
    constructor(x, y, width, height, type) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.type = type;
        this.animTimer = 0;
    }

    update() {
        this.animTimer += 16;
    }

    checkCollision(player) {
        const px = player.x;
        const py = player.y;
        const pw = player.width;
        const ph = player.height;

        return (px < this.x + this.width &&
                px + pw > this.x &&
                py < this.y + this.height &&
                py + ph > this.y);
    }

    draw(ctx, cameraX) {
        const drawX = this.x - cameraX;
        const drawY = this.y;

        if (drawX + this.width < 0 || drawX > CANVAS_WIDTH) return;

        switch (this.type) {
            case 'spikes':
                this.drawSpikes(ctx, drawX, drawY);
                break;
            case 'water':
                this.drawWater(ctx, drawX, drawY);
                break;
        }
    }

    drawSpikes(ctx, x, y) {
        ctx.fillStyle = Colors.spikes;
        const spikeWidth = 15;
        const numSpikes = Math.floor(this.width / spikeWidth);

        for (let i = 0; i < numSpikes; i++) {
            ctx.beginPath();
            ctx.moveTo(x + i * spikeWidth, y + this.height);
            ctx.lineTo(x + i * spikeWidth + spikeWidth/2, y);
            ctx.lineTo(x + i * spikeWidth + spikeWidth, y + this.height);
            ctx.closePath();
            ctx.fill();
        }
    }

    drawWater(ctx, x, y) {
        // Water base
        ctx.fillStyle = Colors.water;
        ctx.fillRect(x, y + 5, this.width, this.height - 5);

        // Water surface waves
        ctx.fillStyle = Colors.waterLight;
        const waveOffset = Math.sin(this.animTimer / 100) * 3;
        for (let i = 0; i < this.width; i += 20) {
            ctx.beginPath();
            ctx.moveTo(x + i, y + 5);
            ctx.quadraticCurveTo(x + i + 10, y + waveOffset,
                                 x + i + 20, y + 5);
            ctx.lineTo(x + i + 20, y + 10);
            ctx.lineTo(x + i, y + 10);
            ctx.closePath();
            ctx.fill();
        }
    }
}

// ==================== LEVEL CLASS ====================
class Level {
    constructor(id, name, width, platforms, collectibles, enemies, hazards, startX, background) {
        this.id = id;
        this.name = name;
        this.width = width;
        this.platforms = platforms;
        this.collectibles = collectibles;
        this.enemies = enemies;
        this.hazards = hazards;
        this.startX = startX;
        this.startY = CANVAS_HEIGHT - 100;
        this.background = background;
        this.completed = false;
    }

    update(player) {
        // Update moving platforms
        this.platforms.forEach(p => p.update());

        // Update collectibles
        this.collectibles.forEach(c => c.update());

        // Update enemies
        this.enemies.forEach(e => e.update());

        // Update hazards
        this.hazards.forEach(h => h.update());

        // Check collectible collisions
        for (const collectible of this.collectibles) {
            if (collectible.checkCollision(player)) {
                const points = collectible.getPoints();
                if (points > 0) {
                    player.addScore(points);
                }
                if (collectible.type === 'milk') {
                    player.heal();
                }
                if (collectible.type === 'catnip') {
                    player.powerUp();
                }
            }
        }

        // Check enemy collisions
        for (const enemy of this.enemies) {
            if (enemy.checkCollision(player)) {
                const died = player.takeDamage();
                if (died) {
                    return 'game_over';
                }
            }
        }

        // Check hazard collisions
        for (const hazard of this.hazards) {
            if (hazard.checkCollision(player)) {
                // Instant death from spikes/water
                player.lives = 0;
                return 'game_over';
            }
        }

        // Check level completion (reached end)
        if (player.x + player.width >= this.width - 50) {
            this.completed = true;
            return 'level_complete';
        }

        return 'playing';
    }

    draw(ctx, cameraX) {
        // Draw background
        this.drawBackground(ctx, cameraX);

        // Draw platforms
        this.platforms.forEach(p => p.draw(ctx, cameraX));

        // Draw hazards
        this.hazards.forEach(h => h.draw(ctx, cameraX));

        // Draw collectibles
        this.collectibles.forEach(c => c.draw(ctx, cameraX));

        // Draw enemies
        this.enemies.forEach(e => e.draw(ctx, cameraX));
    }

    drawBackground(ctx, cameraX) {
        // Sky gradient
        const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
        gradient.addColorStop(0, this.background.skyTop);
        gradient.addColorStop(1, this.background.skyBottom);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // Parallax clouds
        ctx.fillStyle = Colors.cloud;
        const cloudParallax = cameraX * 0.3;
        for (let i = 0; i < 5; i++) {
            const cx = (i * 200 - cloudParallax) % (CANVAS_WIDTH + 100);
            const cy = 50 + i * 30;
            ctx.beginPath();
            ctx.arc(cx, cy, 30, 0, Math.PI * 2);
            ctx.arc(cx + 25, cy - 10, 25, 0, Math.PI * 2);
            ctx.arc(cx + 50, cy, 20, 0, Math.PI * 2);
            ctx.fill();
        }

        // Background decorations based on level
        if (this.background.type === 'livingroom') {
            this.drawLivingRoomBg(ctx, cameraX);
        } else if (this.background.type === 'garden') {
            this.drawGardenBg(ctx, cameraX);
        } else if (this.background.type === 'city') {
            this.drawCityBg(ctx, cameraX);
        }
    }

    drawLivingRoomBg(ctx, cameraX) {
        // Wallpaper pattern
        const wallpaperParallax = cameraX * 0.5;
        ctx.fillStyle = '#FFE4E1';
        for (let i = 0; i < CANVAS_WIDTH + 100; i += 50) {
            const wx = i - wallpaperParallax % 50;
            ctx.fillRect(wx, 100, 40, CANVAS_HEIGHT - 100);
        }

        // Furniture silhouettes
        ctx.fillStyle = '#8B7355';
        // Sofa
        ctx.fillRect(100 - cameraX * 0.7, CANVAS_HEIGHT - 200, 150, 60);
        // Bookshelf
        ctx.fillStyle = '#654321';
        ctx.fillRect(350 - cameraX * 0.7, CANVAS_HEIGHT - 250, 80, 150);
    }

    drawGardenBg(ctx, cameraX) {
        // Trees
        const treeParallax = cameraX * 0.4;
        ctx.fillStyle = '#228B22';
        for (let i = 0; i < 3; i++) {
            const tx = 100 + i * 300 - treeParallax;
            // Tree crown
            ctx.beginPath();
            ctx.arc(tx, CANVAS_HEIGHT - 200, 50, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(tx - 30, CANVAS_HEIGHT - 180, 40, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(tx + 30, CANVAS_HEIGHT - 180, 40, 0, Math.PI * 2);
            ctx.fill();
            // Trunk
            ctx.fillStyle = '#8B4513';
            ctx.fillRect(tx - 10, CANVAS_HEIGHT - 150, 20, 100);
            ctx.fillStyle = '#228B22';
        }

        // Flowers
        ctx.fillStyle = '#FF69B4';
        for (let i = 0; i < 10; i++) {
            const fx = i * 80 - cameraX * 0.6;
            ctx.beginPath();
            ctx.arc(fx, CANVAS_HEIGHT - 50, 5, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    drawCityBg(ctx, cameraX) {
        // Buildings
        const buildingParallax = cameraX * 0.6;
        ctx.fillStyle = '#4A4A4A';
        for (let i = 0; i < 5; i++) {
            const bx = i * 150 - buildingParallax;
            const bh = 100 + Math.sin(i) * 50;
            ctx.fillRect(bx, CANVAS_HEIGHT - bh - 100, 100, bh + 100);

            // Windows
            ctx.fillStyle = '#FFE4B5';
            for (let row = 0; row < Math.floor(bh / 30); row++) {
                for (let col = 0; col < 3; col++) {
                    ctx.fillRect(bx + 15 + col * 30, CANVAS_HEIGHT - bh - 80 + row * 30, 20, 20);
                }
            }
            ctx.fillStyle = '#4A4A4A';
        }

        // Street lamps
        ctx.fillStyle = '#333333';
        for (let i = 0; i < 3; i++) {
            const lx = 200 + i * 400 - cameraX * 0.8;
            ctx.fillRect(lx, CANVAS_HEIGHT - 150, 5, 100);
            ctx.fillStyle = '#FFD700';
            ctx.beginPath();
            ctx.arc(lx + 2, CANVAS_HEIGHT - 155, 10, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#333333';
        }
    }
}

// ==================== LEVEL DATA ====================
function createLevel1() {
    const platforms = [
        // Ground
        new Platform(0, CANVAS_HEIGHT - 50, 300, 50, 'grass'),
        new Platform(400, CANVAS_HEIGHT - 50, 400, 50, 'grass'),
        new Platform(900, CANVAS_HEIGHT - 50, 200, 50, 'grass'),
        new Platform(1200, CANVAS_HEIGHT - 50, 300, 50, 'grass'),
        new Platform(1600, CANVAS_HEIGHT - 50, 400, 50, 'grass'),

        // Floating platforms
        new Platform(350, CANVAS_HEIGHT - 150, 80, 20, 'wood'),
        new Platform(550, CANVAS_HEIGHT - 200, 100, 20, 'wood'),
        new Platform(800, CANVAS_HEIGHT - 180, 80, 20, 'wood'),
        new Platform(1000, CANVAS_HEIGHT - 120, 100, 20, 'wood'),
        new Platform(1400, CANVAS_HEIGHT - 150, 80, 20, 'wood'),
        new Platform(1700, CANVAS_HEIGHT - 200, 100, 20, 'wood'),
    ];

    const collectibles = [
        new Collectible(100, CANVAS_HEIGHT - 100, 'fish'),
        new Collectible(200, CANVAS_HEIGHT - 100, 'fish'),
        new Collectible(380, CANVAS_HEIGHT - 200, 'fish'),
        new Collectible(450, CANVAS_HEIGHT - 100, 'yarn'),
        new Collectible(600, CANVAS_HEIGHT - 250, 'fish'),
        new Collectible(850, CANVAS_HEIGHT - 230, 'fish'),
        new Collectible(1050, CANVAS_HEIGHT - 170, 'yarn'),
        new Collectible(1300, CANVAS_HEIGHT - 100, 'fish'),
        new Collectible(1450, CANVAS_HEIGHT - 200, 'goldfish'),
        new Collectible(1750, CANVAS_HEIGHT - 250, 'fish'),
        new Collectible(1800, CANVAS_HEIGHT - 100, 'milk'),
    ];

    const enemies = [
        new Enemy(500, CANVAS_HEIGHT - 85, 'dog', 80),
        new Enemy(1100, CANVAS_HEIGHT - 85, 'dog', 60),
        new Enemy(700, CANVAS_HEIGHT - 250, 'bird', 100),
    ];

    const hazards = [];

    const background = {
        skyTop: '#87CEEB',
        skyBottom: '#E0F7FA',
        type: 'livingroom'
    };

    return new Level(1, '客厅 Living Room', 2000, platforms, collectibles, enemies, hazards, 50, background);
}

function createLevel2() {
    const platforms = [
        // Ground sections
        new Platform(0, CANVAS_HEIGHT - 50, 200, 50, 'grass'),
        new Platform(300, CANVAS_HEIGHT - 50, 150, 50, 'grass'),
        new Platform(550, CANVAS_HEIGHT - 50, 200, 50, 'grass'),
        new Platform(850, CANVAS_HEIGHT - 50, 150, 50, 'grass'),
        new Platform(1100, CANVAS_HEIGHT - 50, 200, 50, 'grass'),
        new Platform(1400, CANVAS_HEIGHT - 50, 200, 50, 'grass'),
        new Platform(1700, CANVAS_HEIGHT - 50, 150, 50, 'grass'),
        new Platform(2000, CANVAS_HEIGHT - 50, 300, 50, 'grass'),

        // Floating platforms
        new Platform(200, CANVAS_HEIGHT - 150, 60, 20, 'wood'),
        new Platform(400, CANVAS_HEIGHT - 200, 80, 20, 'wood'),
        new Platform(600, CANVAS_HEIGHT - 180, 100, 20, 'wood'),
        new Platform(800, CANVAS_HEIGHT - 250, 60, 20, 'wood'),
        new Platform(1000, CANVAS_HEIGHT - 200, 80, 20, 'wood'),
        new Platform(1200, CANVAS_HEIGHT - 150, 100, 20, 'wood'),
        new Platform(1500, CANVAS_HEIGHT - 220, 80, 20, 'wood'),
        new Platform(1750, CANVAS_HEIGHT - 180, 60, 20, 'wood'),
        new Platform(1900, CANVAS_HEIGHT - 250, 100, 20, 'wood'),
        new Platform(2100, CANVAS_HEIGHT - 150, 80, 20, 'wood'),
    ];

    // Moving platform
    const movingPlat = new Platform(1300, CANVAS_HEIGHT - 200, 100, 20, 'wood');
    movingPlat.setMoving(1, 100, 2);

    const collectibles = [
        new Collectible(80, CANVAS_HEIGHT - 100, 'fish'),
        new Collectible(230, CANVAS_HEIGHT - 200, 'fish'),
        new Collectible(350, CANVAS_HEIGHT - 100, 'yarn'),
        new Collectible(440, CANVAS_HEIGHT - 250, 'fish'),
        new Collectible(650, CANVAS_HEIGHT - 230, 'fish'),
        new Collectible(850, CANVAS_HEIGHT - 300, 'goldfish'),
        new Collectible(1050, CANVAS_HEIGHT - 250, 'fish'),
        new Collectible(1250, CANVAS_HEIGHT - 200, 'yarn'),
        new Collectible(1350, CANVAS_HEIGHT - 270, 'fish'),
        new Collectible(1550, CANVAS_HEIGHT - 270, 'fish'),
        new Collectible(1800, CANVAS_HEIGHT - 230, 'fish'),
        new Collectible(1950, CANVAS_HEIGHT - 300, 'yarn'),
        new Collectible(2150, CANVAS_HEIGHT - 200, 'catnip'),
    ];

    const enemies = [
        new Enemy(350, CANVAS_HEIGHT - 85, 'dog', 50),
        new Enemy(600, CANVAS_HEIGHT - 85, 'vacuum', 70),
        new Enemy(1150, CANVAS_HEIGHT - 85, 'dog', 60),
        new Enemy(1450, CANVAS_HEIGHT - 85, 'vacuum', 50),
        new Enemy(300, CANVAS_HEIGHT - 280, 'bird', 150),
        new Enemy(900, CANVAS_HEIGHT - 320, 'bird', 100),
        new Enemy(1600, CANVAS_HEIGHT - 280, 'bird', 120),
    ];

    const hazards = [
        new Hazard(250, CANVAS_HEIGHT - 50, 50, 20, 'water'),
        new Hazard(750, CANVAS_HEIGHT - 50, 50, 20, 'water'),
        new Hazard(1050, CANVAS_HEIGHT - 50, 50, 20, 'spikes'),
        new Hazard(1650, CANVAS_HEIGHT - 50, 50, 20, 'water'),
    ];

    const background = {
        skyTop: '#87CEEB',
        skyBottom: '#90EE90',
        type: 'garden'
    };

    return new Level(2, '花园 Garden', 2300, [...platforms, movingPlat], collectibles, enemies, hazards, 50, background);
}

function createLevel3() {
    const platforms = [
        // Sparse ground
        new Platform(0, CANVAS_HEIGHT - 50, 150, 50, 'stone'),
        new Platform(250, CANVAS_HEIGHT - 50, 100, 50, 'stone'),
        new Platform(450, CANVAS_HEIGHT - 50, 100, 50, 'brick'),
        new Platform(700, CANVAS_HEIGHT - 50, 150, 50, 'brick'),
        new Platform(950, CANVAS_HEIGHT - 50, 100, 50, 'stone'),
        new Platform(1200, CANVAS_HEIGHT - 50, 100, 50, 'brick'),
        new Platform(1450, CANVAS_HEIGHT - 50, 150, 50, 'stone'),
        new Platform(1700, CANVAS_HEIGHT - 50, 100, 50, 'brick'),
        new Platform(1950, CANVAS_HEIGHT - 50, 200, 50, 'stone'),
        new Platform(2250, CANVAS_HEIGHT - 50, 150, 50, 'stone'),

        // High platforms - requires precise jumping
        new Platform(150, CANVAS_HEIGHT - 200, 50, 20, 'stone'),
        new Platform(280, CANVAS_HEIGHT - 250, 60, 20, 'wood'),
        new Platform(400, CANVAS_HEIGHT - 200, 50, 20, 'stone'),
        new Platform(550, CANVAS_HEIGHT - 280, 50, 20, 'wood'),
        new Platform(680, CANVAS_HEIGHT - 220, 60, 20, 'stone'),
        new Platform(850, CANVAS_HEIGHT - 300, 50, 20, 'wood'),
        new Platform(1000, CANVAS_HEIGHT - 250, 60, 20, 'stone'),
        new Platform(1150, CANVAS_HEIGHT - 200, 50, 20, 'wood'),
        new Platform(1300, CANVAS_HEIGHT - 280, 60, 20, 'stone'),
        new Platform(1500, CANVAS_HEIGHT - 250, 50, 20, 'wood'),
        new Platform(1650, CANVAS_HEIGHT - 200, 60, 20, 'stone'),
        new Platform(1800, CANVAS_HEIGHT - 300, 50, 20, 'wood'),
        new Platform(2000, CANVAS_HEIGHT - 250, 80, 20, 'stone'),
        new Platform(2150, CANVAS_HEIGHT - 200, 60, 20, 'wood'),
        new Platform(2350, CANVAS_HEIGHT - 150, 80, 20, 'stone'),
    ];

    // Moving platforms
    const movingPlats = [
        new Platform(350, CANVAS_HEIGHT - 350, 50, 20, 'wood'),
        new Platform(900, CANVAS_HEIGHT - 350, 50, 20, 'wood'),
        new Platform(1600, CANVAS_HEIGHT - 350, 50, 20, 'wood'),
    ];
    movingPlats[0].setMoving(1, 80, 3);
    movingPlats[1].setMoving(1, 100, 3);
    movingPlats[2].setMoving(-1, 80, 2);

    const collectibles = [
        new Collectible(60, CANVAS_HEIGHT - 100, 'fish'),
        new Collectible(180, CANVAS_HEIGHT - 250, 'yarn'),
        new Collectible(310, CANVAS_HEIGHT - 300, 'fish'),
        new Collectible(480, CANVAS_HEIGHT - 100, 'fish'),
        new Collectible(580, CANVAS_HEIGHT - 330, 'goldfish'),
        new Collectible(720, CANVAS_HEIGHT - 270, 'fish'),
        new Collectible(880, CANVAS_HEIGHT - 350, 'fish'),
        new Collectible(1030, CANVAS_HEIGHT - 300, 'yarn'),
        new Collectible(1170, CANVAS_HEIGHT - 250, 'fish'),
        new Collectible(1330, CANVAS_HEIGHT - 330, 'fish'),
        new Collectible(1530, CANVAS_HEIGHT - 300, 'goldfish'),
        new Collectible(1690, CANVAS_HEIGHT - 250, 'fish'),
        new Collectible(1830, CANVAS_HEIGHT - 350, 'fish'),
        new Collectible(2040, CANVAS_HEIGHT - 300, 'yarn'),
        new Collectible(2200, CANVAS_HEIGHT - 250, 'fish'),
        new Collectible(2390, CANVAS_HEIGHT - 200, 'milk'),
        new Collectible(2410, CANVAS_HEIGHT - 100, 'catnip'),
    ];

    const enemies = [
        new Enemy(280, CANVAS_HEIGHT - 85, 'dog', 40),
        new Enemy(500, CANVAS_HEIGHT - 85, 'vacuum', 30),
        new Enemy(750, CANVAS_HEIGHT - 85, 'dog', 50),
        new Enemy(1000, CANVAS_HEIGHT - 85, 'vacuum', 30),
        new Enemy(1250, CANVAS_HEIGHT - 85, 'dog', 40),
        new Enemy(1500, CANVAS_HEIGHT - 85, 'vacuum', 40),
        new Enemy(1750, CANVAS_HEIGHT - 85, 'dog', 30),
        // Flying enemies
        new Enemy(200, CANVAS_HEIGHT - 350, 'bird', 120),
        new Enemy(600, CANVAS_HEIGHT - 380, 'bird', 150),
        new Enemy(1100, CANVAS_HEIGHT - 350, 'bird', 100),
        new Enemy(1700, CANVAS_HEIGHT - 380, 'bird', 120),
        new Enemy(2100, CANVAS_HEIGHT - 350, 'bird', 100),
    ];

    const hazards = [
        new Hazard(200, CANVAS_HEIGHT - 50, 50, 20, 'spikes'),
        new Hazard(350, CANVAS_HEIGHT - 50, 50, 20, 'spikes'),
        new Hazard(550, CANVAS_HEIGHT - 50, 50, 20, 'water'),
        new Hazard(800, CANVAS_HEIGHT - 50, 50, 20, 'spikes'),
        new Hazard(1050, CANVAS_HEIGHT - 50, 50, 20, 'water'),
        new Hazard(1300, CANVAS_HEIGHT - 50, 50, 20, 'spikes'),
        new Hazard(1550, CANVAS_HEIGHT - 50, 50, 20, 'water'),
        new Hazard(1800, CANVAS_HEIGHT - 50, 50, 20, 'spikes'),
        new Hazard(2100, CANVAS_HEIGHT - 50, 50, 20, 'spikes'),
    ];

    const background = {
        skyTop: '#2F4F4F',
        skyBottom: '#4A4A4A',
        type: 'city'
    };

    return new Level(3, '城市 City Streets', 2400, [...platforms, ...movingPlats], collectibles, enemies, hazards, 50, background);
}

// ==================== GAME CLASS ====================
class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.state = GameState.MENU;
        this.levels = [createLevel1(), createLevel2(), createLevel3()];
        this.currentLevelIndex = 0;
        this.currentLevel = null;
        this.player = null;
        this.cameraX = 0;
        this.keys = { left: false, right: false, jump: false };
        this.lastTime = 0;

        this.setupInput();
        this.updateUI();
        this.showScreen('menu-screen');
    }

    setupInput() {
        document.addEventListener('keydown', (e) => {
            if (this.state === GameState.MENU) {
                if (e.code === 'Space') {
                    this.startGame();
                }
                return;
            }

            if (this.state === GameState.PLAYING) {
                if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
                    this.keys.left = true;
                }
                if (e.code === 'ArrowRight' || e.code === 'KeyD') {
                    this.keys.right = true;
                }
                if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
                    this.keys.jump = true;
                }
                if (e.code === 'Escape') {
                    this.pauseGame();
                }
                return;
            }

            if (this.state === GameState.PAUSED) {
                if (e.code === 'Escape') {
                    this.resumeGame();
                }
                if (e.code === 'KeyR') {
                    this.restartGame();
                }
                return;
            }

            if (this.state === GameState.GAME_OVER || this.state === GameState.VICTORY) {
                if (e.code === 'Space') {
                    this.restartGame();
                }
                return;
            }

            if (this.state === GameState.LEVEL_COMPLETE) {
                if (e.code === 'Space') {
                    this.nextLevel();
                }
                return;
            }
        });

        document.addEventListener('keyup', (e) => {
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
                this.keys.left = false;
            }
            if (e.code === 'ArrowRight' || e.code === 'KeyD') {
                this.keys.right = false;
            }
            if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
                this.keys.jump = false;
            }
        });
    }

    startGame() {
        this.state = GameState.PLAYING;
        this.currentLevelIndex = 0;
        this.currentLevel = this.levels[this.currentLevelIndex];
        this.player = new Player(this.currentLevel.startX, this.currentLevel.startY);
        this.cameraX = 0;
        this.hideAllScreens();
        this.gameLoop();
    }

    restartGame() {
        this.state = GameState.PLAYING;
        this.currentLevelIndex = 0;
        this.currentLevel = this.levels[this.currentLevelIndex];
        this.player = new Player(this.currentLevel.startX, this.currentLevel.startY);
        this.player.score = 0;
        this.cameraX = 0;
        this.hideAllScreens();

        // Reset levels
        this.levels = [createLevel1(), createLevel2(), createLevel3()];
        this.currentLevel = this.levels[this.currentLevelIndex];
    }

    pauseGame() {
        this.state = GameState.PAUSED;
        this.showScreen('pause-screen');
    }

    resumeGame() {
        this.state = GameState.PLAYING;
        this.hideAllScreens();
        this.gameLoop();
    }

    nextLevel() {
        this.currentLevelIndex++;
        if (this.currentLevelIndex >= this.levels.length) {
            this.victory();
            return;
        }

        this.state = GameState.PLAYING;
        this.currentLevel = this.levels[this.currentLevelIndex];
        this.player.x = this.currentLevel.startX;
        this.player.y = this.currentLevel.startY;
        this.player.vx = 0;
        this.player.vy = 0;
        this.cameraX = 0;
        this.hideAllScreens();
    }

    victory() {
        this.state = GameState.VICTORY;
        document.getElementById('total-score').textContent = this.player.score;
        this.showScreen('victory-screen');
    }

    gameOver() {
        this.state = GameState.GAME_OVER;
        document.getElementById('final-score').textContent = this.player.score;
        this.showScreen('gameover-screen');
    }

    showScreen(screenId) {
        document.getElementById(screenId).classList.remove('hidden');
    }

    hideAllScreens() {
        document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
    }

    gameLoop() {
        if (this.state !== GameState.PLAYING) return;

        // Update
        this.player.update(this.keys, this.currentLevel.platforms, this.currentLevel.width);
        const result = this.currentLevel.update(this.player);

        // Camera follow player
        this.updateCamera();

        // Update UI
        this.updateUI();

        // Check game state
        if (result === 'game_over') {
            this.gameOver();
            return;
        }
        if (result === 'level_complete') {
            this.state = GameState.LEVEL_COMPLETE;
            document.getElementById('level-score').textContent = this.player.score;
            this.showScreen('levelcomplete-screen');
            return;
        }

        // Draw
        this.draw();

        // Continue loop
        requestAnimationFrame(() => this.gameLoop());
    }

    updateCamera() {
        const targetX = this.player.x - CANVAS_WIDTH / 2;
        this.cameraX = Math.max(0, Math.min(targetX, this.currentLevel.width - CANVAS_WIDTH));
    }

    updateUI() {
        if (this.player) {
            document.getElementById('score').textContent = this.player.score;
            document.getElementById('level').textContent = this.currentLevelIndex + 1;

            // Lives display
            const livesEl = document.getElementById('lives');
            livesEl.innerHTML = '';
            for (let i = 0; i < this.player.lives; i++) {
                livesEl.innerHTML += '<span class="heart">❤️</span>';
            }
        }
    }

    draw() {
        // Clear canvas
        this.ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // Draw level
        this.currentLevel.draw(this.ctx, this.cameraX);

        // Draw player
        this.player.draw(this.ctx, this.cameraX);
    }
}

// ==================== INITIALIZATION ====================
window.onload = function() {
    new Game();
};