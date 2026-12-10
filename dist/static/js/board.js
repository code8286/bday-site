const palettes = {
    winter: ['#d397b7', '#fff3f9', '#996785'],
    dawn: ['#dfa0b9', '#ffe9ef', '#ae6e8b'],
    rose: ['#d382a7', '#fce0ee', '#985577'],
    flowers: ['#dda4c2', '#fff2f8', '#ae7593'],
    rain: ['#ca93af', '#f8e2ef', '#895f7b'],
    sunset: ['#d88ca9', '#ffdfeb', '#a65d7d'],
    sea: ['#d8a5c4', '#f4e1f0', '#956783'],
    sun: ['#e4a5b5', '#fff0f5', '#b07a91'],
    hills: ['#d6a0b6', '#faeaf0', '#9d6f81'],
    leaves: ['#d795ab', '#fce4ec', '#a26985'],
    moon: ['#bc8ca8', '#f5dbe9', '#835a76'],
    stars: ['#b587a3', '#f2d8e7', '#795470'],
};

function artwork(kind, index, seedText) {
    const [sky, haze, shadow] = palettes[kind] || palettes.dawn;
    const canvas = document.createElement('canvas');
    const width = 540;
    const height = 660;
    canvas.width = width;
    canvas.height = height;
    const paint = canvas.getContext('2d');
    let seed = [...`${seedText}-${kind}-${index}`].reduce(
        (value, character) =>
            (Math.imul(value, 31) + character.charCodeAt(0)) | 0,
        15,
    );
    const random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };

    const dip = 385 + random() * 55;
    const skyGradient = paint.createLinearGradient(0, 0, 0, height);
    skyGradient.addColorStop(0, sky);
    skyGradient.addColorStop(0.7, haze);
    skyGradient.addColorStop(1, shadow);
    paint.fillStyle = skyGradient;
    paint.fillRect(0, 0, width, height);

    const x = width * (0.24 + random() * 0.49);
    const y = height * (0.24 + random() * 0.21);
    const radius = 28 + random() * 19;
    const bloom = paint.createRadialGradient(
        x,
        y,
        radius * 0.4,
        x,
        y,
        radius * 3.8,
    );
    bloom.addColorStop(0, '#ffffffdd');
    bloom.addColorStop(0.36, '#fff1f952');
    bloom.addColorStop(1, '#fff1f900');
    paint.fillStyle = bloom;
    paint.fillRect(0, 0, width, height);
    paint.fillStyle = '#ffffffdf';
    paint.beginPath();
    paint.arc(x, y, radius, 0, 2 * Math.PI);
    paint.fill();

    for (let index = 0; index < 70; index++) {
        paint.fillStyle = random() > 0.93 ? '#ffffffbb' : '#ffffff35';
        const size = 0.5 + random() * 1.5;
        paint.fillRect(random() * width, random() * dip, size, size);
    }
    for (let layer = 0; layer < 5; layer++) {
        const baseline = dip + 48 * layer;
        const wavelength = 0.005 + random() * 0.008;
        const phase = random() * 7;
        const weight = 28 + random() * 53;
        const gradient = paint.createLinearGradient(
            0,
            baseline - 56,
            0,
            height,
        );
        gradient.addColorStop(0, layer < 2 ? sky : shadow);
        gradient.addColorStop(1, shadow);
        paint.fillStyle = gradient;
        paint.globalAlpha = 0.33 + layer * 0.14;
        paint.beginPath();
        paint.moveTo(0, height);
        for (let column = 0; column <= width; column += 3) {
            const ridge =
                Math.sin(column * wavelength + phase) +
                0.31 * Math.sin(column * wavelength * 3.4 - phase);
            paint.lineTo(column, baseline + ridge * weight);
        }
        paint.lineTo(width, height);
        paint.fill();
    }
    paint.globalAlpha = 1;

    const grain = paint.getImageData(0, 0, width, height);
    for (let offset = 0; offset < grain.data.length; offset += 4) {
        const delta = (random() - 0.5) * 18;
        grain.data[offset] += delta;
        grain.data[offset + 1] += delta;
        grain.data[offset + 2] += delta;
    }
    paint.putImageData(grain, 0, 0);
    return canvas.toDataURL('image/jpeg', 0.83);
}

function text(tag, className, value) {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = value;
    return element;
}

export function renderBoard(container, month, labels) {
    container.replaceChildren();
    const board = text('div', 'memory-board', '');
    const overflow = text('div', 'memory-overflow', '');
    for (const [index, photo] of month.photos.entries()) {
        const figure = text(
            'figure',
            index < 3
                ? `memory-photo photo-${index + 1}`
                : 'memory-photo photo-extra',
            '',
        );
        const button = text('button', 'photo-button', '');
        button.type = 'button';
        button.setAttribute(
            'aria-label',
            `${labels.inspectPhoto} ${photo.alt || photo.caption || month.label}`,
        );
        const image = document.createElement('img');
        image.alt = photo.alt || '';
        image.loading = 'lazy';
        const usePlaceholder = () => {
            image.src = artwork(photo.placeholder, index, month.slug);
        };
        if (photo.src) {
            image.addEventListener('error', usePlaceholder, { once: true });
            image.src = photo.src;
        } else {
            usePlaceholder();
        }
        button.append(image);
        figure.append(
            button,
            text('figcaption', 'photo-caption', photo.caption || ''),
        );
        (index < 3 ? board : overflow).append(figure);
        button.addEventListener('click', () => {
            const dialog = text('dialog', 'photo-dialog', '');
            dialog.setAttribute(
                'aria-label',
                photo.caption || photo.alt || labels.photo,
            );
            const close = text('button', 'dialog-close', labels.closePhoto);
            close.type = 'button';
            const large = image.cloneNode();
            large.loading = 'eager';
            dialog.append(
                close,
                large,
                text('p', 'dialog-caption', photo.caption || ''),
            );
            container.append(dialog);
            close.addEventListener('click', () => dialog.close());
            dialog.addEventListener('click', (event) => {
                if (event.target === dialog) dialog.close();
            });
            dialog.addEventListener(
                'close',
                () => {
                    dialog.remove();
                    if (!container.closest('[hidden]'))
                        button.focus({ preventScroll: true });
                },
                { once: true },
            );
            dialog.showModal();
        });
    }
    for (const [index, note] of month.notes.entries()) {
        const card = text(
            'blockquote',
            index < 2
                ? `memory-note note-${index + 1}`
                : 'memory-note note-extra',
            note,
        );
        const decoration = text('span', 'note-star', index ? '✳' : '✺');
        decoration.setAttribute('aria-hidden', 'true');
        card.prepend(decoration);
        (index < 2 ? board : overflow).append(card);
    }
    container.prepend(board);
    if (overflow.childElementCount) container.append(overflow);
}
