const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// === ПЕРСОНАЖИ ===
const characters = {
    tree: { emoji: '🎄', name: 'Ёлка', color: '#4CAF50' },
    sun: { emoji: '☀️', name: 'Солнце', color: '#FFD700' },
    star: { emoji: '⭐', name: 'Звезда', color: '#FFEB3B' },
    moon: { emoji: '🌙', name: 'Луна', color: '#E0E0E0' }
};

// === 3 УРОВНЯ СЛОЖНОСТИ ===
const levels = [
    {
        id: 1,
        name: 'Лёгкий',
        speed: 4,
        distance: 14400,  // ~60 сек
        spawnRate: 90,
        pattern: 'single',
        bgStart: 'winter_village',
        bgEnd: 'winter_forest'
    },
    {
        id: 2,
        name: 'Сложный',
        speed: 7,
        distance: 25200,  // ~60 сек
        spawnRate: 50,
        pattern: 'double',
        bgStart: 'winter_forest',
        bgEnd: 'blizzard'
    },
    {
        id: 3,
        name: 'Супер сложный',
        speed: 10,
        distance: 36000,  // ~60 сек
        spawnRate: 30,
        pattern: 'mixed',
        bgStart: 'blizzard',
        bgEnd: 'polar_night'
    }
];

let selectedCharacter = null;
let currentLevel = null;
let gameState = 'mainMenu';

// === ИГРОК ===
const player = {
    x: 100, y: 300, width: 40, height: 40,
    velocityY: 0, gravity: 0.6, jumpStrength: -12,
    isOnGround: false,
    health: 3, maxHealth: 3,
    invulnerable: false, invulnerableTimer: 0
};

const ground = { y: 350, height: 50 };

// === СОСТОЯНИЕ ИГРЫ ===
let obstacles = [];
let speed = 5;
let frameCount = 0;
let distance = 0;
let targetDistance = 1000;
let spawnRate = 90;
let pattern = 'single';
let currentBg = 'winter_village';

// === ЗИМНИЙ ФОН ===
const snowflakes = [];
for (let i = 0; i < 100; i++) {
    snowflakes.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 3 + 1,
        speed: Math.random() * 2 + 1,
        wind: Math.random() * 0.5 - 0.25
    });
}

const bgTrees = [];
const treeSpacing = 120;
for (let i = 0; i < 10; i++) {
    bgTrees.push({ x: i * treeSpacing, height: 80 + Math.random() * 60 });
}

const snowdrifts = [];
for (let i = 0; i < 8; i++) {
    snowdrifts.push({ x: i * 150, width: 100 + Math.random() * 50, height: 20 + Math.random() * 15 });
}

// === ПРОГРЕСС ===
let unlockedLevels = 1;
try {
    const saved = localStorage.getItem('winterDashProgress');
    if (saved) unlockedLevels = parseInt(saved);
} catch (e) { }

function saveProgress() {
    try { localStorage.setItem('winterDashProgress', unlockedLevels); } catch (e) { }
}

function updateMainMenuInfo() {
    document.getElementById('currentChar').textContent = selectedCharacter ? characters[selectedCharacter].name : 'Не выбран';
    document.getElementById('currentLevel').textContent = unlockedLevels;
}

// === СПАВН ПРЕПЯТСТВИЙ ===
function spawnObstacle() {
    const baseHeight = 30;

    if (pattern === 'single') {
        const height = Math.random() > 0.5 ? baseHeight : baseHeight + 20;
        obstacles.push({ x: canvas.width, y: ground.y - height, width: 30, height });
    }
    else if (pattern === 'double') {
        const h1 = baseHeight;
        const h2 = baseHeight + 20;
        obstacles.push({ x: canvas.width, y: ground.y - h1, width: 30, height: h1 });
        obstacles.push({ x: canvas.width + 35, y: ground.y - h2, width: 30, height: h2 });
    }
    else if (pattern === 'mixed') {
        const rand = Math.random();
        if (rand < 0.4) {
            obstacles.push({ x: canvas.width, y: ground.y - 50, width: 30, height: 50 });
        } else if (rand < 0.7) {
            obstacles.push({ x: canvas.width, y: ground.y - 30, width: 30, height: 30 });
            obstacles.push({ x: canvas.width + 35, y: ground.y - 50, width: 30, height: 50 });
        } else {
            obstacles.push({ x: canvas.width, y: ground.y - 30, width: 30, height: 30 });
            obstacles.push({ x: canvas.width + 35, y: ground.y - 40, width: 30, height: 40 });
            obstacles.push({ x: canvas.width + 70, y: ground.y - 50, width: 30, height: 50 });
        }
    }
}

