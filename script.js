// --- SAFE LIBRARY WRAPPERS (Prevents crashes if CDNs/Libraries fail to load) ---
const safeGsap = window.gsap || {
    to(target, vars) {
        setTimeout(() => {
            for (let prop in vars) {
                if (prop !== 'duration' && prop !== 'ease' && prop !== 'onComplete') {
                    target[prop] = vars[prop];
                }
            }
            if (vars.onComplete) vars.onComplete();
        }, (vars.duration || 0) * 1000);
    },
    fromTo(target, fromVars, toVars) {
        for (let prop in fromVars) {
            target[prop] = fromVars[prop];
        }
        this.to(target, toVars);
    },
    timeline() {
        return {
            to: (target, vars) => {
                this.to(target, vars);
                return this;
            },
            call: (fn) => {
                fn();
                return this;
            }
        };
    },
    isAnimating() { return false; }
};

const runConfetti = (...args) => {
    if (typeof confetti === 'function') {
        confetti(...args);
    } else if (typeof window.confetti === 'function') {
        window.confetti(...args);
    } else {
        console.warn("Confetti library not loaded.");
    }
};

// --- CUTE AUDIO MANAGER (Web Audio API Synthesizer) ---
class CuteSoundManager {
    constructor() {
        this.ctx = null;
        this.isPlaying = false;
        this.melodyTimeout = null;
        this.chordIndex = 0;
    }

    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    playTone(freq, type, duration, delay = 0, volume = 0.1) {
        this.init();
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
        
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime + delay);
        
        gainNode.gain.setValueAtTime(volume, this.ctx.currentTime + delay);
        gainNode.gain.exponentialRampToValueAtTime(0.00001, this.ctx.currentTime + delay + duration);
        
        osc.connect(gainNode);
        gainNode.connect(this.ctx.destination);
        
        osc.start(this.ctx.currentTime + delay);
        osc.stop(this.ctx.currentTime + delay + duration);
    }

    playPop() {
        this.init();
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
        
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(250, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.12);
        
        gainNode.gain.setValueAtTime(0.15, this.ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.12);
        
        osc.connect(gainNode);
        gainNode.connect(this.ctx.destination);
        
        osc.start();
        osc.stop(this.ctx.currentTime + 0.12);
    }

    playSuccess() {
        // Happy sparkly arpeggio: C4, E4, G4, C5, E5
        const notes = [261.63, 329.63, 392.00, 523.25, 659.25];
        notes.forEach((freq, idx) => {
            this.playTone(freq, 'sine', 0.6, idx * 0.08, 0.12);
        });
    }

    playCouponRedeem() {
        // High sparkling bell chime: G5, C6, E6
        const notes = [783.99, 1046.50, 1318.51];
        notes.forEach((freq, idx) => {
            this.playTone(freq, 'sine', 0.8, idx * 0.06, 0.08);
        });
    }

    playMelodyLoop() {
        if (!this.isPlaying) return;

        // Sweet romantic, soft arpeggio chords (C -> Am -> F -> G progression)
        const chords = [
            [261.63, 329.63, 392.00, 523.25], // C Major
            [220.00, 329.63, 440.00, 523.25], // A Minor
            [349.23, 440.00, 523.25, 698.46], // F Major
            [392.00, 493.88, 587.33, 783.99]  // G Major
        ];

        const chord = chords[this.chordIndex];
        chord.forEach((freq, idx) => {
            this.playTone(freq, 'triangle', 2.0, idx * 0.35, 0.04);
        });

        this.chordIndex = (this.chordIndex + 1) % chords.length;
        this.melodyTimeout = setTimeout(() => this.playMelodyLoop(), 3200);
    }

    toggleMusic() {
        if (this.isPlaying) {
            this.isPlaying = false;
            if (this.melodyTimeout) clearTimeout(this.melodyTimeout);
            return false;
        } else {
            this.isPlaying = true;
            this.chordIndex = 0;
            this.playMelodyLoop();
            return true;
        }
    }
}

const audioManager = new CuteSoundManager();

