import * as THREE from '../vendor/three.module.min.js';

const flightPaths = [
    { offset: -0.26, height: 0.43, size: 37, phase: 1.7, speed: 0.44 },
    { offset: 0.26, height: 0.32, size: 32, phase: 0.3, speed: 0.39 },
    { offset: -0.17, height: 0.61, size: 29, phase: 4.0, speed: 0.57 },
    { offset: 0.31, height: 0.56, size: 41, phase: 3.0, speed: 0.36 },
    { offset: 0.18, height: 0.74, size: 26, phase: 5.5, speed: 0.62 },
    { offset: -0.32, height: 0.72, size: 32, phase: 2.3, speed: 0.48 },
];

function makeMist() {
    const layer = document.createElement('canvas');
    layer.width = 640;
    layer.height = 180;
    const paint = layer.getContext('2d');
    const wisps = [
        [114, 112, 110, 28, 0.3],
        [205, 92, 145, 36, 0.42],
        [291, 66, 110, 29, 0.27],
        [372, 78, 166, 38, 0.36],
        [468, 102, 145, 31, 0.31],
        [530, 109, 91, 25, 0.24],
        [316, 118, 159, 35, 0.24],
    ];
    for (const [x, y, width, height, opacity] of wisps) {
        paint.save();
        paint.translate(x, y);
        paint.scale(width, height);
        const fog = paint.createRadialGradient(0, 0, 0, 0, 0, 1);
        fog.addColorStop(0, `rgba(255, 252, 254, ${opacity})`);
        fog.addColorStop(0.4, `rgba(255, 236, 249, ${opacity * 0.7})`);
        fog.addColorStop(1, 'rgba(252, 222, 241, 0)');
        paint.fillStyle = fog;
        paint.fillRect(-1, -1, 2, 2);
        paint.restore();
    }
    const pixels = paint.getImageData(0, 0, layer.width, layer.height);
    for (let y = 0; y < layer.height; y++) {
        for (let x = 0; x < layer.width; x++) {
            const fold =
                Math.sin(x * 0.031 + Math.sin(y * 0.048) * 2.2) *
                Math.cos(y * 0.064 - x * 0.012);
            const curl = Math.sin(
                (x + y) * 0.085 + Math.sin(x * 0.039 - y * 0.09),
            );
            pixels.data[(y * layer.width + x) * 4 + 3] *=
                0.83 + 0.13 * fold + 0.09 * curl;
        }
    }
    paint.putImageData(pixels, 0, 0);
    return layer;
}

function makeWing(edge, bloom) {
    const wing = document.createElement('canvas');
    wing.width = 75;
    wing.height = 120;
    const paint = wing.getContext('2d');
    paint.setTransform(3, 0, 0, 3, 3, 57);

    const lobes = new Path2D(`M 0.5 -1 C 3.5 -9 13 -18 19.5 -17.5
        C 23.5 -17.2 22.5 -11.1 19.6 -6.2 C 18.3 -3.4 15.1 -1 11.9 0.7
        C 15.9 0.8 18.7 4.4 15.5 9.7 C 13.8 12.7 11 13.2 8.8 12.3
        C 8.8 14.3 7.3 16.4 5.9 15.9 C 6.5 13.1 3.4 12.5 2 9.1
        C 0.6 5.7 0.6 2.1 0.5 -1 Z`);
    const tint = paint.createLinearGradient(1, 4, 19, -13);
    tint.addColorStop(0, edge);
    tint.addColorStop(0.45, bloom);
    tint.addColorStop(0.76, '#fff3fa');
    tint.addColorStop(1, edge);
    paint.fillStyle = tint;
    paint.fill(lobes);
    paint.strokeStyle = edge;
    paint.lineWidth = 0.7;
    paint.stroke(lobes);

    paint.strokeStyle = '#8d4e765f';
    paint.lineWidth = 0.52;
    paint.stroke(
        new Path2D(`M 2.1 3 Q 8 -1 18 -13 M 2.1 3 Q 9 0 17.5 -5.5
        M 2.1 3 Q 7 3.8 12.6 5.5 M 2.1 3 Q 5 7.2 8.6 10.5`),
    );
    paint.fillStyle = '#ffffffdf';
    for (const [x, y, radius] of [
        [17.9, -14.3, 1],
        [19.2, -11.9, 0.62],
        [16.3, -13.3, 0.64],
        [13.4, 7.2, 0.68],
    ]) {
        paint.beginPath();
        paint.arc(x, y, radius, 0, Math.PI * 2);
        paint.fill();
    }
    return wing;
}