// === КОЛЛИЗИЯ ===
function checkCollision(obs) {
    const hitbox = {
        x: player.x + 5, y: player.y + 5,
        width: player.width - 10, height: player.height - 10
    };
    return (
        hitbox.x < obs.x + obs.width &&
        hitbox.x + hitbox.width > obs.x &&
        hitbox.y < obs.y + obs.height &&
        hitbox.y + hitbox.height > obs.y
    );
}

// === УПРАВЛЕНИЕ ===
function jump() {
    if (gameState === 'playing' && player.isOnGround) {
        player.velocityY = player.jumpStrength;
        player.isOnGround = false;
    }
}

document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') jump();
});
canvas.addEventListener('click', jump);

// === ГЛАВНОЕ МЕНЮ ===
function showMainMenu() {
    document.getElementById('mainMenu').style.display = 'block';
    document.getElementById('characterMenu').style.display = 'none';
    document.getElementById('levelSelect').style.display = 'none';
    gameState = 'mainMenu';
    updateMainMenuInfo();
}

document.getElementById('playBtn').addEventListener('click', () => {
    if (!selectedCharacter) {
        alert('Сначала выбери персонажа!');
        return;
    }
    startLevel(levels[unlockedLevels - 1]);
});

document.getElementById('levelsBtn').addEventListener('click', () => {
    showLevelSelect();
});

document.getElementById('characterBtn').addEventListener('click', () => {
    document.getElementById('mainMenu').style.display = 'none';
    document.getElementById('characterMenu').style.display = 'block';
});

// === ВЫБОР ПЕРСОНАЖА ===
document.querySelectorAll('.character-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.character-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        selectedCharacter = btn.dataset.char;
    });
});

document.getElementById('backFromChar').addEventListener('click', () => {
    showMainMenu();
});

// === ВЫБОР УРОВНЯ ===
function showLevelSelect() {
    const container = document.getElementById('levelsGrid');
    container.innerHTML = '';

    levels.forEach(level => {
        const btn = document.createElement('div');
        btn.className = 'level-btn';
        const isUnlocked = level.id <= unlockedLevels;
        if (!isUnlocked) btn.classList.add('locked');

        btn.innerHTML = `
            <span class="level-number">${level.id}</span>
            <span class="level-name">${level.name}</span>
            ${!isUnlocked ? '<span class="lock-icon">🔒</span>' : ''}
        `;

        if (isUnlocked) {
            btn.addEventListener('click', () => startLevel(level));
        }

        container.appendChild(btn);
    });

    document.getElementById('mainMenu').style.display = 'none';
    document.getElementById('levelSelect').style.display = 'block';
}

document.getElementById('backFromLevels').addEventListener('click', () => {
    showMainMenu();
});

// === ЗАПУСК УРОВНЯ ===
function startLevel(level) {
    currentLevel = level;
    speed = level.speed;
    targetDistance = level.distance;
    spawnRate = level.spawnRate;
    pattern = level.pattern;
    currentBg = level.bgStart;

    document.getElementById('mainMenu').style.display = 'none';
    document.getElementById('characterMenu').style.display = 'none';
    document.getElementById('levelSelect').style.display = 'none';

    obstacles = [];
    distance = 0;
    frameCount = 0;
    player.y = 300;
    player.velocityY = 0;
    player.health = 3;
    player.invulnerable = false;
    player.invulnerableTimer = 0;

    gameState = 'playing';
}

// === АВТОМАТИЧЕСКИЙ ПЕРЕХОД ===
function nextLevel() {
    if (currentLevel.id < levels.length) {
        const next = levels[currentLevel.id];
        startLevel(next);
    } else {
        showMainMenu();
    }
}