// --- 3D THREE.JS SCENE SETUP ---
let scene, camera, renderer;
let mainHeart;
const floatingHearts = [];
let mouse;
let raycaster;
let isHovered = false;
let pulseTimer = 0;
let sceneActive = true;
let heartFountainActive = false;
let fountainTimer = 0;

function adjustCameraDistance() {
    if (!camera) return;
    if (window.innerWidth < 480) {
        camera.position.z = 21; // Move back on small mobile
    } else if (window.innerWidth < 768) {
        camera.position.z = 17; // Tablet
    } else {
        camera.position.z = 14; // Desktop
    }
}

function init3D() {
    if (typeof THREE === 'undefined') {
        throw new Error("Three.js library is not loaded. Skipping 3D initialization.");
    }
    mouse = new THREE.Vector2();
    raycaster = new THREE.Raycaster();
    const canvas = document.getElementById('webgl-canvas');
    scene = new THREE.Scene();
    
    // Camera
    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    adjustCameraDistance();

    // Renderer
    renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffe5ec, 0.9);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionLight(0xffffff, 1.2);
    dirLight.position.set(5, 10, 7);
    scene.add(dirLight);

    const pointLight = new THREE.PointLight(0xff758f, 1.5, 30);
    pointLight.position.set(-5, -5, 5);
    scene.add(pointLight);

    // Heart Shape Geometry
    const heartShape = new THREE.Shape();
    const x = 0, y = 0;
    heartShape.moveTo(x, y + 1.5);
    heartShape.bezierCurveTo(x, y + 1.5, x - 1.5, y + 4.5, x - 4.5, y + 4.5);
    heartShape.bezierCurveTo(x - 7.5, y + 4.5, x - 7.5, y + 1.5, x - 7.5, y + 1.5);
    heartShape.bezierCurveTo(x - 7.5, y - 1.5, x - 5.5, y - 4.5, x, y - 8);
    heartShape.bezierCurveTo(x + 5.5, y - 4.5, x + 7.5, y - 1.5, x + 7.5, y + 1.5);
    heartShape.bezierCurveTo(x + 7.5, y + 1.5, x + 7.5, y + 4.5, x + 4.5, y + 4.5);
    heartShape.bezierCurveTo(x + 1.5, y + 4.5, x, y + 1.5, x, y + 1.5);

    const extrudeSettings = {
        depth: 1.2,
        bevelEnabled: true,
        bevelSegments: 8,
        steps: 2,
        bevelSize: 0.6,
        bevelThickness: 0.6
    };

    const heartGeometry = new THREE.ExtrudeGeometry(heartShape, extrudeSettings);
    heartGeometry.center();

    // Main Heart Material (Glossy Pink/Red)
    const mainMaterial = new THREE.MeshPhysicalMaterial({
        color: 0xff4d6d,
        roughness: 0.15,
        metalness: 0.1,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1,
        reflectivity: 0.8,
        sheen: new THREE.Color(0xff85a1),
        transmission: 0.1,
        ior: 1.5
    });

    // Create Main Heart
    mainHeart = new THREE.Mesh(heartGeometry, mainMaterial);
    mainHeart.scale.set(0.6, 0.6, 0.6);
    mainHeart.position.set(0, 0, 0);
    scene.add(mainHeart);

    // Floating Background Elements
    const subMaterialColors = [0xffb7b2, 0xffc6ff, 0xff758f, 0xc77dff, 0xffb5a7];
    
    for (let i = 0; i < 40; i++) {
        const randomColor = subMaterialColors[Math.floor(Math.random() * subMaterialColors.length)];
        const subMaterial = new THREE.MeshStandardMaterial({
            color: randomColor,
            roughness: 0.3,
            metalness: 0.1,
            transparent: true,
            opacity: 0.7
        });

        let mesh;
        if (Math.random() > 0.4) {
            mesh = new THREE.Mesh(heartGeometry, subMaterial);
            const scale = 0.04 + Math.random() * 0.08;
            mesh.scale.set(scale, scale, scale);
        } else {
            const sphereGeo = new THREE.SphereGeometry(0.15 + Math.random() * 0.25, 8, 8);
            mesh = new THREE.Mesh(sphereGeo, subMaterial);
        }

        mesh.position.set(
            (Math.random() - 0.5) * 35,
            (Math.random() - 0.5) * 25,
            (Math.random() - 0.5) * 15 - 5
        );

        mesh.userData = {
            speedY: 0.015 + Math.random() * 0.025,
            wiggleSpeed: 1 + Math.random() * 2,
            wiggleScale: 0.04 + Math.random() * 0.08,
            wiggleOffset: Math.random() * Math.PI * 2,
            rotSpeedX: (Math.random() - 0.5) * 0.02,
            rotSpeedY: (Math.random() - 0.5) * 0.02
        };

        scene.add(mesh);
        floatingHearts.push(mesh);
    }

    // Event Listeners
    window.addEventListener('resize', onWindowResize);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('click', onCanvasClick);
    window.addEventListener('touchmove', onTouchMove);
}

