import * as THREE from '../vendor/three.module.min.js';

// Shared procedural sculpture: pearl bone, thin crystal ribs and flowers on stems.
export function createFloralSpine(scene) {
    const bone = new THREE.MeshPhysicalMaterial({
        color: 0xcfc1cf,
        roughness: 0.13,
        metalness: 0.23,
        clearcoat: 1,
        clearcoatRoughness: 0.12,
        transmission: 0.16,
        thickness: 0.5,
    });
    const crystal = new THREE.MeshPhysicalMaterial({
        color: 0xe0cddc,
        roughness: 0.14,
        metalness: 0.09,
        transmission: 0.57,
        thickness: 0.2,
        ior: 1.4,
    });
    const cartilage = new THREE.MeshPhysicalMaterial({
        color: 0x93778e,
        roughness: 0.27,
        metalness: 0.23,
        transmission: 0.21,
        thickness: 0.18,
        clearcoat: 0.8,
    });
    const stemMat = new THREE.MeshStandardMaterial({
        color: 0x68516a,
        roughness: 0.58,
        metalness: 0.12,
    });
    const petals = new THREE.MeshPhysicalMaterial({
        color: 0xba799d,
        roughness: 0.25,
        metalness: 0,
        side: THREE.DoubleSide,
        clearcoat: 0.7,
        transmission: 0,
        thickness: 0.14,
        vertexColors: true,
    });
    const innerPetals = new THREE.MeshPhysicalMaterial({
        color: 0xd398b5,
        roughness: 0.25,
        side: THREE.DoubleSide,
        clearcoat: 0.7,
        transmission: 0,
        thickness: 0.1,
        vertexColors: true,
    });
    const centerMat = new THREE.MeshStandardMaterial({
        color: 0x947039,
        emissive: 0x392014,
        roughness: 0.5,
    });
    const pollenMat = new THREE.LineBasicMaterial({
        color: 0xd4b080,
        transparent: true,
        opacity: 0.85,
    });
    // The open petals use opaque glossy surfaces, avoiding duplicate transmission passes.
    petals.forceSinglePass = true;
    innerPetals.forceSinglePass = true;
    const budMaterial = new THREE.MeshPhysicalMaterial({
        color: 0xb7779b,
        roughness: 0.27,
        metalness: 0.04,
        clearcoat: 0.9,
        clearcoatRoughness: 0.16,
    });
    const budGeometry = new THREE.LatheGeometry(
        [
            new THREE.Vector2(0, 0),
            new THREE.Vector2(0.12, 0.035),
            new THREE.Vector2(0.18, 0.14),
            new THREE.Vector2(0.17, 0.27),
            new THREE.Vector2(0.1, 0.39),
            new THREE.Vector2(0, 0.46),
        ],
        20,
    );
    const sphere = new THREE.SphereGeometry(1, 20, 14);
    const bodyGeometry = new THREE.BufferGeometry();
    const bonePositions = [];
    const boneIndices = [];
    const radialSteps = 48;
    const boneProfile = [
        [-0.43, 0.04],
        [-0.4, 0.49],
        [-0.35, 0.84],
        [-0.29, 1.02],
        [-0.19, 0.95],
        [-0.07, 0.82],
        [0.04, 0.82],
        [0.16, 0.89],
        [0.24, 1.01],
        [0.31, 0.98],
        [0.38, 0.72],
        [0.41, 0.04],
    ];
    for (let row = 0; row < boneProfile.length; row++) {
        const [level, radius] = boneProfile[row];
        for (let step = 0; step < radialSteps; step++) {
            const angle = (step / radialSteps) * Math.PI * 2;
            const scallop =
                1 +
                0.096 * Math.sin(3 * angle + level * 4) +
                0.041 * Math.cos(7 * angle - level * 7);
            const height =
                level +
                radius *
                    (0.037 * Math.sin(2 * angle + level) +
                        0.024 * Math.cos(5 * angle));
            bonePositions.push(
                0.5 * Math.cos(angle) * radius * scallop,
                height,
                0.38 * Math.sin(angle) * radius * scallop,
            );
            if (row < boneProfile.length - 1) {
                const a = row * radialSteps + step;
                const b = row * radialSteps + ((step + 1) % radialSteps);
                boneIndices.push(
                    a,
                    a + radialSteps,
                    b,
                    b,
                    a + radialSteps,
                    b + radialSteps,
                );
            }
        }
    }
    bodyGeometry.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(bonePositions, 3),
    );
    bodyGeometry.setIndex(boneIndices);
    bodyGeometry.computeVertexNormals();
    const tubePath = (points, radius) =>
        new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3(
                points.map((p) => new THREE.Vector3(...p)),
            ),
            20,
            radius,
            7,
            false,
        );
    // A gently cupped petal with an uneven scalloped end, shared by all blooms.
    function petalGeometry() {
        const pos = [],
            colors = [],
            indices = [],
            rows = 14,
            cols = 12;
        for (let y = 0; y <= rows; y++) {
            const t = y / rows;
            for (let x = 0; x <= cols; x++) {
                const u = (x / cols) * 2 - 1;
                const width = 0.29 * Math.sin(Math.PI * 0.78 * t) ** 0.76;
                pos.push(
                    u * width,
                    t * 0.58 -
                        (0.115 * u * u + 0.017 * Math.cos(u * 11)) * t ** 2,
                    0.09 * Math.sin(Math.PI * t) +
                        0.17 * t ** 2 +
                        0.09 * u * u * t +
                        0.012 * Math.sin(u * 22 + t * 4) * t,
                );
                const vein = 0.07 * Math.cos(u * 28 + t * 3) * t;
                colors.push(
                    0.82 + 0.18 * t + vein,
                    0.62 + 0.34 * t + vein,
                    0.72 + 0.24 * t + vein,
                );
                if (y < rows && x < cols) {
                    const a = y * (cols + 1) + x,
                        b = a + cols + 1;
                    indices.push(a, b, a + 1, b, b + 1, a + 1);
                }
            }
        }
        const geom = new THREE.BufferGeometry();
        geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        geom.setIndex(indices);
        geom.computeVertexNormals();
        return geom;
    }
    const petal = petalGeometry();
    const items = [];
    for (let i = 0; i < 12; i++) {
        const group = new THREE.Group();
        // The irregular stacked bodies and projecting processes form a continuous spine.
        const body = new THREE.Mesh(bodyGeometry, bone);
        body.scale.x = 0.85 + 0.22 * (i / 11);
        body.rotation.z = 0.08 * Math.sin(i * 0.68);
        group.add(body);
        if (i < 11) {
            const joint = new THREE.Mesh(sphere, cartilage);
            joint.position.set(0.035 * Math.cos(i * 0.5), -0.59, -0.045);
            joint.scale.set(0.25, 0.28, 0.255);
            group.add(joint);
        }
        for (const side of [-1, 1]) {
            const arm = new THREE.Mesh(
                tubePath(
                    [
                        [side * 0.23, -0.05, 0],
                        [side * 0.47, 0.06, -0.1],
                        [side * 0.66, 0.01, -0.16],
                        [
                            side * (0.77 + 0.1 * Math.sin(i * 0.42)),
                            -0.14,
                            -0.24,
                        ],
                    ],
                    0.093,
                ),
                bone,
            );
            group.add(arm);
            const tip = new THREE.Mesh(sphere, bone);
            tip.position.set(
                side * (0.77 + 0.1 * Math.sin(i * 0.42)),
                -0.14,
                -0.24,
            );
            tip.scale.set(0.14, 0.085, 0.11);
            group.add(tip);
            if (i >= 1 && i <= 7) {
                const rib = new THREE.Mesh(
                    tubePath(
                        [
                            [side * 0.33, -0.04, -0.19],
                            [
                                side * (0.94 + 0.22 * Math.sin(i * 0.34)),
                                -0.26,
                                -0.36,
                            ],
                            [
                                side * (1.37 + 0.15 * Math.sin(i * 0.4)),
                                -0.64,
                                -0.27,
                            ],
                            [side * 1.19, -0.99, 0.04],
                        ],
                        0.039,
                    ),
                    crystal,
                );
                group.add(rib);
            }
        }
        const process = new THREE.Mesh(sphere, bone);
        process.position.set(0, -0.12, -0.37);
        process.rotation.x = -0.55;
        process.scale.set(0.15, 0.24, 0.38);
        group.add(process);
        const side = i % 2 === 0 ? 1 : -1;
        const endX = side * (1.0 + (i % 3) * 0.11),
            endY = 0.18 + (i % 3) * 0.08;
        const stem = new THREE.Mesh(
            tubePath(
                [
                    [side * 0.22, -0.12, 0.02],
                    [side * 0.52, -0.08, 0.16],
                    [endX * 0.8, endY - 0.2, 0.26],
                    [endX, endY, 0.34],
                ],
                0.025,
            ),
            stemMat,
        );
        group.add(stem);
        const flower = new THREE.Group();
        flower.position.set(endX, endY, 0.34);
        flower.rotation.z = side * 0.12 + 0.18 * Math.sin(i);
        flower.rotation.y = side * -0.12 + 0.2 * Math.sin(i * 0.76);
        flower.scale.setScalar(0.77 + 0.13 * (0.5 + 0.5 * Math.sin(i * 2.1)));
        group.add(flower);
        const bud = new THREE.Mesh(budGeometry, budMaterial);
        flower.add(bud);
        const pivots = [];
        for (let layer = 0; layer < 2; layer++)
            for (let p = 0; p < 6; p++) {
                const pivot = new THREE.Group();
                pivot.rotation.z =
                    (p / 6) * Math.PI * 2 +
                    layer * 0.51 +
                    Math.sin((i + 1) * (p + 1)) * 0.07;
                const mesh = new THREE.Mesh(
                    petal,
                    layer ? innerPetals : petals,
                );
                mesh.scale.setScalar(
                    (layer ? 0.66 : 1) * (0.96 + 0.08 * Math.cos(p + i)),
                );
                mesh.position.z = layer * 0.045;
                pivot.add(mesh);
                flower.add(pivot);
                pivots.push({ pivot, layer });
            }
        const center = new THREE.Mesh(sphere, centerMat);
        center.scale.set(0.11, 0.11, 0.055);
        center.position.z = 0.09;
        flower.add(center);
        center.visible = false;
        const lines = [];
        for (let p = 0; p < 20; p++) {
            const a = p * 2.399,
                radius = 0.12 + (p % 4) * 0.027;
            lines.push(
                0,
                0,
                0.1,
                Math.cos(a) * radius,
                Math.sin(a) * radius,
                0.18 + (p % 3) * 0.02,
            );
        }
        const pollenGeometry = new THREE.BufferGeometry();
        pollenGeometry.setAttribute(
            'position',
            new THREE.Float32BufferAttribute(lines, 3),
        );
        const pollen = new THREE.LineSegments(pollenGeometry, pollenMat);
        pollen.visible = false;
        flower.add(pollen);
        group.position.set(
            Math.sin(i * 0.49) * 0.36,
            (5.5 - i) * 1.2,
            Math.cos(i * 0.4) * 0.17,
        );
        group.rotation.y = Math.sin(i * 0.38) * 0.12;
        scene.add(group);
        items.push({ group, flower, pivots, bud, center, pollen, openness: 0 });
    }
    function update(state) {
        const interaction = Number.isInteger(state.interactionMonth)
            ? state.interactionMonth
            : -1;
        const dt = THREE.MathUtils.clamp(
            Number.isFinite(state.dt) ? state.dt : 1 / 60,
            0,
            0.05,
        );
        const blend = state.reducedMotion ? 1 : 1 - Math.exp(-7 * dt);
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            const target = i === interaction ? 1 : 0;
            item.openness += (target - item.openness) * blend;
            const opened = THREE.MathUtils.smoothstep(
                item.openness,
                0.18,
                0.82,
            );
            const closed =
                1 - THREE.MathUtils.smoothstep(item.openness, 0.25, 0.75);
            item.bud.visible = closed > 0.001;
            item.bud.scale.setScalar(Math.max(0.001, closed));
            item.center.visible = item.openness > 0.72;
            item.pollen.visible = item.openness > 0.72;
            for (const { pivot, layer } of item.pivots) {
                pivot.visible = opened > 0.001;
                pivot.scale.setScalar(Math.max(0.001, opened));
                pivot.rotation.x = (1 - item.openness) * (layer ? 1.49 : 1.23);
            }
        }
    }
    function dispose() {
        const geometries = new Set(),
            materials = new Set();
        for (const { group } of items) {
            scene.remove(group);
            group.traverse((o) => {
                if (o.geometry) geometries.add(o.geometry);
                if (o.material) materials.add(o.material);
            });
        }
        geometries.forEach((g) => g.dispose());
        materials.forEach((m) => m.dispose());
    }
    update({ interactionMonth: -1, reducedMotion: true });
    return { items, update, dispose };
}
