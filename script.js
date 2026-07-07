const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreDisplay = document.getElementById('score-display');
const livesDisplay = document.getElementById('lives-display');

// Estado del juego
let score = 0;
let lives = 3;
let gameOver = false;

// Configuración de la Nave
const ship = {
    x: canvas.width / 2,
    y: canvas.height / 2,
    radius: 15,
    angle: 0,
    rotationSpeed: 0.05,
    speed: 0,
    maxSpeed: 5,
    friction: 0.98,
    vx: 0,
    vy: 0,
    thrusting: false
};

// Controles por teclado
const keys = {};
window.addEventListener('keydown', (e) => { keys[e.key] = true; });
window.addEventListener('keyup', (e) => { keys[e.key] = false; });

// Arreglos de entidades
const bullets = [];
const asteroids = [];
const powerUps = [];
const particles = [];

// Función para dibujar una estrella matemática (Power-up)
function drawStar(ctx, cx, cy, spikes, outerRadius, innerRadius, color) {
    let rot = Math.PI / 2 * 3;
    let x = cx;
    let y = cy;
    let step = Math.PI / spikes;

    ctx.beginPath();
    ctx.moveTo(cx, cy - outerRadius);
    for (let i = 0; i < spikes; i++) {
        x = cx + Math.cos(rot) * outerRadius;
        y = cy + Math.sin(rot) * outerRadius;
        ctx.lineTo(x, y);
        rot += step;

        x = cx + Math.cos(rot) * innerRadius;
        y = cy + Math.sin(rot) * innerRadius;
        ctx.lineTo(x, y);
        rot += step;
    }
    ctx.lineTo(cx, cy - outerRadius);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
}

// Función para dibujar una espiral matemática (Efecto de explosión)
function drawSpiral(ctx, cx, cy, maxRadius, angleOffset, color) {
    ctx.beginPath();
    ctx.lineCap = 'round';
    ctx.lineWidth = 2;
    ctx.strokeStyle = color;
    
    for (let i = 0; i < 30; i++) {
        let angle = 0.3 * i + angleOffset;
        let r = (maxRadius / 30) * i;
        let x = cx + r * Math.cos(angle);
        let y = cy + r * Math.sin(angle);
        if (i === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    }
    ctx.stroke();
}

// Generación inicial de Asteroides
function spawnAsteroid() {
    let x, y;
    if (Math.random() < 0.5) {
        x = Math.random() * canvas.width;
        y = Math.random() < 0.5 ? 0 : canvas.height;
    } else {
        x = Math.random() < 0.5 ? 0 : canvas.width;
        y = Math.random() * canvas.height;
    }
    asteroids.push({
        x: x,
        y: y,
        radius: Math.random() * 20 + 20,
        vx: (Math.random() - 0.5) * 3,
        vy: (Math.random() - 0.5) * 3
    });
}

// Generación de Power-ups
function spawnPowerUp(x, y) {
    if (Math.random() < 0.3) {
        powerUps.push({ x: x, y: y, radius: 12 });
    }
}

// Crear partículas de explosión con comportamiento en espiral
function createExplosion(x, y) {
    particles.push({
        x: x,
        y: y,
        maxRadius: 40,
        currentRadius: 5,
        angleOffset: Math.random() * Math.PI,
        life: 1.0,
        decay: 0.04
    });
}

// Inicialización del juego
for (let i = 0; i < 5; i++) {
    spawnAsteroid();
}

// Bucle Principal del Juego (Game Loop)
function gameLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!gameOver) {
        updateShip();
        updateBullets();
        updateAsteroids();
        updatePowerUps();
        updateParticles();
        checkCollisions();
    }

    drawEntities();

    if (gameOver) {
        ctx.fillStyle = '#ff0000';
        ctx.font = '40px Courier New';
        ctx.textAlign = 'center';
        ctx.fillText('FIN DEL JUEGO', canvas.width / 2, canvas.height / 2);
    } else {
        requestAnimationFrame(gameLoop);
    }
}

function updateShip() {
    if (keys['ArrowLeft'] || keys['a']) ship.angle -= ship.rotationSpeed;
    if (keys['ArrowRight'] || keys['d']) ship.angle += ship.rotationSpeed;

    ship.thrusting = keys['ArrowUp'] || keys['w'];
    if (ship.thrusting) {
        ship.vx += Math.cos(ship.angle) * 0.2;
        ship.vy += Math.sin(ship.angle) * 0.2;
    }

    ship.vx *= ship.friction;
    ship.vy *= ship.friction;

    ship.x += ship.vx;
    ship.y += ship.vy;

    // Límites de pantalla (técnica wrapping)
    if (ship.x < 0) ship.x = canvas.width;
    if (ship.x > canvas.width) ship.x = 0;
    if (ship.y < 0) ship.y = canvas.height;
    if (ship.y > canvas.height) ship.y = 0;

    // Disparar
    if (keys[' '] && !ship.lastShot) {
        bullets.push({
            x: ship.x + Math.cos(ship.angle) * ship.radius,
            y: ship.y + Math.sin(ship.angle) * ship.radius,
            vx: Math.cos(ship.angle) * 7,
            vy: Math.sin(ship.angle) * 7,
            life: 60
        });
        ship.lastShot = true;
        setTimeout(() => { ship.lastShot = false; }, 250);
    }
}