function onWindowResize() {
    if (!camera || !renderer) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    adjustCameraDistance();
}

function onMouseMove(event) {
    if (!mouse) return;
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
}

function onTouchMove(event) {
    if (!mouse) return;
    if (event.touches.length > 0) {
        mouse.x = (event.touches[0].clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(event.touches[0].clientY / window.innerHeight) * 2 + 1;
    }
}

function triggerFountainHeart() {
    if (!mainHeart || typeof THREE === 'undefined') return;
    const colors = [0xff4d6d, 0xff758f, 0xff85a1, 0xffc6ff];
    const shape = mainHeart.geometry;
    const mat = new THREE.MeshStandardMaterial({
        color: colors[Math.floor(Math.random() * colors.length)],
        roughness: 0.2,
        transparent: true,
        opacity: 0.9
    });
    
    const fh = new THREE.Mesh(shape, mat);
    const scale = 0.03 + Math.random() * 0.045;
    fh.scale.set(scale, scale, scale);
    fh.position.copy(mainHeart.position);
    
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.12 + Math.random() * 0.22;
    
    fh.userData = {
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed + 0.08,
        vz: (Math.random() - 0.5) * speed,
        rotX: Math.random() * 0.1,
        rotY: Math.random() * 0.1,
        decay: 0.015 + Math.random() * 0.01
    };
    
    scene.add(fh);
    floatingHearts.push(fh);
}

function onCanvasClick(event) {
    if (!mouse || !camera || !mainHeart || !raycaster) return;
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObject(mainHeart);
    
    if (intersects.length > 0) {
        audioManager.playPop();
        
        // Spin it fast!
        safeGsap.to(mainHeart.rotation, { y: mainHeart.rotation.y + Math.PI * 4, duration: 1.2, ease: "power2.out" });
        
        // Scale punch
        safeGsap.to(mainHeart.scale, {
            x: 0.85, y: 0.85, z: 0.85,
            duration: 0.15,
            yoyo: true,
            repeat: 1,
            ease: "back.out(2)"
        });

        // Trigger particles
        for (let i = 0; i < 15; i++) {
            triggerFountainHeart();
        }

        // Mini confetti
        runConfetti({
            particleCount: 20,
            spread: 35,
            origin: { x: event.clientX / window.innerWidth, y: event.clientY / window.innerHeight }
        });
    }
}

// Animation loop
function animate(time) {
    requestAnimationFrame(animate);
    if (!sceneActive || !mouse || !camera || !mainHeart || !raycaster) return;

    // Raycast check hover
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObject(mainHeart);
    isHovered = intersects.length > 0;

    if (mainHeart) {
        pulseTimer += 0.02;
        let baseScale = 0.52 + Math.sin(pulseTimer * 3.5) * 0.04;
        
        if (isHovered) {
            document.body.style.cursor = 'pointer';
            baseScale = 0.68 + Math.sin(pulseTimer * 8) * 0.05;
            mainHeart.rotation.y += 0.04;
            mainHeart.rotation.x += 0.01;
        } else {
            document.body.style.cursor = 'default';
            mainHeart.rotation.y += 0.008;
            mainHeart.rotation.x = Math.sin(pulseTimer * 0.5) * 0.12;
        }

        const curScale = mainHeart.scale.x;
        const targetScale = THREE.MathUtils.lerp(curScale, baseScale, 0.1);
        mainHeart.scale.set(targetScale, targetScale, targetScale);
        
        mainHeart.position.y = Math.sin(pulseTimer * 1.5) * 0.35;
    }

    // Update floating elements
    for (let i = floatingHearts.length - 1; i >= 0; i--) {
        const mesh = floatingHearts[i];
        
        if (mesh.userData.vx !== undefined) {
            mesh.position.x += mesh.userData.vx;
            mesh.position.y += mesh.userData.vy;
            mesh.position.z += mesh.userData.vz;
            
            mesh.rotation.x += mesh.userData.rotX;
            mesh.rotation.y += mesh.userData.rotY;
            
            mesh.material.opacity -= mesh.userData.decay;
            
            if (mesh.material.opacity <= 0) {
                scene.remove(mesh);
                floatingHearts.splice(i, 1);
            }
        } else {
            mesh.position.y += mesh.userData.speedY;
            mesh.rotation.x += mesh.userData.rotSpeedX;
            mesh.rotation.y += mesh.userData.rotSpeedY;

            mesh.position.x += Math.sin(time * 0.001 * mesh.userData.wiggleSpeed + mesh.userData.wiggleOffset) * 0.004;

            if (mesh.position.y > 15) {
                mesh.position.y = -15;
                mesh.position.x = (Math.random() - 0.5) * 35;
                mesh.position.z = (Math.random() - 0.5) * 15 - 5;
            }
        }
    }

    if (heartFountainActive) {
        fountainTimer++;
        if (fountainTimer % 9 === 0) {
            triggerFountainHeart();
        }
    }

    renderer.render(scene, camera);
}


// --- 3D POLAROID STACK LOGIC ---
window.rotateStack = function(clickedCard) {
    if (safeGsap.isAnimating(clickedCard)) return;
    audioManager.playPop();

    const direction = Math.random() > 0.5 ? 1 : -1;
    const exitX = direction * (140 + Math.random() * 40);
    const exitY = -15 - Math.random() * 25;
    const exitRot = direction * (12 + Math.random() * 12);

    // Slide out
    safeGsap.timeline()
        .to(clickedCard, {
            x: exitX,
            y: exitY,
            rotation: exitRot,
            scale: 0.94,
            duration: 0.32,
            ease: "power2.out"
        })
        .call(() => {
            const cards = Array.from(document.querySelectorAll('.stack-card'));
            const zIndices = cards.map(c => parseInt(c.style.zIndex || 1));
            const minZ = Math.min(...zIndices);
            
            // Set clicked card to bottom of stack
            clickedCard.style.zIndex = minZ - 1;
            
            // Normalize z-indices to be 1, 2, 3, 4
            const sorted = cards.sort((a, b) => parseInt(a.style.zIndex) - parseInt(b.style.zIndex));
            sorted.forEach((card, idx) => {
                card.style.zIndex = idx + 1;
            });
        })
        .to(clickedCard, {
            x: 0,
            y: 0,
            rotation: parseFloat(clickedCard.style.getPropertyValue('--rand-rot')) || (Math.random() * 8 - 4),
            scale: 1,
            duration: 0.35,
            ease: "back.out(1.2)"
        });
};


// --- WEB PAGE CONTROLS & LOGIC ---
document.addEventListener("DOMContentLoaded", () => {
    try {
        init3D();
        requestAnimationFrame(animate);
    } catch (e) {
        console.warn("Could not initialize 3D scene:", e);
        const canvas = document.getElementById('webgl-canvas');
        if (canvas) canvas.style.display = 'none';
    }
    
    // Simulate loading
    let progress = 0;
    const progressFill = document.querySelector(".progress-fill");
    const loader = document.getElementById("loader");
    
    const interval = setInterval(() => {
        progress += Math.floor(Math.random() * 12) + 5;
        if (progress >= 100) {
            progress = 100;
            clearInterval(interval);
            setTimeout(() => {
                loader.style.opacity = "0";
                loader.style.transform = "scale(1.05)";
                setTimeout(() => {
                    loader.style.display = "none";
                }, 800);
            }, 500);
        }
        progressFill.style.width = `${progress}%`;
    }, 80);

    // Audio Controls
    const musicBtn = document.getElementById("music-btn");
    musicBtn.addEventListener("click", () => {
        const isPlaying = audioManager.toggleMusic();
        if (isPlaying) {
            musicBtn.classList.add("playing");
            musicBtn.style.background = "#ff4d6d";
            musicBtn.style.color = "#ffffff";
        } else {
            musicBtn.classList.remove("playing");
            musicBtn.style.background = "";
            musicBtn.style.color = "";
        }
    });

    // Screen 1: Open envelope
    const envelopeWrapper = document.querySelector(".envelope-wrapper");
    envelopeWrapper.addEventListener("click", () => {
        audioManager.playPop();
        envelopeWrapper.classList.add("open");
        
        setTimeout(() => {
            transitionScreen("screen-envelope", "screen-apology", () => {
                startTypewriterText();
            });
        }, 1300);
    });

    // Screen 2: Read More
    const readMoreBtn = document.getElementById("btn-read-more");
    readMoreBtn.addEventListener("click", () => {
        audioManager.playPop();
        transitionScreen("screen-apology", "screen-decision");
    });

    // Screen 3: Yes / No interactions
    const yesBtn = document.getElementById("btn-yes");
    const noBtn = document.getElementById("btn-no");
    const decisionPhoto = document.getElementById("decision-photo");
    const emoticonFace = document.getElementById("emoticon-face");
    
    const noEmojis = ["😢", "😭", "🥺", "💔", "🩹", "😔", "🫣", "😓"];
    let noHoverCount = 0;

    // Hovering Yes makes Sadu smile in the photo!
    yesBtn.addEventListener("mouseenter", () => {
        if (!heartFountainActive) {
            decisionPhoto.src = "images/img5.jpg"; // Sadu happy
            emoticonFace.innerText = "🥰";
            
            // Soft photo pop effect
            safeGsap.to(decisionPhoto.parentElement.parentElement, { scale: 1.05, rotation: 6, duration: 0.3 });
        }
    });

    yesBtn.addEventListener("mouseleave", () => {
        if (!heartFountainActive) {
            decisionPhoto.src = "images/img2.jpg"; // back to sad/thoughtful
            emoticonFace.innerText = "🥺";
            safeGsap.to(decisionPhoto.parentElement.parentElement, { scale: 1, rotation: 4, duration: 0.3 });
        }
    });

    function runawayButton() {
        noHoverCount++;
        audioManager.playPop();
        
        // Randomly set new position
        const margin = 80;
        const screenWidth = window.innerWidth - margin * 2;
        const screenHeight = window.innerHeight - margin * 2;
        
        const randomX = Math.random() * screenWidth + margin;
        const randomY = Math.random() * screenHeight + margin;
        
        noBtn.classList.add("runaway");
        noBtn.style.left = `${randomX}px`;
        noBtn.style.top = `${randomY}px`;
        
        // Change emoticon face
        const nextFace = noEmojis[noHoverCount % noEmojis.length];
        emoticonFace.innerText = nextFace;
        
        // Change decision photo back to sad just in case
        decisionPhoto.src = "images/img2.jpg";

        // Play funny wobble animation on photo card
        safeGsap.fromTo(decisionPhoto.parentElement.parentElement,
            { rotation: -2 },
            { rotation: 10, duration: 0.5, ease: "elastic.out(1, 0.3)" }
        );
        
        // Scale down No button
        const currentScale = Math.max(0.6, 1 - noHoverCount * 0.06);
        noBtn.style.transform = `scale(${currentScale})`;

        // Yes button grows
        const yesScale = 1 + noHoverCount * 0.12;
        yesBtn.style.transform = `scale(${yesScale})`;
    }

    noBtn.addEventListener("mouseover", runawayButton);
    noBtn.addEventListener("touchstart", (e) => {
        e.preventDefault();
        runawayButton();
    });

    // "Yes" button clicked
    yesBtn.addEventListener("click", () => {
        audioManager.playSuccess();
        
        decisionPhoto.src = "images/img5.jpg"; // Ensure smiling Sadu remains
        emoticonFace.innerText = "🥰";

        runConfetti({
            particleCount: 150,
            spread: 80,
            origin: { y: 0.6 }
        });
        
        setTimeout(() => {
            runConfetti({
                particleCount: 100,
                spread: 120,
                origin: { x: 0.2, y: 0.4 }
            });
        }, 300);

        setTimeout(() => {
            runConfetti({
                particleCount: 100,
                spread: 120,
                origin: { x: 0.8, y: 0.4 }
            });
        }, 600);

        heartFountainActive = true;
        
        if (mainHeart) {
            safeGsap.to(mainHeart.scale, { x: 0.75, y: 0.75, z: 0.75, duration: 1.0, ease: "back.out(2)" });
            mainHeart.material.color.setHex(0xff0055); // hot glowing pink/red
        }

        // Move camera closer in
        if (camera) {
            safeGsap.to(camera.position, { z: 11, duration: 2.0 });
        }

        transitionScreen("screen-decision", "screen-celebration", () => {
            const meterFill = document.getElementById("love-fill-meter");
            if (meterFill) meterFill.style.width = "100%";
        });
    });

    // Dashboard Tabs
    const tabBtns = document.querySelectorAll(".tab-btn");
    tabBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            audioManager.playPop();
            
            tabBtns.forEach(b => b.classList.remove("active"));
            document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
            
            btn.classList.add("active");
            const tabId = btn.getAttribute("data-tab");
            document.getElementById(tabId).classList.add("active");
        });
    });

    // Memory Jar logic
    const pullBtn = document.getElementById("btn-pull-note");
    const jarClicker = document.getElementById("jar-clicker");
    const noteDisplay = document.getElementById("note-display");
    
    const sweetReasons = [
        "Your smile is my absolute favorite thing in the world. It brightens my whole day! ☀️",
        "How incredibly cute you look when you get slightly angry (your 'Sadu anger' is too cute to handle!) 😤💖",
        "The way you wrap your hands around mine, making me feel so warm and safe. 🤝",
        "How you support me and stand by me even when I make silly mistakes. You are my rock. 🪨💕",
        "Your laugh! It literally cures my worst moods. I would do anything to keep you laughing. 😂❤️",
        "How deeply you care about me, making sure I eat on time and sleep well. 🥺🍲",
        "Your beautiful eyes that tell a story every time you look at me. 👀✨",
        "The way you call me names and tease me. I love every bit of your playful side. 🤪",
        "The sweet promise we share to never give up on each other, no matter what. 🤞🌹",
        "Just you being you. Sadhna is the most beautiful person inside and out, and I am so lucky to have you. 👸❤️"
    ];

    let lastNoteIndex = -1;

    function pullJarNote() {
        audioManager.playPop();
        
        safeGsap.fromTo(jarClicker, 
            { rotation: -12, y: -6 },
            { 
                rotation: 0, 
                y: 0, 
                duration: 0.6, 
                ease: "elastic.out(1, 0.3)",
                onComplete: () => {
                    let randIndex;
                    do {
                        randIndex = Math.floor(Math.random() * sweetReasons.length);
                    } while (randIndex === lastNoteIndex);
                    
                    lastNoteIndex = randIndex;
                    const reason = sweetReasons[randIndex];
                    
                    noteDisplay.innerHTML = `<p class="note-text">"${reason}"</p>`;
                    noteDisplay.classList.add("show");
                    
                    safeGsap.fromTo(noteDisplay,
                        { scale: 0.85, y: 12 },
                        { scale: 1, y: 0, duration: 0.45, ease: "back.out(1.5)" }
                    );

                    runConfetti({
                        particleCount: 15,
                        spread: 30,
                        origin: { y: 0.55 }
                    });
                }
            }
        );
    }

    pullBtn.addEventListener("click", pullJarNote);
    jarClicker.addEventListener("click", pullJarNote);
});