// === ФИЗИКА ===
function update() {
    if (gameState !== 'playing') return;

    player.velocityY += player.gravity;
    player.y += player.velocityY;

    if (player.y + player.height >= ground.y) {
        player.y = ground.y - player.height;
        player.velocityY = 0;
        player.isOnGround = true;
    } else {
        player.isOnGround = false;
    }

    if (player.invulnerable) {
        player.invulnerableTimer--;
        if (player.invulnerableTimer <= 0) player.invulnerable = false;
    }

    obstacles.forEach(obs => obs.x -= speed);
    obstacles = obstacles.filter(obs => obs.x + obs.width > -50);

    snowflakes.forEach(flake => {
        flake.y += flake.speed;
        flake.x += flake.wind + Math.sin(frameCount * 0.02 + flake.x) * 0.3;
        if (flake.y > canvas.height) { flake.y = -10; flake.x = Math.random() * canvas.width; }
        if (flake.x < 0) flake.x = canvas.width;
        if (flake.x > canvas.width) flake.x = 0;
    });

    bgTrees.forEach(tree => {
        tree.x -= speed * 0.3;
        if (tree.x + 60 < 0) {
            const lastTree = bgTrees[bgTrees.length - 1];
            tree.x = lastTree.x + treeSpacing;
            tree.height = 80 + Math.random() * 60;
        }
    });

    snowdrifts.forEach(drift => {
        drift.x -= speed * 0.2;
        if (drift.x + drift.width < 0) {
            const lastDrift = snowdrifts[snowdrifts.length - 1];
            drift.x = lastDrift.x + 150;
            drift.width = 100 + Math.random() * 50;
            drift.height = 20 + Math.random() * 15;
        }
    });

    frameCount++;
    if (frameCount >= spawnRate) {
        spawnObstacle();
        frameCount = 0;
    }

    for (let obs of obstacles) {
        if (checkCollision(obs) && !player.invulnerable) {
            player.health--;
            player.invulnerable = true;
            player.invulnerableTimer = 60;
            obs.x = player.x + 150;
            if (player.health <= 0) {
                showMainMenu();
            }
        }
    }

    distance += speed;

    // Смена фона на 20%
    if (distance >= targetDistance * 0.2 && currentBg === currentLevel.bgStart) {
        currentBg = currentLevel.bgEnd;
    }

    // Победа
    if (distance >= targetDistance) {
        if (currentLevel.id >= unlockedLevels && currentLevel.id < levels.length) {
            unlockedLevels = currentLevel.id + 1;
            saveProgress();
        }
        nextLevel();
    }
}