export function createSpineAtmosphere(canvas) {
    const paint = canvas.getContext('2d');
    if (!paint) return { render() {} };
    const mist = makeMist();
    const wings = [
        makeWing('#ae6f96', '#e6a9c9'),
        makeWing('#bd7a9e', '#f2c4df'),
    ];
    const antennae = new Path2D(
        'M -0.5 -5 Q -2.6 -9 -4.5 -9.3 M 0.5 -5 Q 2.6 -9 4.5 -9.3',
    );
    let width = 0;
    let height = 0;
    let ratio = 0;
    let drewStillFrame = false;

    function render({
        time,
        scroll,
        travelVelocity,
        pointer,
        zoom,
        reducedMotion,
    }) {
        const nextWidth = canvas.clientWidth;
        const nextHeight = canvas.clientHeight;
        const nextRatio = Math.min(window.devicePixelRatio || 1, 1.5);
        if (!nextWidth || !nextHeight) return;
        if (
            width !== nextWidth ||
            height !== nextHeight ||
            ratio !== nextRatio
        ) {
            width = nextWidth;
            height = nextHeight;
            ratio = nextRatio;
            canvas.width = Math.round(width * ratio);
            canvas.height = Math.round(height * ratio);
            paint.setTransform(ratio, 0, 0, ratio, 0, 0);
            drewStillFrame = false;
        }
        if (reducedMotion && drewStillFrame) return;
        drewStillFrame = reducedMotion;

        const clock = reducedMotion ? 0 : time;
        const travel = reducedMotion ? 0 : scroll;
        const opacity = 1 - zoom * 0.82;
        const drift = Math.sin(clock * 0.19 + travel * 7);
        const breeze = reducedMotion
            ? 0
            : (pointer.x - 0.5) * 28 + travelVelocity * 25;
        paint.clearRect(0, 0, width, height);

        paint.save();
        paint.translate(width * (0.49 + drift * 0.06) + breeze, height * 0.52);
        paint.rotate(-0.17);
        paint.globalAlpha = 0.34 * opacity;
        paint.drawImage(
            mist,
            -width * 0.57,
            -height * 0.21,
            width * 1.14,
            height * 0.41,
        );
        paint.restore();

        paint.save();
        paint.translate(
            width * (0.53 - drift * 0.08),
            height * (0.76 + drift * 0.025),
        );
        paint.rotate(0.12);
        paint.globalAlpha = 0.27 * opacity;
        paint.drawImage(
            mist,
            -width * 0.7,
            -height * 0.16,
            width * 1.4,
            height * 0.35,
        );
        paint.restore();

        const spread = Math.min(width, 950);
        for (const [index, flight] of flightPaths.entries()) {
            const phase = clock * flight.speed + flight.phase + travel * 5.4;
            const x =
                width * 0.5 +
                spread * flight.offset +
                Math.sin(phase) * spread * 0.059 +
                breeze;
            const y =
                height * flight.height +
                Math.cos(phase * 1.13) * Math.min(44, height * 0.05);
            const scale = (flight.size / 44) * (width < 650 ? 0.83 : 1);
            const flap = reducedMotion
                ? 0.9
                : 0.27 +
                  0.73 *
                      Math.abs(
                          Math.sin(clock * (5.4 + index * 0.45) + flight.phase),
                      );
            paint.save();
            paint.globalAlpha = (index % 3 === 0 ? 0.91 : 0.77) * opacity;
            paint.translate(x, y);
            paint.rotate(Math.cos(phase) * 0.45 + flight.offset * 0.42);
            paint.scale(scale, scale);
            for (const side of [1, -1]) {
                paint.save();
                paint.scale(side * flap, 1);
                paint.drawImage(wings[index % wings.length], -1, -19, 25, 40);
                paint.restore();
            }
            paint.strokeStyle = '#844a70';
            paint.lineWidth = 0.82;
            paint.lineCap = 'round';
            paint.stroke(antennae);
            paint.fillStyle = '#8b4b74';
            paint.beginPath();
            paint.ellipse(0, 1, 1.2, 6.7, 0, 0, Math.PI * 2);
            paint.fill();
            paint.restore();
        }
    }

    return { render };
}