// --- HELPER FUNCTIONS ---

// Typewriter effect
function startTypewriterText() {
    const text = `Dearest Sadu,

I'm writing this because my heart feels heavy, and I want to apologize from the bottom of my heart. I hate when we're not okay, and I hate knowing I caused that beautiful smile of yours to fade.

You mean the absolute world to me. You are my happiness, my safe haven, and my favorite person. I promise to be more understanding, listen to your feelings first, and never let my silly mistakes hurt us.

Please check out your custom apology coupons, pull some memories from the jar, and forgive me? 🥺❤️`;

    const container = document.getElementById("typewriter-text");
    container.innerHTML = "";
    
    let index = 0;
    function type() {
        if (index < text.length) {
            container.innerHTML += text.charAt(index);
            index++;
            setTimeout(type, 15 + Math.random() * 15);
        }
    }
    type();
}

// Fade screen transitions
function transitionScreen(fromId, toId, callback) {
    const fromScreen = document.getElementById(fromId);
    const toScreen = document.getElementById(toId);
    
    safeGsap.to(fromScreen, {
        opacity: 0,
        y: -15,
        duration: 0.35,
        ease: "power2.in",
        onComplete: () => {
            fromScreen.classList.remove("active");
            toScreen.classList.add("active");
            
            safeGsap.fromTo(toScreen,
                { opacity: 0, y: 15 },
                { 
                    opacity: 1, 
                    y: 0, 
                    duration: 0.45, 
                    ease: "power2.out",
                    onComplete: () => {
                        if (callback) callback();
                    }
                }
            );
        }
    });
}

