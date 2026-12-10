import * as THREE from '../vendor/three.module.min.js';
import { createFloralSpine } from './floral-spine.js';
import { createSpatialAtmosphere } from './spine-atmosphere.js';
import { createSpineRibbon, positionSpineCamera } from './spine-spiral.js';

/** A locally rendered physical-glass sculpture. Its semantic controls live in HTML. */
export function createGlass(baseCanvas) {
    let canvas, renderer;
    try {
        canvas = document.createElement('canvas');
        canvas.setAttribute('aria-hidden', 'true');
        Object.assign(canvas.style, {
            position: 'fixed',
            inset: '0',
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            display: 'none',
            zIndex: getComputedStyle(baseCanvas).zIndex,
        });
        baseCanvas.insertAdjacentElement('afterend', canvas);
        renderer = new THREE.WebGLRenderer({
            canvas,
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance',
        });
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 0.95;
        const scene = new THREE.Scene();
        scene.background = new THREE.Color('#16101b');
        const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
        const ambient = new THREE.AmbientLight(0xc2adc7, 0.7);
        scene.add(ambient);
        const key = new THREE.DirectionalLight(0xfff6fa, 2.15);
        key.position.set(-4, 8, 8);
        scene.add(key);
        const warm = new THREE.PointLight(0xd69cbd, 18, 30);
        warm.position.set(4, 1, 4);
        scene.add(warm);
        // A self-contained painted environment supplies bright and dark features for refraction.
        const env = document.createElement('canvas');
        env.width = 1024;
        env.height = 512;
        const ctx = env.getContext('2d');
        const grad = ctx.createLinearGradient(0, 0, 0, 512);
        grad.addColorStop(0, '#eee5ef');
        grad.addColorStop(0.32, '#857687');
        grad.addColorStop(0.53, '#302735');
        grad.addColorStop(0.8, '#99869a');
        grad.addColorStop(1, '#261c2b');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 1024, 512);
        for (const [x, w, color] of [
            [96, 34, '#ffffff'],
            [205, 90, '#efb3cc'],
            [450, 24, '#ffffff'],
            [670, 70, '#fff0f7'],
            [840, 20, '#dc91b3'],
        ]) {
            const g = ctx.createLinearGradient(x, 0, x + w, 0);
            g.addColorStop(0, '#39303f');
            g.addColorStop(0.5, color);
            g.addColorStop(1, '#39303f');
            ctx.fillStyle = g;
            ctx.fillRect(x, 30, w, 400);
        }
        const environment = new THREE.CanvasTexture(env);
        environment.mapping = THREE.EquirectangularReflectionMapping;
        environment.colorSpace = THREE.SRGBColorSpace;
        scene.environment = environment;
        const sculpture = createFloralSpine(scene);
        const items = sculpture.items;
        const ribbon = createSpineRibbon(scene);
        const atmosphere = createSpatialAtmosphere(scene);
        // Composite restrained highlight bloom in linear HDR when supported.
        // The final pass applies ACES tone mapping and sRGB output once.
        let bloomTarget = null,
            bloomScene = null,
            bloomCamera = null,
            bloomMaterial = null,
            bloomQuad = null;
        if (
            renderer.capabilities.isWebGL2 &&
            renderer.extensions.has('EXT_color_buffer_float')
        ) {
            bloomTarget = new THREE.WebGLRenderTarget(1, 1, {
                type: THREE.HalfFloatType,
                depthBuffer: true,
            });
            bloomMaterial = new THREE.ShaderMaterial({
                uniforms: {
                    image: { value: bloomTarget.texture },
                    texel: { value: new THREE.Vector2(1, 1) },
                },
                vertexShader: `varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.0,1.0);}`,
                fragmentShader: `
                    uniform sampler2D image; uniform vec2 texel; varying vec2 vUv;
                    vec3 highlight(vec2 p){vec3 c=texture2D(image,p).rgb; return c*smoothstep(0.8,1.8,max(max(c.r,c.g),c.b));}
                    void main(){
                        vec3 base=texture2D(image,vUv).rgb;
                        vec2 d=texel*3.0;
                        vec3 glow=(highlight(vUv+vec2(d.x,0.0))+highlight(vUv-vec2(d.x,0.0))
                            +highlight(vUv+vec2(0.0,d.y))+highlight(vUv-vec2(0.0,d.y))
                            +highlight(vUv+d)+highlight(vUv-d)
                            +highlight(vUv+vec2(d.x,-d.y))+highlight(vUv+vec2(-d.x,d.y)))*0.125;
                        gl_FragColor=vec4(base+glow*0.14,1.0);
                        #include <tonemapping_fragment>
                        #include <colorspace_fragment>
                    }`,
                depthTest: false,
                depthWrite: false,
                toneMapped: true,
            });
            bloomScene = new THREE.Scene();
            bloomCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
            bloomQuad = new THREE.Mesh(
                new THREE.PlaneGeometry(2, 2),
                bloomMaterial,
            );
            bloomScene.add(bloomQuad);
        }
        const projected = new THREE.Vector3();
        const target = new THREE.Vector3();
        let dead = false;
        let viewportWidth = 0,
            viewportHeight = 0;
        canvas.addEventListener('webglcontextlost', () => {
            dead = true;
        });
        return {
            render(state) {
                if (dead || renderer.getContext().isContextLost()) {
                    canvas.style.display = 'none';
                    return null;
                }
                const show = state.view === 'hub';
                canvas.style.display = show ? 'block' : 'none';
                if (!show) return [];
                const width = innerWidth,
                    height = innerHeight;
                if (width !== viewportWidth || height !== viewportHeight) {
                    viewportWidth = width;
                    viewportHeight = height;
                    renderer.setSize(width, height, false);
                    camera.aspect = width / height;
                    camera.fov = width < 650 ? 47 : 36;
                    camera.updateProjectionMatrix();
                    if (bloomTarget) {
                        const size = renderer.getDrawingBufferSize(
                            new THREE.Vector2(),
                        );
                        bloomTarget.setSize(size.x, size.y);
                        bloomMaterial.uniforms.texel.value.set(
                            1 / size.x,
                            1 / size.y,
                        );
                    }
                }
                const { scroll, zoom, activeMonth } = state;
                sculpture.update(state);
                ribbon.update(state);
                target.set(0, THREE.MathUtils.lerp(5.5, -5.5, scroll), 0);
                if (zoom > 0) {
                    target.lerp(
                        items[activeMonth].flower.getWorldPosition(projected),
                        zoom,
                    );
                }
                positionSpineCamera(camera, target, state, width < 650);
                atmosphere.update(camera, state, target.y);
                if (bloomTarget) {
                    renderer.setRenderTarget(bloomTarget);
                    renderer.render(scene, camera);
                    renderer.setRenderTarget(null);
                    renderer.render(bloomScene, bloomCamera);
                } else {
                    renderer.render(scene, camera);
                }
                return items.map(({ flower }) => {
                    flower
                        .getWorldPosition(projected)
                        .applyMatrix4(camera.matrixWorldInverse);
                    const depth = projected.z + 10;
                    projected.applyMatrix4(camera.projectionMatrix);
                    const x = (projected.x * 0.5 + 0.5) * width,
                        yy = (-projected.y * 0.5 + 0.5) * height;
                    return {
                        x,
                        y: yy,
                        visible:
                            projected.z < 1 &&
                            projected.z > -1 &&
                            x > 30 &&
                            x < width - 30 &&
                            yy > 24 &&
                            yy < height - 24,
                        depth,
                    };
                });
            },
            dispose() {
                if (bloomTarget) {
                    bloomTarget.dispose();
                    bloomMaterial.dispose();
                    bloomQuad.geometry.dispose();
                }
                sculpture.dispose();
                ribbon.dispose();
                atmosphere.dispose();
                environment.dispose();
                renderer.dispose();
                canvas.remove();
            },
        };
    } catch (error) {
        console.warn(
            'Physical glass unavailable; using shader fallback.',
            error,
        );
        if (renderer) renderer.dispose();
        if (canvas) canvas.remove();
        return null;
    }
}