export function createSpatialAtmosphere(scene) {
    const { smoothstep } = THREE.MathUtils;
    const root = new THREE.Group();
    scene.add(root);
    const texture = (canvas) => {
        const map = new THREE.CanvasTexture(canvas);
        map.colorSpace = THREE.SRGBColorSpace;
        return map;
    };
    const cloud = texture(makeMist());
    const wingMaps = [
        texture(makeWing('#b779a6', '#f2b6d6')),
        texture(makeWing('#a97caa', '#f4ceec')),
    ];
    const wingMaterials = wingMaps.map(
        (map) =>
            new THREE.MeshBasicMaterial({
                map,
                alphaTest: 0.16,
                side: THREE.DoubleSide,
            }),
    );
    const wingGeometry = new THREE.PlaneGeometry(0.29, 0.46).translate(
        0.144,
        0,
        0,
    );
    const bodyGeometry = new THREE.SphereGeometry(1, 6, 5);
    const bodyMaterial = new THREE.MeshBasicMaterial({ color: '#945479' });
    const mist = Array.from({ length: 16 }, (_, i) => {
        const material = new THREE.SpriteMaterial({
            map: cloud,
            color: i % 3 === 0 ? '#b6a0da' : '#f4bdd8',
            depthWrite: false,
        });
        const wisp = new THREE.Sprite(material);
        root.add(wisp);
        return wisp;
    });
    const butterflies = Array.from({ length: 20 }, (_, i) => {
        const group = new THREE.Group();
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.scale.set(0.028, 0.09, 0.022);
        group.add(body);
        const wings = [1, -1].map((side) => {
            const wing = new THREE.Mesh(wingGeometry, wingMaterials[i % 2]);
            wing.scale.x = side;
            group.add(wing);
            return wing;
        });
        root.add(group);
        return { group, wings };
    });

    // A sparse field of small highlights gives the larger forms a depth reference.
    const glow = document.createElement('canvas');
    glow.width = glow.height = 32;
    const paint = glow.getContext('2d');
    const halo = paint.createRadialGradient(16, 16, 0, 16, 16, 16);
    halo.addColorStop(0, '#fff3f0');
    halo.addColorStop(0.31, '#f6c8dfba');
    halo.addColorStop(1, '#f6c8df00');
    paint.fillStyle = halo;
    paint.fillRect(0, 0, 32, 32);
    const glowMap = texture(glow);
    const dustPositions = [];
    for (let i = 0; i < 150; i++) {
        const angle = i * 2.399;
        const radius = 1.7 + ((i * 41) % 103) * 0.043;
        dustPositions.push(
            Math.cos(angle) * radius,
            -9 + i * 0.121,
            Math.sin(angle) * radius,
        );
    }
    const dustGeometry = new THREE.BufferGeometry();
    dustGeometry.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(dustPositions, 3),
    );
    const dustMaterial = new THREE.PointsMaterial({
        map: glowMap,
        color: '#efacd5',
        size: 0.105,
        opacity: 0.55,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
    });
    const dust = new THREE.Points(dustGeometry, dustMaterial);
    root.add(dust);

    return {
        update(camera, state, centerY) {
            const { reducedMotion, zoom, scroll, pointer, travelVelocity } =
                state;
            const clock = reducedMotion ? 0 : state.time;
            const journey = reducedMotion ? 0 : scroll;
            const gust = reducedMotion ? 0 : travelVelocity;
            const wind = reducedMotion ? 0 : pointer.x - 0.5;
            dust.rotation.y = clock * 0.027 + journey * 2.5 - gust * 0.17;
            dust.position.y = Math.sin(clock * 0.26) * 0.2 + gust * 0.38;
            dustMaterial.opacity = 0.49 + Math.abs(gust) * 0.15 - zoom * 0.38;

            for (const [i, wisp] of mist.entries()) {
                const phase =
                    i * 2.399 +
                    clock * (0.086 + (i % 3) * 0.02) +
                    journey * 3.1;
                const radius = 3.05 + (i % 4) * 0.6;
                wisp.position.set(
                    Math.cos(phase) * radius + wind * (0.4 + (i % 3) * 0.68),
                    8.7 - i * 1.16 + Math.sin(phase * 1.5) * 0.48 + gust * 0.73,
                    Math.sin(phase) * radius,
                );
                const distance = wisp.position.distanceTo(camera.position);
                wisp.scale.set(
                    4.6 + (i % 3) * 0.85 + Math.abs(gust) * 0.9,
                    1.22 + (i % 2) * 0.41,
                    1,
                );
                wisp.material.rotation =
                    Math.cos(phase + i) * 0.45 - gust * 0.21;
                wisp.material.opacity =
                    (0.23 + (i % 4) * 0.025) *
                    smoothstep(distance, 2.7, 5.4) *
                    (1 - zoom * 0.7);
                wisp.visible = Math.abs(wisp.position.y - centerY) < 9;
            }

            for (const [i, flight] of butterflies.entries()) {
                const phase =
                    i * 2.399 +
                    clock * (0.31 + (i % 5) * 0.048) +
                    journey * 3.8 -
                    gust * 0.25;
                const radius =
                    1.9 + (i % 4) * 0.52 + 0.47 * Math.sin(phase * 1.3 + i);
                const { group, wings } = flight;
                group.position.set(
                    Math.cos(phase) * radius + wind * 0.48,
                    8.75 -
                        i * 0.93 +
                        Math.sin(phase * 1.7) * 0.85 +
                        gust * 0.36,
                    Math.sin(phase) * radius,
                );
                const distance = group.position.distanceTo(camera.position);
                const size =
                    (0.69 + (i % 5) * 0.17) *
                    smoothstep(distance, 1.2, 2.9) *
                    (1 - zoom * 0.55);
                group.visible =
                    size > 0.08 && Math.abs(group.position.y - centerY) < 9;
                if (!group.visible) continue;
                group.quaternion.copy(camera.quaternion);
                group.rotateZ(Math.sin(phase) * 0.55 - gust * 0.32);
                group.rotateY(Math.cos(phase + i) * 0.35);
                group.scale.setScalar(size);
                const flap = reducedMotion
                    ? 0.28
                    : 0.36 + 0.91 * Math.sin(clock * (11 + (i % 6)) + i * 0.83);
                wings[0].rotation.y = flap;
                wings[1].rotation.y = -flap;
            }
        },
        dispose() {
            root.removeFromParent();
            for (const wisp of mist) wisp.material.dispose();
            for (const material of wingMaterials) material.dispose();
            for (const map of [cloud, glowMap, ...wingMaps]) map.dispose();
            for (const geometry of [dustGeometry, wingGeometry, bodyGeometry])
                geometry.dispose();
            dustMaterial.dispose();
            bodyMaterial.dispose();
        },
    };
}
