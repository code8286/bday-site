import * as THREE from '../vendor/three.module.min.js';

const { lerp, smoothstep } = THREE.MathUtils;
const turn = Math.PI * 2;

export function createSpineRibbon(scene) {
    const positions = [];
    const colors = [];
    const indices = [];
    const steps = 240;
    const center = new THREE.Vector3();
    const tangent = new THREE.Vector3();
    const radial = new THREE.Vector3();
    const cross = new THREE.Vector3();
    const edge = new THREE.Vector3();
    const next = new THREE.Vector3();
    const rose = new THREE.Color('#a8688e');
    const pearl = new THREE.Color('#ffdeef');
    const color = new THREE.Color();

    function point(t, vector) {
        const angle = turn * (2.04 * t + 0.16) + 0.18 * Math.sin(turn * t);
        const radius =
            1.95 + 0.52 * Math.sin(Math.PI * t) + 0.22 * Math.sin(turn * 2 * t);
        return vector.set(
            Math.cos(angle) * radius,
            8.1 - t * 16.2,
            Math.sin(angle) * radius,
        );
    }

    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        point(t, center);
        tangent.subVectors(point(t + 0.001, next), center).normalize();
        radial.set(center.x, 0, center.z).normalize();
        cross.crossVectors(tangent, radial).normalize();
        const twist = 0.24 + 0.69 * Math.sin(turn * 1.6 * t);
        cross.applyAxisAngle(tangent, twist);
        const taper = smoothstep(t, 0, 0.12) * (1 - smoothstep(t, 0.89, 1));
        const width =
            0.006 + taper * (0.073 + 0.055 * Math.sin(turn * 1.84 * t) ** 2);
        for (const side of [-1, 0, 1]) {
            edge.copy(center).addScaledVector(cross, width * side);
            if (side === 0) edge.addScaledVector(radial, width * 0.16);
            positions.push(edge.x, edge.y, edge.z);
            const highlight =
                (side === -1 ? 0.6 : 0.26) + 0.22 * Math.sin(turn * t) ** 2;
            color.copy(rose).lerp(pearl, highlight);
            colors.push(color.r, color.g, color.b);
        }
        if (i < steps) {
            const a = i * 3;
            indices.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
            indices.push(a + 1, a + 4, a + 2, a + 2, a + 4, a + 5);
        }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(positions, 3),
    );
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const material = new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        metalness: 0.32,
        roughness: 0.23,
        clearcoat: 1,
        clearcoatRoughness: 0.1,
        emissive: '#381327',
        emissiveIntensity: 0.28,
        side: THREE.DoubleSide,
    });
    const ribbon = new THREE.Mesh(geometry, material);
    scene.add(ribbon);
    return {
        update({ scroll, time, travelVelocity, reducedMotion }) {
            ribbon.rotation.y = reducedMotion
                ? 0
                : 0.8 * scroll +
                  0.19 * Math.sin(time * 0.32) -
                  0.17 * travelVelocity;
        },
        dispose() {
            ribbon.removeFromParent();
            geometry.dispose();
            material.dispose();
        },
    };
}

export function positionSpineCamera(camera, target, state, narrow) {
    const { scroll, zoom, pointer, travelVelocity, reducedMotion } = state;
    const phase = turn * scroll;
    const motion = reducedMotion ? 0 : 1;
    const arc =
        0.88 * Math.sin(phase * 1.1 - 0.34) + 0.2 * Math.sin(phase * 2.1);
    const lean =
        motion * (arc + travelVelocity * 0.12 + (pointer.x - 0.5) * 0.14);
    const approach =
        Math.sin(Math.PI * zoom) * (0.08 + 0.34 * Math.tanh(arc * 3));
    const azimuth = lerp(lean, 0, zoom) + motion * approach;
    const baseDistance = narrow ? 11.2 : 9.4;
    const dolly =
        motion *
        (0.64 * Math.cos(phase * 1.55) + 0.27 * Math.abs(travelVelocity));
    const radius = lerp(baseDistance + dolly, narrow ? 5.7 : 5.2, zoom);
    const rise =
        motion *
        (0.69 * Math.sin(phase * 1.16) -
            0.31 * travelVelocity -
            (pointer.y - 0.5) * 0.5) *
        (1 - zoom);
    camera.position.set(
        target.x + Math.sin(azimuth) * radius,
        target.y + rise,
        target.z + Math.cos(azimuth) * radius,
    );
    camera.lookAt(target);
    camera.rotateZ(
        motion *
            (0.077 * Math.sin(phase * 1.1) - travelVelocity * 0.041) *
            (1 - zoom),
    );
    camera.updateMatrixWorld();
}