// === ОТРИСОВКА ФОНОВ ===
function drawWinterVillage() {
    const gradient = ctx.createLinearGradient(0, 0, 0, ground.y);
    gradient.addColorStop(0, '#4A90E2');
    gradient.addColorStop(1, '#87CEEB');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Солнце
    ctx.fillStyle = '#FFD700';
    ctx.shadowBlur = 30;
    ctx.shadowColor = 'rgba(255, 215, 0, 0.6)';
    ctx.beginPath();
    ctx.arc(650, 80, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Дома
    ctx.fillStyle = '#8B4513';
    for (let i = 0; i < 4; i++) {
        const x = (i * 250 + frameCount * 0.2) % (canvas.width + 200) - 100;
        ctx.fillRect(x, ground.y - 80, 80, 80);
        ctx.fillStyle = '#654321';
        ctx.beginPath();
        ctx.moveTo(x - 10, ground.y - 80);
        ctx.lineTo(x + 40, ground.y - 120);
        ctx.lineTo(x + 90, ground.y - 80);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#8B4513';
    }

    // Ёлки
    ctx.fillStyle = '#2E7D32';
    bgTrees.forEach(tree => {
        ctx.fillRect(tree.x + 25, ground.y - tree.height * 0.3, 10, tree.height * 0.3);
        for (let i = 0; i < 3; i++) {
            const y = ground.y - tree.height * 0.3 - i * 25;
            const width = 60 - i * 10;
            ctx.beginPath();
            ctx.moveTo(tree.x + 30 - width / 2, y);
            ctx.lineTo(tree.x + 30, y - 30);
            ctx.lineTo(tree.x + 30 + width / 2, y);
            ctx.closePath();
            ctx.fill();
        }
    });

    // Сугробы
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    snowdrifts.forEach(drift => {
        ctx.beginPath();
        ctx.ellipse(drift.x + drift.width / 2, ground.y, drift.width / 2, drift.height, 0, Math.PI, 0);
        ctx.fill();
    });

    // Снежинки (редкие)
    ctx.fillStyle = '#fff';
    snowflakes.forEach((flake, i) => {
        if (i % 3 === 0) {
            ctx.globalAlpha = 0.6;
            ctx.beginPath();
            ctx.arc(flake.x, flake.y, flake.size, 0, Math.PI * 2);
            ctx.fill();
        }
    });
    ctx.globalAlpha = 1.0;

    // Земля
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(0, ground.y, canvas.width, ground.height);
}

function drawWinterForest() {
    const gradient = ctx.createLinearGradient(0, 0, 0, ground.y);
    gradient.addColorStop(0, '#1a2a4a');
    gradient.addColorStop(1, '#2a3a5a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Луна
    ctx.fillStyle = '#E0E0E0';
    ctx.shadowBlur = 20;
    ctx.shadowColor = 'rgba(224, 224, 224, 0.5)';
    ctx.beginPath();
    ctx.arc(650, 80, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Звёзды
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 20; i++) {
        const x = (i * 97 + frameCount * 0.03) % canvas.width;
        const y = (i * 53) % (ground.y - 100);
        const alpha = 0.3 + Math.sin(frameCount * 0.05 + i) * 0.3;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1.0;

    // Тёмные ёлки
    ctx.fillStyle = '#0d1f0d';
    bgTrees.forEach(tree => {
        ctx.fillRect(tree.x + 25, ground.y - tree.height * 0.3, 10, tree.height * 0.3);
        for (let i = 0; i < 3; i++) {
            const y = ground.y - tree.height * 0.3 - i * 25;
            const width = 60 - i * 10;
            ctx.beginPath();
            ctx.moveTo(tree.x + 30 - width / 2, y);
            ctx.lineTo(tree.x + 30, y - 30);
            ctx.lineTo(tree.x + 30 + width / 2, y);
            ctx.closePath();
            ctx.fill();
        }
    });

    // Сугробы
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    snowdrifts.forEach(drift => {
        ctx.beginPath();
        ctx.ellipse(drift.x + drift.width / 2, ground.y, drift.width / 2, drift.height, 0, Math.PI, 0);
        ctx.fill();
    });

    // Снежинки
    ctx.fillStyle = '#fff';
    snowflakes.forEach(flake => {
        ctx.globalAlpha = 0.6 + Math.random() * 0.4;
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.size, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1.0;

    // Земля
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(0, ground.y, canvas.width, ground.height);
}

function drawBlizzard() {
    const gradient = ctx.createLinearGradient(0, 0, 0, ground.y);
    gradient.addColorStop(0, '#5a6a7a');
    gradient.addColorStop(1, '#7a8a9a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Метель (много снежинок)
    ctx.fillStyle = '#fff';
    snowflakes.forEach(flake => {
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.size * 1.5, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1.0;

    // Размытые деревья
    ctx.fillStyle = 'rgba(13, 31, 13, 0.5)';
    bgTrees.forEach(tree => {
        ctx.fillRect(tree.x + 25, ground.y - tree.height * 0.3, 10, tree.height * 0.3);
        for (let i = 0; i < 3; i++) {
            const y = ground.y - tree.height * 0.3 - i * 25;
            const width = 60 - i * 10;
            ctx.beginPath();
            ctx.moveTo(tree.x + 30 - width / 2, y);
            ctx.lineTo(tree.x + 30, y - 30);
            ctx.lineTo(tree.x + 30 + width / 2, y);
            ctx.closePath();
            ctx.fill();
        }
    });

    // Земля
    ctx.fillStyle = '#d0d0d0';
    ctx.fillRect(0, ground.y, canvas.width, ground.height);
}

function drawPolarNight() {
    const gradient = ctx.createLinearGradient(0, 0, 0, ground.y);
    gradient.addColorStop(0, '#0a0a1a');
    gradient.addColorStop(0.5, '#1a1a3a');
    gradient.addColorStop(1, '#2a2a4a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Северное сияние
    ctx.strokeStyle = 'rgba(100, 255, 150, 0.3)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 100 + i * 30);
        for (let x = 0; x < canvas.width; x += 50) {
            const y = 100 + i * 30 + Math.sin(x * 0.01 + frameCount * 0.02) * 20;
            ctx.lineTo(x, y);
        }
        ctx.stroke();
    }

    // Звёзды
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 40; i++) {
        const x = (i * 97) % canvas.width;
        const y = (i * 53) % (ground.y - 100);
        const alpha = 0.5 + Math.sin(frameCount * 0.05 + i) * 0.5;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1.0;

    // Тёмные силуэты деревьев
    ctx.fillStyle = '#050510';
    bgTrees.forEach(tree => {
        ctx.fillRect(tree.x + 25, ground.y - tree.height * 0.3, 10, tree.height * 0.3);
        for (let i = 0; i < 3; i++) {
            const y = ground.y - tree.height * 0.3 - i * 25;
            const width = 60 - i * 10;
            ctx.beginPath();
            ctx.moveTo(tree.x + 30 - width / 2, y);
            ctx.lineTo(tree.x + 30, y - 30);
            ctx.lineTo(tree.x + 30 + width / 2, y);
            ctx.closePath();
            ctx.fill();
        }
    });

    // Снежинки
    ctx.fillStyle = '#fff';
    snowflakes.forEach(flake => {
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.size, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1.0;

    // Земля
    ctx.fillStyle = '#c0c0c0';
    ctx.fillRect(0, ground.y, canvas.width, ground.height);
}

function drawBackground() {
    switch (currentBg) {
        case 'winter_village':
            drawWinterVillage();
            break;
        case 'winter_forest':
            drawWinterForest();
            break;
        case 'blizzard':
            drawBlizzard();
            break;
        case 'polar_night':
            drawPolarNight();
            break;
    }
}

// === ПРОГРЕСС-БАР ===
function drawProgressBar() {
    const barWidth = canvas.width - 40;
    const barHeight = 12;
    const x = 20;
    const y = 90;
    const progress = Math.min(distance / targetDistance, 1);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.fillRect(x, y, barWidth, barHeight);

    const gradient = ctx.createLinearGradient(x, 0, x + barWidth * progress, 0);
    gradient.addColorStop(0, '#4CAF50');
    gradient.addColorStop(1, '#87CEEB');
    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, barWidth * progress, barHeight);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, barWidth, barHeight);

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.floor(progress * 100)}%`, canvas.width / 2, y + barHeight + 15);
    ctx.textAlign = 'left';
}

// === ГЛАВНАЯ ОТРИСОВКА ===
function draw() {
    drawBackground();

    if (gameState === 'playing') {
        // Препятствия
        ctx.fillStyle = '#87CEEB';
        ctx.shadowBlur = 8;
        ctx.shadowColor = 'rgba(135, 206, 235, 0.6)';
        obstacles.forEach(obs => {
            ctx.beginPath();
            ctx.moveTo(obs.x, obs.y + obs.height);
            ctx.lineTo(obs.x + obs.width / 2, obs.y);
            ctx.lineTo(obs.x + obs.width, obs.y + obs.height);
            ctx.closePath();
            ctx.fill();
        });
        ctx.shadowBlur = 0;

        // Игрок
        if (selectedCharacter && characters[selectedCharacter]) {
            const char = characters[selectedCharacter];
            if (player.invulnerable && Math.floor(player.invulnerableTimer / 5) % 2 === 0) {
                ctx.globalAlpha = 0.3;
            }
            ctx.shadowBlur = 15;
            ctx.shadowColor = char.color;
            ctx.font = '40px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(char.emoji, player.x + player.width / 2, player.y + player.height - 5);
            ctx.textAlign = 'left';
            ctx.shadowBlur = 0;
            ctx.globalAlpha = 1.0;
        }

        // UI: уровень
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 18px Arial';
        ctx.shadowBlur = 5;
        ctx.shadowColor = 'rgba(255, 255, 255, 0.5)';
        ctx.fillText(`Уровень: ${currentLevel.name}`, 20, 30);
        ctx.shadowBlur = 0;

        // UI: здоровье
        ctx.font = '24px Arial';
        ctx.shadowBlur = 8;
        ctx.shadowColor = 'rgba(255, 107, 157, 0.6)';
        let hearts = '';
        for (let i = 0; i < player.maxHealth; i++) {
            hearts += i < player.health ? '❤️' : '🖤';
        }
        ctx.fillText(hearts, 20, 65);
        ctx.shadowBlur = 0;

        drawProgressBar();
    }
}

// === ЦИКЛ ===
function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

showMainMenu();
gameLoop();