// Coupon redemption
window.redeemCoupon = function(type) {
    const card = document.getElementById(`coupon-${type}`);
    if (card.classList.contains("redeemed")) return;
    
    audioManager.playCouponRedeem();
    card.classList.add("redeemed");
    
    const badge = card.querySelector(".coupon-badge");
    badge.innerText = "Redeemed";
    badge.style.background = "rgba(100, 116, 139, 0.15)";
    badge.style.color = "#64748b";
    
    const btn = card.querySelector(".redeem-btn");
    btn.innerText = "Stamped ✅";

    const randSerial = `SADU-${type.toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
    
    const modalTitle = document.getElementById("modal-title");
    const modalBody = document.getElementById("modal-body");
    const modalSerial = document.getElementById("modal-serial");
    
    let title = "";
    let body = "";
    
    switch(type) {
        case 'hug':
            title = "Warm Hug Coupon Stamped! 🤗";
            body = "This ticket guarantees Sadu an infinite, extra warm, and cozy hug on demand. Kapil is legally bound to drop everything and cuddle immediately!";
            break;
        case 'food':
            title = "Late Night Sweet Coupon Stamped! 🍧";
            body = "Redeemed for Sadu's favorite waffles, ice cream, or chocolates! Sadu can summon these sweets at any hour and Kapil must execute the order.";
            break;
        case 'angry':
            title = "Right to be Mad Coupon Stamped! 😤";
            body = "Redeemed! In our next little argument, Sadu has the ultimate trump card. Sadu is officially declared 'Right' and Kapil must hug her and agree.";
            break;
        case 'cuddle':
            title = "Netflix & Cuddle Coupon Stamped! 🧸";
            body = "Redeemed! Guaranteed cozy movie night with popcorn, soft blankets, and zero phone distractions for Kapil. Only eyes on you, Sadu!";
            break;
    }
    
    modalTitle.innerText = title;
    modalBody.innerText = body;
    modalSerial.innerText = randSerial;
    
    const modal = document.getElementById("coupon-modal");
    modal.classList.add("show");
    
    runConfetti({
        particleCount: 35,
        spread: 45,
        origin: { y: 0.5 }
    });
    
    const closeBtn = document.getElementById("modal-close-btn");
    const closeModal = () => {
        audioManager.playPop();
        modal.classList.remove("show");
        closeBtn.removeEventListener("click", closeModal);
    };
    closeBtn.addEventListener("click", closeModal);
};
