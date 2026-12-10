import { createEmberFire } from './ember-fire.js';

const clamp = (value) => Math.max(0, Math.min(1, value));

function grain(seed) {
    const value = Math.sin(seed * 127.13 + 17.71) * 43758.5453;
    return value - Math.floor(value);
}

function burnEdge(x, burn) {
    // Each column loses material monotonically with playback. The left side
    // catches first, while paper fiber and folds give other columns uneven lag.
    const wave = 0.5 + 0.5 * Math.sin(10.8 * x + 0.4 * Math.sin(23 * x));
    const tooth = grain(Math.round(x * 64) + 91);
    const lag = 0.06 * x + 0.027 * wave + 0.012 * tooth;
    return clamp(1 - burn + Math.sin(Math.PI * burn) * lag);
}

function paperClip(reveal, burn) {
    if (reveal <= 0 || burn >= 1) return 'inset(0 0 100% 0)';
    const contour = [];
    for (let index = 0; index <= 20; index++) {
        const depth = 0.15 + grain(index + 81) * 1.1;
        contour.push(
            `${index * 5}% ${Math.min(reveal * 100, depth).toFixed(3)}%`,
        );
    }
    const right = Math.min(reveal, burnEdge(1, burn));
    for (let index = 1; index < 15; index++) {
        const y = index / 15;
        if (y >= right) break;
        contour.push(
            `${(99 - 1.5 * grain(index + 4)).toFixed(3)}% ${y * 100}%`,
        );
    }
    for (let index = 64; index >= 0; index--) {
        const x = index / 64;
        const y = Math.min(reveal, burnEdge(x, burn));
        contour.push(`${(1 + x * 98).toFixed(3)}% ${(y * 100).toFixed(3)}%`);
    }
    const left = Math.min(reveal, burnEdge(0, burn));
    for (let index = 14; index > 0; index--) {
        const y = index / 15;
        if (y >= left) continue;
        contour.push(
            `${(0.3 + 1.4 * grain(index + 38)).toFixed(3)}% ${y * 100}%`,
        );
    }
    return `polygon(${contour.join(',')})`;
}

export function createFinale(stage, parchment, canvas) {
    const paint = canvas.getContext('2d');
    const fire = createEmberFire();
    let width = 0;
    let height = 0;
    let ratio = 0;
    let lastReveal;
    let lastBurn;

    function clear() {
        paint?.clearRect(0, 0, width, height);
    }

    function fit(bounds) {
        const nextWidth = Math.round(bounds.width);
        const nextHeight = Math.round(bounds.height);
        const nextRatio = Math.min(window.devicePixelRatio || 1, 1.5);
        if (nextWidth === width && nextHeight === height && nextRatio === ratio)
            return;
        width = nextWidth;
        height = nextHeight;
        ratio = nextRatio;
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        paint.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function render(reveal, progress, time, reducedMotion, burning) {
        const stageBounds = stage.getBoundingClientRect();
        const paperBounds = parchment.getBoundingClientRect();
        const top = parchment.offsetTop;
        const deploy = clamp(reveal / 0.12);
        const exposed = clamp((reveal - 0.12) / 0.88);
        const burn = clamp(progress);
        const travel = clamp(1 - deploy);
        const rollOffset =
            Math.max(0, stageBounds.height - top - 68) *
            (travel ** 2 * (3 - 2 * travel));
        const radius = Math.sqrt(
            5.5 ** 2 + (21 ** 2 - 5.5 ** 2) * (1 - exposed),
        );

        stage.style.setProperty(
            '--roll-y',
            `${top + rollOffset + paperBounds.height * exposed}px`,
        );
        stage.style.setProperty('--roll-size', `${radius * 2}px`);
        stage.style.setProperty('--roll-tilt', `${-1.5 * travel}deg`);
        stage.style.setProperty(
            '--roll-grain',
            `${-(paperBounds.height * exposed) % 120}px`,
        );
        stage.style.setProperty(
            '--end-darkness',
            `${clamp((burn - 0.64) / 0.36)}`,
        );
        stage.style.setProperty('--fire-shadow', `${clamp(burn * 4) * 0.38}`);
        if (exposed !== lastReveal || burn !== lastBurn) {
            parchment.style.setProperty('--reveal', `${100 * exposed}%`);
            parchment.style.setProperty('--burn', `${100 * burn}%`);
            parchment.style.setProperty(
                '--paper-clip',
                paperClip(exposed, burn),
            );
            lastReveal = exposed;
            lastBurn = burn;
        }
        if (!paint) return;
        fit(stageBounds);
        clear();
        if (burning && burn > 0 && burn < 1) {
            fire.render(paint, {
                left:
                    paperBounds.left -
                    stageBounds.left +
                    paperBounds.width * 0.01,
                width: paperBounds.width * 0.98,
                edge: (x) => top + paperBounds.height * burnEdge(x, burn),
                burn,
                time,
                reducedMotion,
            });
        }
    }

    return { render, clear };
}
