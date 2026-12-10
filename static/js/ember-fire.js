const clamp = (value) => Math.max(0, Math.min(1, value));
const flameHeight = 146;

function grain(seed) {
    const value = Math.sin(seed * 127.13 + 17.71) * 43758.5453;
    return value - Math.floor(value);
}

const lattice = Float32Array.from({ length: 4096 }, (_, index) => grain(index));

function noise(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const row = (iy & 63) * 64;
    const next = ((iy + 1) & 63) * 64;
    const col = ix & 63;
    const right = (ix + 1) & 63;
    const x0 = x - ix;
    const y0 = y - iy;
    const tx = x0 * x0 * (3 - 2 * x0);
    const ty = y0 * y0 * (3 - 2 * y0);
    const upper =
        lattice[row + col] + (lattice[row + right] - lattice[row + col]) * tx;
    const lower =
        lattice[next + col] +
        (lattice[next + right] - lattice[next + col]) * tx;
    return upper + (lower - upper) * ty;
}

export function createEmberFire() {
    const texture = document.createElement('canvas');
    const heat = texture.getContext('2d');
    let pixels;

    function flameField(
        paint,
        left,
        width,
        upper,
        lower,
        edge,
        burn,
        time,
        fade,
        scale,
    ) {
        if (!heat) return;
        const columns = Math.max(80, Math.min(220, Math.round(width / 2.8)));
        const rows = Math.max(20, Math.ceil((lower - upper) / 2.5));
        if (!pixels || pixels.width !== columns || pixels.height !== rows) {
            texture.width = columns;
            texture.height = rows;
            pixels = heat.createImageData(columns, rows);
        }
        const { data } = pixels;
        const base = flameHeight * scale;
        for (let column = 0; column < columns; column++) {
            const x = column / (columns - 1);
            const front = edge(x);
            const mask = clamp(x * 35) * clamp((1 - x) * 35);
            const spread = 0.09 + burn * 0.23;
            const lead = Math.exp(-(((x - 0.11 - burn * 0.39) / spread) ** 2));
            const side = Math.exp(-(((x - 0.82 + burn * 0.12) / 0.23) ** 2));
            const fuel =
                (0.13 + 0.62 * lead + 0.28 * side) *
                (0.42 + 0.58 * noise(x * 15 + 5, time * 1.3));
            for (let row = 0; row < rows; row++) {
                const offset = (row * columns + column) * 4;
                const y = upper + (row / (rows - 1)) * (lower - upper);
                const lift = (front - y) / base;
                if (lift < -0.05 || lift > 1 || !mask) {
                    data[offset + 3] = 0;
                    continue;
                }
                const altitude = Math.max(0, lift);
                const coil = noise(
                    x * 9.5 + altitude * 4,
                    altitude * 3 - time * 2.1,
                );
                const warp = x * 20 + (coil - 0.5) * (0.7 + altitude * 6.5);
                const grain =
                    0.7 * noise(warp, altitude * 6.2 - time * 3.5) +
                    0.3 * noise(warp * 1.9, altitude * 13 - time * 6.2);
                const gaps = noise(warp * 1.5 - 6, altitude * 7 - time * 2.5);
                const filament =
                    fuel +
                    (grain - 0.47) * 0.88 -
                    altitude * (0.7 + 0.37 * gaps);
                const alpha =
                    clamp(filament * 3.25) *
                    clamp((lift + 0.05) * 26) *
                    clamp((1 - altitude) * 4) *
                    mask *
                    fade;
                const hot = clamp(filament * 1.18 + 0.15 * (1 - altitude));
                data[offset] = 207 + hot * 48;
                data[offset + 1] = 46 + hot * 188;
                data[offset + 2] = 10 + hot ** 3 * 169;
                data[offset + 3] = alpha * 233;
            }
        }
        heat.putImageData(pixels, 0, 0);
        paint.drawImage(texture, left, upper, width, lower - upper);
    }

    function render(paint, { left, width, edge, burn, time, reducedMotion }) {
        if (burn <= 0 || burn >= 1) return;
        const fade = clamp(burn * 20) * clamp((1 - burn) * 16);
        const scale = Math.max(0.63, Math.min(1.25, width / 500));
        const steps = 64;
        let lowest = -Infinity;
        let highest = Infinity;
        const front = [];
        for (let index = 0; index <= steps; index++) {
            const line = edge(index / steps);
            front.push(line);
            lowest = Math.max(lowest, line);
            highest = Math.min(highest, line);
        }

        paint.save();
        paint.beginPath();
        for (const [index, y] of front.entries()) {
            paint.lineTo(left + (width * index) / steps, y);
        }
        for (let index = steps; index >= 0; index--) {
            const crust =
                (4 + grain(index + 121) * 9 + 9 * (1 - index / steps)) *
                scale *
                fade;
            paint.lineTo(left + (width * index) / steps, front[index] - crust);
        }
        paint.closePath();
        paint.fillStyle = '#211816';
        paint.globalAlpha = fade * 0.94;
        paint.fill();

        for (let index = 0; index < 126; index++) {
            const x = grain(index + 200);
            const y = edge(x) - grain(index + 601) ** 2 * 21 * scale * fade;
            const value = grain(index + 51);
            paint.fillStyle = value > 0.73 ? '#8b5640' : '#322523';
            paint.globalAlpha = fade * (0.2 + value * 0.62);
            paint.fillRect(
                left + x * width,
                y,
                (0.5 + value * 3.8) * scale,
                (0.45 + value * 1.6) * scale,
            );
        }

        paint.beginPath();
        for (const [index, y] of front.entries()) {
            paint.lineTo(left + (width * index) / steps, y);
        }
        paint.strokeStyle = '#ffa34c';
        paint.shadowColor = '#f67a29';
        paint.shadowBlur = 13 * scale;
        paint.globalAlpha = 0.68 * fade;
        paint.lineWidth = 1.8 * scale;
        paint.stroke();
        paint.shadowBlur = 0;

        if (!reducedMotion) {
            for (let index = 0; index < 11; index++) {
                const age =
                    (time * (0.085 + grain(index + 21) * 0.05) +
                        grain(index + 342)) %
                    1;
                const x = 0.03 + grain(index + 89) * 0.91;
                const px =
                    left +
                    width * x +
                    Math.sin(time * 0.7 + index) * age * 25 * scale;
                const py = edge(x) - (26 + 115 * age) * scale;
                const radius = (9 + age * 37) * scale;
                const fog = paint.createRadialGradient(
                    px,
                    py,
                    0,
                    px,
                    py,
                    radius,
                );
                fog.addColorStop(0, '#382a2a');
                fog.addColorStop(1, '#382a2a00');
                paint.globalAlpha =
                    fade * Math.sin(Math.PI * age) * (1 - age) * 0.27;
                paint.fillStyle = fog;
                paint.fillRect(
                    px - radius,
                    py - radius,
                    radius * 2,
                    radius * 2,
                );
            }
        }

        paint.globalAlpha = 1;
        flameField(
            paint,
            left,
            width,
            highest - flameHeight * scale,
            lowest + 6 * scale,
            edge,
            burn,
            reducedMotion ? 0 : time,
            fade,
            scale,
        );

        if (!reducedMotion) {
            for (let index = 0; index < 32; index++) {
                const age =
                    (time * (0.37 + grain(index + 14) * 0.32) +
                        grain(index + 261)) %
                    1;
                const x = grain(index + 19);
                const rise = (37 + grain(index + 11) * 113) * age * scale;
                const bend = (grain(index + 63) - 0.46) * 60;
                const px = left + width * x + age ** 1.4 * bend;
                const py = edge(x) - rise;
                const spark =
                    (0.48 + grain(index + 43) * 1.12) * (1 - age * 0.7) * scale;
                paint.globalAlpha =
                    fade *
                    Math.sin(Math.PI * age) *
                    (1 - age) *
                    (0.6 + grain(index + 90) * 0.4);
                paint.fillStyle = index % 4 ? '#fe8f42' : '#ffdfa0';
                paint.shadowBlur = spark * 3;
                paint.shadowColor = '#ff7e13';
                paint.beginPath();
                paint.ellipse(
                    px,
                    py,
                    spark * 0.7,
                    spark * (1.3 + age),
                    bend / 70,
                    0,
                    Math.PI * 2,
                );
                paint.fill();
            }
        }
        paint.restore();
    }

    return { render };
}