function updateBullets() {
    for (let i = bullets.length - 1; i >= 0; i--) {
        let b = bullets[i];
        b.x += b.vx;
        b.y += b.vy;
        b.life--;
        if (b.life <= 0 || b.x < 0 || b.x > canvas.width || b.y < 0 || b.y > canvas.height) {
            bullets.splice(i, 1);
        }
    }
}

function updateAsteroids() {
    asteroids.forEach(ast => {
        ast.x += ast.vx;
        ast.y += ast.vy;

        if (ast.x < -ast.radius) ast.x = canvas.width + ast.radius;
        if (ast.x > canvas.width + ast.radius) ast.x = -ast.radius;
        if (ast.y < -ast.radius) ast.y = canvas.height + ast.radius;
        if (ast.y > canvas.height + ast.radius) ast.y = -ast.radius;
    });
}

function updatePowerUps() {
    // Los powerups permanecen estáticos hasta ser recolectados
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.currentRadius += 1.5;
        p.angleOffset += 0.1;
        p.life -= p.decay;
        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }
}

function checkCollisions() {
    // Balas contra Asteroides
    for (let i = bullets.length - 1; i >= 0; i--) {
        for (let j = asteroids.length - 1; j >= 0; j--) {
            let dist = Math.hypot(bullets[i].x - asteroids[j].x, bullets[i].y - asteroids[j].y);
            if (dist < asteroids[j].radius) {
                createExplosion(asteroids[j].x, asteroids[j].y);
                spawnPowerUp(asteroids[j].x, asteroids[j].y);
                asteroids.splice(j, 1);
                bullets.splice(i, 1);
                score += 100;
                scoreDisplay.textContent = 'Puntuación: ' + score;
                spawnAsteroid();
                break;
            }
        }
    }

    // Nave contra Asteroides
    for (let j = asteroids.length - 1; j >= 0; j--) {
        let dist = Math.hypot(ship.x - asteroids[j].x, ship.y - asteroids[j].y);
        if (dist < ship.radius + asteroids[j].radius) {
            lives--;
            livesDisplay.textContent = 'Vidas: ' + lives;
            createExplosion(ship.x, ship.y);
            asteroids.splice(j, 1);
            spawnAsteroid();
            if (lives <= 0) {
                gameOver = true;
            } else {
                ship.x = canvas.width / 2;
                ship.y = canvas.height / 2;
                ship.vx = 0;
                ship.vy = 0;
            }
            break;
        }
    }

    // Nave contra Power-ups
    for (let i = powerUps.length - 1; i >= 0; i--) {
        let dist = Math.hypot(ship.x - powerUps[i].x, ship.y - powerUps[i].y);
        if (dist < ship.radius + powerUps[i].radius) {
            powerUps.splice(i, 1);
            score += 500;
            scoreDisplay.textContent = 'Puntuación: ' + score;
        }
    }
}

function drawEntities() {
    // Dibujar Nave Espacial (Líneas con lineCap y lineJoin personalizadas)
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    ctx.strokeStyle = '#00ffff';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'miter';
    
    ctx.beginPath();
    ctx.moveTo(ship.radius, 0);
    ctx.lineTo(-ship.radius, -ship.radius);
    ctx.lineTo(-ship.radius / 2, 0);
    ctx.lineTo(-ship.radius, ship.radius);
    ctx.closePath();
    ctx.stroke();

    // Fuego del motor (Arcos si está acelerando)
    if (ship.thrusting) {
        ctx.beginPath();
        ctx.strokeStyle = '#ff3300';
        ctx.arc(-ship.radius, 0, 6, 0, Math.PI * 2);
        ctx.stroke();
    }
    ctx.restore();

    // Dibujar Balas
    bullets.forEach(b => {
        ctx.fillStyle = '#ffff00';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 3, 0, Math.PI * 2);
        ctx.fill();
    });

    // Dibujar Asteroides (Arcos complejos no circulares perfectos)
    asteroids.forEach(ast => {
        ctx.strokeStyle = '#ff00ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ast.x, ast.y, ast.radius, 0, Math.PI * 2);
        ctx.stroke();
    });

    // Dibujar Power-ups (Estructuras de estrellas)
    powerUps.forEach(p => {
        drawStar(ctx, p.x, p.y, 5, p.radius, p.radius / 2, '#00ff00');
    });

    // Dibujar Partículas (Espiral dinámico decreciente)
    particles.forEach(p => {
        ctx.globalAlpha = p.life;
        drawSpiral(ctx, p.x, p.y, p.currentRadius, p.angleOffset, '#ff5500');
        ctx.globalAlpha = 1.0;
    });
}

// Iniciar ejecición
gameLoop();