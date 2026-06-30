// ============================================================
//  FLAPPY BIRD CLONE — HTML5 Canvas + Vanilla JS
// ============================================================

(function () {
    "use strict";

    // ── Canvas Setup ──────────────────────────────────────────
    const canvas = document.getElementById("gameCanvas");
    const ctx = canvas.getContext("2d");

    const GAME_WIDTH = 400;
    const GAME_HEIGHT = 600;
    canvas.width = GAME_WIDTH;
    canvas.height = GAME_HEIGHT;

    // ── Constants ─────────────────────────────────────────────
    const GRAVITY = 0.45;
    const JUMP_FORCE = -7.5;
    const PIPE_WIDTH = 60;
    const PIPE_GAP = 150;
    const PIPE_SPEED = 2.5;
    const PIPE_SPAWN_INTERVAL = 100; // frames
    const GROUND_HEIGHT = 60;
    const BIRD_X = 80;

    // ── Game State ────────────────────────────────────────────
    const STATE = { START: 0, PLAYING: 1, GAME_OVER: 2 };
    let gameState = STATE.START;
    let score = 0;
    let highScore = parseInt(localStorage.getItem("flappyHighScore")) || 0;
    let frameCount = 0;
    let pipeTimer = 0;

    // ── Bird ──────────────────────────────────────────────────
    const bird = {
        x: BIRD_X,
        y: GAME_HEIGHT / 2 - 20,
        width: 34,
        height: 26,
        velocity: 0,
        rotation: 0,
        wingFrame: 0,     // 0, 1, 2  (up, mid, down)
        wingTimer: 0,
        flapSpeed: 6,     // frames per wing change

        reset() {
            this.y = GAME_HEIGHT / 2 - 20;
            this.velocity = 0;
            this.rotation = 0;
            this.wingFrame = 0;
            this.wingTimer = 0;
        },

        update() {
            if (gameState === STATE.PLAYING) {
                this.velocity += GRAVITY;
                this.y += this.velocity;

                // Rotation based on velocity
                const targetRot = Math.min(Math.max(this.velocity * 4, -30), 70);
                this.rotation += (targetRot - this.rotation) * 0.15;
            }

            // Wing animation (runs in START and PLAYING)
            if (gameState !== STATE.GAME_OVER) {
                this.wingTimer++;
                if (this.wingTimer >= this.flapSpeed) {
                    this.wingTimer = 0;
                    this.wingFrame = (this.wingFrame + 1) % 3;
                }
            }

            // Idle bob on start screen
            if (gameState === STATE.START) {
                this.y = GAME_HEIGHT / 2 - 20 + Math.sin(frameCount * 0.06) * 10;
            }
        },

        draw() {
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate((this.rotation * Math.PI) / 180);

            const w = this.width;
            const h = this.height;

            // ── Shadow beneath bird ──
            ctx.fillStyle = "rgba(0,0,0,0.08)";
            ctx.beginPath();
            ctx.ellipse(2, h / 2 + 4, w / 2 - 2, h / 4, 0, 0, Math.PI * 2);
            ctx.fill();

            // ── Body (oval) ──
            const bodyGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, w / 2 + 4);
            bodyGrad.addColorStop(0, "#ffe066");
            bodyGrad.addColorStop(0.7, "#f5c842");
            bodyGrad.addColorStop(1, "#d4a017");
            ctx.fillStyle = bodyGrad;
            ctx.beginPath();
            ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
            ctx.fill();

            // Body outline
            ctx.strokeStyle = "#b8860b";
            ctx.lineWidth = 1.5;
            ctx.stroke();

            // ── Belly ──
            ctx.fillStyle = "#fff8dc";
            ctx.beginPath();
            ctx.ellipse(-1, 4, w / 3, h / 3, 0, 0, Math.PI * 2);
            ctx.fill();

            // ── Wing ──
            const wingOffsets = [-4, -1, 3]; // up, mid, down
            const wingY = wingOffsets[this.wingFrame];
            const wingRotations = [-0.25, 0, 0.2];
            const wingRot = wingRotations[this.wingFrame];

            ctx.save();
            ctx.translate(-4, wingY);
            ctx.rotate(wingRot);

            const wingGrad = ctx.createLinearGradient(-8, -6, -8, 6);
            wingGrad.addColorStop(0, "#f0d060");
            wingGrad.addColorStop(1, "#c89e20");
            ctx.fillStyle = wingGrad;

            ctx.beginPath();
            ctx.ellipse(-6, 0, 10, 6, -0.15, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#b8860b";
            ctx.lineWidth = 1;
            ctx.stroke();

            // Wing feather lines
            ctx.strokeStyle = "rgba(184,134,11,0.3)";
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.moveTo(-10, -1);
            ctx.lineTo(-2, -1);
            ctx.moveTo(-11, 1.5);
            ctx.lineTo(-3, 1.5);
            ctx.stroke();

            ctx.restore();

            // ── Tail feathers ──
            ctx.fillStyle = "#e6b800";
            ctx.beginPath();
            ctx.moveTo(-w / 2 + 2, -3);
            ctx.lineTo(-w / 2 - 8, -7);
            ctx.lineTo(-w / 2 - 6, -1);
            ctx.lineTo(-w / 2 - 9, 3);
            ctx.lineTo(-w / 2 + 2, 2);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#b8860b";
            ctx.lineWidth = 0.8;
            ctx.stroke();

            // ── Eye (white + pupil) ──
            // Eye white
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.ellipse(8, -5, 6, 6.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#444";
            ctx.lineWidth = 1;
            ctx.stroke();

            // Pupil
            ctx.fillStyle = "#1a1a1a";
            ctx.beginPath();
            ctx.ellipse(10, -5, 3, 3.5, 0, 0, Math.PI * 2);
            ctx.fill();

            // Eye highlight
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.ellipse(11, -7, 1.3, 1.3, 0, 0, Math.PI * 2);
            ctx.fill();

            // ── Beak ──
            // Upper beak
            ctx.fillStyle = "#e85d3a";
            ctx.beginPath();
            ctx.moveTo(12, -2);
            ctx.lineTo(22, 1);
            ctx.lineTo(12, 3);
            ctx.closePath();
            ctx.fill();

            // Lower beak
            ctx.fillStyle = "#c44525";
            ctx.beginPath();
            ctx.moveTo(12, 3);
            ctx.lineTo(20, 3);
            ctx.lineTo(12, 6);
            ctx.closePath();
            ctx.fill();

            // Beak outline
            ctx.strokeStyle = "#993322";
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(12, -2);
            ctx.lineTo(22, 1);
            ctx.lineTo(12, 3);
            ctx.lineTo(20, 3);
            ctx.lineTo(12, 6);
            ctx.stroke();

            ctx.restore();
        },

        getBounds() {
            // Tighter hitbox for fairer gameplay
            return {
                x: this.x - this.width / 2 + 4,
                y: this.y - this.height / 2 + 3,
                w: this.width - 10,
                h: this.height - 6,
            };
        },
    };

    // ── Pipes ─────────────────────────────────────────────────
    let pipes = [];

    function spawnPipe() {
        const minY = 80;
        const maxY = GAME_HEIGHT - GROUND_HEIGHT - PIPE_GAP - 80;
        const topH = Math.random() * (maxY - minY) + minY;
        pipes.push({
            x: GAME_WIDTH + 10,
            topHeight: topH,
            bottomY: topH + PIPE_GAP,
            scored: false,
        });
    }

    function drawPipe(p) {
        const capH = 24;
        const capExtra = 6;

        // ── Top pipe ──
        const topGrad = ctx.createLinearGradient(p.x, 0, p.x + PIPE_WIDTH, 0);
        topGrad.addColorStop(0, "#4caf50");
        topGrad.addColorStop(0.2, "#66cc6a");
        topGrad.addColorStop(0.5, "#7ad97e");
        topGrad.addColorStop(0.8, "#55b859");
        topGrad.addColorStop(1, "#3a8f3e");
        ctx.fillStyle = topGrad;
        ctx.fillRect(p.x, 0, PIPE_WIDTH, p.topHeight - capH);

        // Top pipe cap
        const capGrad = ctx.createLinearGradient(p.x - capExtra, 0, p.x + PIPE_WIDTH + capExtra, 0);
        capGrad.addColorStop(0, "#3d9e41");
        capGrad.addColorStop(0.2, "#5bc35f");
        capGrad.addColorStop(0.5, "#6fd873");
        capGrad.addColorStop(0.8, "#4fb353");
        capGrad.addColorStop(1, "#2f852f");
        ctx.fillStyle = capGrad;
        roundRect(p.x - capExtra, p.topHeight - capH, PIPE_WIDTH + capExtra * 2, capH, 4);

        // Top pipe dark edge line
        ctx.strokeStyle = "#2a6e2e";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(p.x + 1, 0, PIPE_WIDTH - 2, p.topHeight - capH);

        // ── Bottom pipe ──
        ctx.fillStyle = topGrad;
        ctx.fillRect(p.x, p.bottomY + capH, PIPE_WIDTH, GAME_HEIGHT - p.bottomY - capH - GROUND_HEIGHT);

        // Bottom pipe cap
        ctx.fillStyle = capGrad;
        roundRect(p.x - capExtra, p.bottomY, PIPE_WIDTH + capExtra * 2, capH, 4);

        // Bottom pipe dark edge
        ctx.strokeStyle = "#2a6e2e";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(p.x + 1, p.bottomY + capH, PIPE_WIDTH - 2, GAME_HEIGHT - p.bottomY - capH - GROUND_HEIGHT);

        // Highlights on pipes (left edge shine)
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.fillRect(p.x + 4, 0, 5, p.topHeight - capH);
        ctx.fillRect(p.x + 4, p.bottomY + capH, 5, GAME_HEIGHT - p.bottomY - capH - GROUND_HEIGHT);
    }

    function roundRect(x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
        ctx.fill();
    }

    // ── Parallax Background ──────────────────────────────────
    const bg = {
        // Far layer: clouds / sky gradient
        farOffset: 0,
        farSpeed: 0.3,
        // Near layer: hills
        nearOffset: 0,
        nearSpeed: 1.0,
        // Ground
        groundOffset: 0,
        groundSpeed: PIPE_SPEED,

        // Cloud data (generated once)
        clouds: [],

        init() {
            this.clouds = [];
            for (let i = 0; i < 6; i++) {
                this.clouds.push({
                    x: Math.random() * GAME_WIDTH * 1.5,
                    y: 30 + Math.random() * 120,
                    w: 50 + Math.random() * 60,
                    h: 20 + Math.random() * 15,
                    opacity: 0.4 + Math.random() * 0.4,
                });
            }
        },

        update() {
            if (gameState === STATE.PLAYING) {
                this.farOffset = (this.farOffset + this.farSpeed) % GAME_WIDTH;
                this.nearOffset = (this.nearOffset + this.nearSpeed) % GAME_WIDTH;
                this.groundOffset = (this.groundOffset + this.groundSpeed) % 24;
            }
        },

        drawSky() {
            const skyGrad = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT - GROUND_HEIGHT);
            skyGrad.addColorStop(0, "#4dc9f6");
            skyGrad.addColorStop(0.4, "#87ddf5");
            skyGrad.addColorStop(0.75, "#c6eefb");
            skyGrad.addColorStop(1, "#e8f8e8");
            ctx.fillStyle = skyGrad;
            ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT - GROUND_HEIGHT);
        },

        drawClouds() {
            for (const c of this.clouds) {
                const cx = ((c.x - this.farOffset) % (GAME_WIDTH + c.w * 2)) - c.w;
                ctx.fillStyle = `rgba(255,255,255,${c.opacity})`;
                ctx.beginPath();
                ctx.ellipse(cx, c.y, c.w / 2, c.h / 2, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.beginPath();
                ctx.ellipse(cx - c.w * 0.25, c.y + 4, c.w * 0.3, c.h * 0.4, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.beginPath();
                ctx.ellipse(cx + c.w * 0.3, c.y + 3, c.w * 0.25, c.h * 0.35, 0, 0, Math.PI * 2);
                ctx.fill();
            }
        },

        drawHills() {
            // Near hills (darker green)
            ctx.fillStyle = "#8bc34a";
            ctx.beginPath();
            ctx.moveTo(0, GAME_HEIGHT - GROUND_HEIGHT);
            for (let x = 0; x <= GAME_WIDTH; x += 2) {
                const h = Math.sin((x + this.nearOffset) * 0.012) * 25
                    + Math.sin((x + this.nearOffset) * 0.025) * 15 + 45;
                ctx.lineTo(x, GAME_HEIGHT - GROUND_HEIGHT - h);
            }
            ctx.lineTo(GAME_WIDTH, GAME_HEIGHT - GROUND_HEIGHT);
            ctx.closePath();
            ctx.fill();

            // Far hills (lighter green)
            ctx.fillStyle = "#a5d66a";
            ctx.beginPath();
            ctx.moveTo(0, GAME_HEIGHT - GROUND_HEIGHT);
            for (let x = 0; x <= GAME_WIDTH; x += 2) {
                const h = Math.sin((x + this.farOffset * 0.6) * 0.008) * 30
                    + Math.sin((x + this.farOffset * 0.6) * 0.02) * 10 + 30;
                ctx.lineTo(x, GAME_HEIGHT - GROUND_HEIGHT - h);
            }
            ctx.lineTo(GAME_WIDTH, GAME_HEIGHT - GROUND_HEIGHT);
            ctx.closePath();
            ctx.fill();
        },

        drawGround() {
            // Ground body
            const groundY = GAME_HEIGHT - GROUND_HEIGHT;
            const grdGrad = ctx.createLinearGradient(0, groundY, 0, GAME_HEIGHT);
            grdGrad.addColorStop(0, "#d2a855");
            grdGrad.addColorStop(0.15, "#c69845");
            grdGrad.addColorStop(0.5, "#b08535");
            grdGrad.addColorStop(1, "#8a6a2a");
            ctx.fillStyle = grdGrad;
            ctx.fillRect(0, groundY, GAME_WIDTH, GROUND_HEIGHT);

            // Ground top edge (grass)
            const grassGrad = ctx.createLinearGradient(0, groundY, 0, groundY + 14);
            grassGrad.addColorStop(0, "#5fa332");
            grassGrad.addColorStop(1, "#4a8528");
            ctx.fillStyle = grassGrad;
            ctx.fillRect(0, groundY, GAME_WIDTH, 14);

            // Ground striped pattern
            ctx.strokeStyle = "rgba(0,0,0,0.08)";
            ctx.lineWidth = 2;
            for (let x = -24; x < GAME_WIDTH + 24; x += 24) {
                const gx = x - this.groundOffset;
                ctx.beginPath();
                ctx.moveTo(gx, groundY + 14);
                ctx.lineTo(gx + 12, GAME_HEIGHT);
                ctx.stroke();
            }

            // Grass detail line
            ctx.strokeStyle = "#6db83d";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(0, groundY + 2);
            ctx.lineTo(GAME_WIDTH, groundY + 2);
            ctx.stroke();
        },
    };

    bg.init();

    // ── Sound Effects (Web Audio API) ────────────────────────
    let audioCtx = null;

    function getAudioCtx() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        return audioCtx;
    }

    function playTone(freq, duration, type, volume) {
        try {
            const ac = getAudioCtx();
            const osc = ac.createOscillator();
            const gain = ac.createGain();
            osc.type = type || "square";
            osc.frequency.setValueAtTime(freq, ac.currentTime);
            gain.gain.setValueAtTime(volume || 0.12, ac.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
            osc.connect(gain);
            gain.connect(ac.destination);
            osc.start();
            osc.stop(ac.currentTime + duration);
        } catch (e) {
            // Silently ignore audio errors
        }
    }

    function sfxJump() {
        playTone(580, 0.12, "square", 0.10);
        setTimeout(() => playTone(720, 0.08, "square", 0.08), 40);
    }

    function sfxScore() {
        playTone(880, 0.08, "square", 0.10);
        setTimeout(() => playTone(1100, 0.1, "square", 0.08), 60);
        setTimeout(() => playTone(1320, 0.14, "sine", 0.07), 120);
    }

    function sfxHit() {
        playTone(220, 0.2, "sawtooth", 0.12);
        playTone(140, 0.3, "square", 0.08);
    }

    // ── Particles ─────────────────────────────────────────────
    let particles = [];

    function emitScoreParticles(x, y) {
        for (let i = 0; i < 8; i++) {
            particles.push({
                x: x,
                y: y,
                vx: (Math.random() - 0.5) * 4,
                vy: (Math.random() - 0.5) * 4 - 2,
                life: 30 + Math.random() * 20,
                maxLife: 50,
                size: 2 + Math.random() * 3,
                color: `hsl(${45 + Math.random() * 20}, 100%, ${60 + Math.random() * 20}%)`,
            });
        }
    }

    function updateParticles() {
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.08;
            p.life--;
            if (p.life <= 0) particles.splice(i, 1);
        }
    }

    function drawParticles() {
        for (const p of particles) {
            const alpha = p.life / p.maxLife;
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }

    // ── Collision Detection ──────────────────────────────────
    function checkCollision() {
        const b = bird.getBounds();
        const groundY = GAME_HEIGHT - GROUND_HEIGHT;

        // Ground
        if (b.y + b.h >= groundY) {
            bird.y = groundY - bird.height / 2 + 3;
            return true;
        }

        // Ceiling
        if (b.y < 0) {
            bird.y = bird.height / 2;
            bird.velocity = 0;
        }

        // Pipes
        for (const p of pipes) {
            // Top pipe
            if (
                b.x + b.w > p.x &&
                b.x < p.x + PIPE_WIDTH &&
                b.y < p.topHeight
            ) {
                return true;
            }
            // Bottom pipe
            if (
                b.x + b.w > p.x &&
                b.x < p.x + PIPE_WIDTH &&
                b.y + b.h > p.bottomY
            ) {
                return true;
            }
        }
        return false;
    }

    // ── Input Handling ───────────────────────────────────────
    function handleInput() {
        if (gameState === STATE.START) {
            gameState = STATE.PLAYING;
            bird.velocity = JUMP_FORCE;
            sfxJump();
            return;
        }
        if (gameState === STATE.PLAYING) {
            bird.velocity = JUMP_FORCE;
            sfxJump();
            return;
        }
        if (gameState === STATE.GAME_OVER) {
            // Small delay so player doesn't accidentally restart
            if (frameCount - gameOverFrame > 30) {
                resetGame();
            }
        }
    }

    let gameOverFrame = 0;

    // Keyboard
    document.addEventListener("keydown", (e) => {
        if (e.code === "Space" || e.key === " ") {
            e.preventDefault();
            handleInput();
        }
    });

    // Mouse
    canvas.addEventListener("mousedown", (e) => {
        e.preventDefault();
        handleInput();
    });

    // Touch
    canvas.addEventListener("touchstart", (e) => {
        e.preventDefault();
        handleInput();
    }, { passive: false });

    // ── Reset ─────────────────────────────────────────────────
    function resetGame() {
        bird.reset();
        pipes = [];
        particles = [];
        score = 0;
        frameCount = 0;
        pipeTimer = 0;
        gameState = STATE.START;
    }

    // ── UI Drawing Helpers ───────────────────────────────────
    function drawTextWithShadow(text, x, y, font, fill, stroke, shadowDist) {
        ctx.font = font;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        // Shadow
        if (shadowDist) {
            ctx.fillStyle = "rgba(0,0,0,0.3)";
            ctx.fillText(text, x + shadowDist, y + shadowDist);
        }

        // Stroke
        if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = 5;
            ctx.lineJoin = "round";
            ctx.strokeText(text, x, y);
        }

        // Fill
        ctx.fillStyle = fill;
        ctx.fillText(text, x, y);
    }

    function drawMedal(cx, cy, s) {
        // Medal background circle
        const medalColor = score >= 40 ? "#ffd700" : score >= 20 ? "#c0c0c0" : score >= 10 ? "#cd7f32" : null;
        if (!medalColor) return;

        ctx.save();
        ctx.translate(cx, cy);

        // Ribbon
        ctx.fillStyle = "#e53935";
        ctx.beginPath();
        ctx.moveTo(-6, -s - 2);
        ctx.lineTo(-12, -s - 14);
        ctx.lineTo(-2, -s - 8);
        ctx.lineTo(2, -s - 14);
        ctx.lineTo(6, -s - 2);
        ctx.closePath();
        ctx.fill();

        // Medal circle
        const mGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, s);
        mGrad.addColorStop(0, medalColor);
        mGrad.addColorStop(1, shadeColor(medalColor, -30));
        ctx.fillStyle = mGrad;
        ctx.beginPath();
        ctx.arc(0, 0, s, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = shadeColor(medalColor, -50);
        ctx.lineWidth = 2;
        ctx.stroke();

        // Star in center
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        drawStar(0, 0, 5, s * 0.5, s * 0.25);

        ctx.restore();
    }

    function drawStar(cx, cy, spikes, outerR, innerR) {
        let rot = (Math.PI / 2) * 3;
        const step = Math.PI / spikes;
        ctx.beginPath();
        ctx.moveTo(cx, cy - outerR);
        for (let i = 0; i < spikes; i++) {
            ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
            rot += step;
            ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
            rot += step;
        }
        ctx.lineTo(cx, cy - outerR);
        ctx.closePath();
        ctx.fill();
    }

    function shadeColor(hex, percent) {
        const num = parseInt(hex.replace("#", ""), 16);
        const r = Math.min(255, Math.max(0, (num >> 16) + percent));
        const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + percent));
        const b = Math.min(255, Math.max(0, (num & 0xff) + percent));
        return `rgb(${r},${g},${b})`;
    }

    // ── Draw Score Panel (Game Over) ────────────────────────
    function drawScorePanel() {
        const pw = 220;
        const ph = 120;
        const px = (GAME_WIDTH - pw) / 2;
        const py = GAME_HEIGHT / 2 - 60;

        // Panel background
        ctx.fillStyle = "#deb96a";
        roundRect(px, py, pw, ph, 10);
        ctx.strokeStyle = "#8a6a2a";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(px + 10, py);
        ctx.lineTo(px + pw - 10, py);
        ctx.quadraticCurveTo(px + pw, py, px + pw, py + 10);
        ctx.lineTo(px + pw, py + ph - 10);
        ctx.quadraticCurveTo(px + pw, py + ph, px + pw - 10, py + ph);
        ctx.lineTo(px + 10, py + ph);
        ctx.quadraticCurveTo(px, py + ph, px, py + ph - 10);
        ctx.lineTo(px, py + 10);
        ctx.quadraticCurveTo(px, py, px + 10, py);
        ctx.closePath();
        ctx.stroke();

        // Inner panel
        ctx.fillStyle = "#e8d398";
        roundRect(px + 10, py + 10, pw - 20, ph - 20, 6);

        // Labels
        ctx.font = "bold 14px 'Segoe UI', sans-serif";
        ctx.textAlign = "left";
        ctx.fillStyle = "#8a5a1a";
        ctx.fillText("SCORE", px + 24, py + 38);
        ctx.fillText("BEST", px + 24, py + 78);

        // Values
        ctx.textAlign = "right";
        ctx.font = "bold 22px 'Segoe UI', sans-serif";
        ctx.fillStyle = "#333";
        ctx.fillText(score.toString(), px + pw - 24, py + 40);
        ctx.fillStyle = "#555";
        ctx.fillText(highScore.toString(), px + pw - 24, py + 80);

        // Medal
        drawMedal(px + pw - 48, py + ph / 2, 18);

        // NEW high score indicator
        if (score > 0 && score >= highScore) {
            ctx.font = "bold 10px 'Segoe UI', sans-serif";
            ctx.fillStyle = "#e53935";
            ctx.textAlign = "center";
            ctx.fillText("NEW!", px + pw - 48, py + ph / 2 + 28);
        }
    }

    // ── Draw Restart Button ──────────────────────────────────
    const restartBtn = { x: 0, y: 0, w: 120, h: 40 };

    function drawRestartButton() {
        const bx = (GAME_WIDTH - restartBtn.w) / 2;
        const by = GAME_HEIGHT / 2 + 85;
        restartBtn.x = bx;
        restartBtn.y = by;

        // Button shadow
        ctx.fillStyle = "rgba(0,0,0,0.2)";
        roundRect(bx + 2, by + 3, restartBtn.w, restartBtn.h, 8);

        // Button body
        const btnGrad = ctx.createLinearGradient(bx, by, bx, by + restartBtn.h);
        btnGrad.addColorStop(0, "#6dbe45");
        btnGrad.addColorStop(1, "#4a9e2f");
        ctx.fillStyle = btnGrad;
        roundRect(bx, by, restartBtn.w, restartBtn.h, 8);

        // Button border
        ctx.strokeStyle = "#3a7e22";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx + 8, by);
        ctx.lineTo(bx + restartBtn.w - 8, by);
        ctx.quadraticCurveTo(bx + restartBtn.w, by, bx + restartBtn.w, by + 8);
        ctx.lineTo(bx + restartBtn.w, by + restartBtn.h - 8);
        ctx.quadraticCurveTo(bx + restartBtn.w, by + restartBtn.h, bx + restartBtn.w - 8, by + restartBtn.h);
        ctx.lineTo(bx + 8, by + restartBtn.h);
        ctx.quadraticCurveTo(bx, by + restartBtn.h, bx, by + restartBtn.h - 8);
        ctx.lineTo(bx, by + 8);
        ctx.quadraticCurveTo(bx, by, bx + 8, by);
        ctx.closePath();
        ctx.stroke();

        // Button text
        drawTextWithShadow("RESTART", bx + restartBtn.w / 2, by + restartBtn.h / 2, "bold 16px 'Segoe UI', sans-serif", "#fff", "#2a6e1a", 1);
    }

    // ── Screen Renderers ─────────────────────────────────────
    function drawStartScreen() {
        // Title
        const titleY = 130;
        drawTextWithShadow(
            "Flappy Bird",
            GAME_WIDTH / 2, titleY,
            "bold 42px 'Segoe UI', sans-serif",
            "#fff", "#3a6e20", 3
        );

        // Subtitle
        drawTextWithShadow(
            "Clone",
            GAME_WIDTH / 2, titleY + 38,
            "bold 20px 'Segoe UI', sans-serif",
            "#ffe082", "#8a5a1a", 2
        );

        // Tap instruction (pulsing)
        const pulse = 0.6 + Math.sin(frameCount * 0.08) * 0.4;
        ctx.globalAlpha = pulse;
        drawTextWithShadow(
            "Tap or Press Space",
            GAME_WIDTH / 2, GAME_HEIGHT / 2 + 80,
            "bold 20px 'Segoe UI', sans-serif",
            "#fff", "#444", 2
        );
        ctx.globalAlpha = 1;

        // High score display
        if (highScore > 0) {
            drawTextWithShadow(
                `Best: ${highScore}`,
                GAME_WIDTH / 2, GAME_HEIGHT / 2 + 120,
                "bold 16px 'Segoe UI', sans-serif",
                "#ffe082", "#6a4a10", 1
            );
        }

        // Credits
        ctx.font = "12px 'Segoe UI', sans-serif";
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.textAlign = "center";
        ctx.fillText("HTML5 Canvas + Vanilla JS", GAME_WIDTH / 2, GAME_HEIGHT - GROUND_HEIGHT - 20);
    }

    function drawPlayingUI() {
        // Score
        drawTextWithShadow(
            score.toString(),
            GAME_WIDTH / 2, 50,
            "bold 48px 'Segoe UI', sans-serif",
            "#fff", "#333", 3
        );
    }

    function drawGameOverScreen() {
        // Darken overlay
        ctx.fillStyle = "rgba(0,0,0,0.25)";
        ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

        // "Game Over" title
        drawTextWithShadow(
            "Game Over",
            GAME_WIDTH / 2, GAME_HEIGHT / 2 - 110,
            "bold 38px 'Segoe UI', sans-serif",
            "#fff", "#aa2222", 3
        );

        drawScorePanel();
        drawRestartButton();
    }

    // ── Main Game Loop ───────────────────────────────────────
    function update() {
        frameCount++;

        bg.update();
        bird.update();
        updateParticles();

        if (gameState === STATE.PLAYING) {
            // Spawn pipes
            pipeTimer++;
            if (pipeTimer >= PIPE_SPAWN_INTERVAL) {
                pipeTimer = 0;
                spawnPipe();
            }

            // Move pipes
            for (let i = pipes.length - 1; i >= 0; i--) {
                pipes[i].x -= PIPE_SPEED;

                // Score check
                if (!pipes[i].scored && pipes[i].x + PIPE_WIDTH < bird.x) {
                    pipes[i].scored = true;
                    score++;
                    sfxScore();
                    emitScoreParticles(bird.x, bird.y - 20);
                }

                // Remove off-screen pipes
                if (pipes[i].x + PIPE_WIDTH < -10) {
                    pipes.splice(i, 1);
                }
            }

            // Collision
            if (checkCollision()) {
                gameState = STATE.GAME_OVER;
                gameOverFrame = frameCount;
                sfxHit();

                // High score
                if (score > highScore) {
                    highScore = score;
                    localStorage.setItem("flappyHighScore", highScore.toString());
                }
            }
        }
    }

    function draw() {
        // Background
        bg.drawSky();
        bg.drawClouds();
        bg.drawHills();

        // Pipes
        for (const p of pipes) {
            drawPipe(p);
        }

        // Ground (drawn after pipes so it overlaps)
        bg.drawGround();

        // Bird
        bird.draw();

        // Particles
        drawParticles();

        // UI overlays
        if (gameState === STATE.START) {
            drawStartScreen();
        } else if (gameState === STATE.PLAYING) {
            drawPlayingUI();
        } else if (gameState === STATE.GAME_OVER) {
            drawGameOverScreen();
        }
    }

    function gameLoop() {
        update();
        draw();
        requestAnimationFrame(gameLoop);
    }

    // ── Responsive Resize ─────────────────────────────────────
    function resizeCanvas() {
        const container = document.getElementById("game-container");
        const maxW = container.clientWidth;
        const maxH = container.clientHeight;

        const scale = Math.min(maxW / GAME_WIDTH, maxH / GAME_HEIGHT);
        canvas.style.width = GAME_WIDTH * scale + "px";
        canvas.style.height = GAME_HEIGHT * scale + "px";
    }

    window.addEventListener("resize", resizeCanvas);
    resizeCanvas();

    // ── Start ─────────────────────────────────────────────────
    gameLoop();
})();
