import { siteContent as content } from './content-config.js';
import { createGraphics } from './graphics.js';
import { createAudioManager } from './audio.js';
import { createFinale } from './finale.js';
import { renderBoard } from './board.js';
import { createSpineAtmosphere } from './spine-atmosphere.js';

const byId = (id) => document.getElementById(id);
const clamp = (value) => Math.max(0, Math.min(1, value));
const lastMonth = content.months.length - 1;
const holdDuration = 3000;
const hubTravel = 0.94;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const root = byId('app');
const sections = Object.fromEntries(
    [...root.querySelectorAll('[data-view]')].map((node) => [
        node.dataset.view,
        node,
    ]),
);
const holdButton = byId('hold-button');
const muteButton = byId('mute-button');
const hubScroll = byId('hub-scroll');
const monthNavigation = byId('month-nodes');
const exitButton = byId('exit-button');
const finaleScroll = byId('finale-scroll');
const veil = byId('transition-veil');
const graphics = createGraphics(byId('scene-canvas'));
const atmosphereCanvas = byId('spine-atmosphere');
let spineAtmosphere;
const audio = createAudioManager();
const finale = createFinale(
    byId('finale-stage'),
    byId('parchment'),
    byId('fire-canvas'),
);

let current;
let transition;
let hold;
let holdProgress = 0;
let hubPosition = 0;
let visibleTravel = 0;
let travelVelocity = 0;
let hovered = -1;
let focused = -1;
let pressedMonth = -1;
let touchPress = null;
let suppressTouchClick = false;
let openingMonth = -1;
let lastOpened = -1;
let muted = false;
let burning = false;
let burnAttempt = 0;
let retryBurnAudio = false;
let ended = false;
let frameId;
let previousTime = performance.now();
const startTime = previousTime;
const pointer = { x: 0.5, y: 0.5, vx: 0, vy: 0 };
let pointerTime = 0;

function setText(id, value) {
    byId(id).textContent = value;
}

function setHeading(id, value) {
    const lines = value.split(/<br\s*\/?\s*>/i);
    const heading = byId(id);
    heading.replaceChildren();
    for (const [index, line] of lines.entries()) {
        if (index) heading.append(document.createElement('br'));
        heading.append(line);
    }
    heading.tabIndex = -1;
}

document.title = content.title;
document.querySelector('meta[name="description"]').content =
    content.description;
setHeading('entry-heading', content.entry.heading);
setHeading('hub-heading', content.hub.heading);
setHeading('finale-heading', content.finale.heading);
setText('entry-body', content.entry.body);
setText('hold-label', content.entry.holdLabel);
setText('hold-hint', content.entry.holdHint);
setText('hub-body', content.hub.body);
setText('finale-hint', content.finale.hint);
setText('exit-label', content.hub.exitLabel);
setText('return-label', content.labels.returnToSpine);
monthNavigation.setAttribute('aria-label', content.labels.monthNavigation);
monthNavigation.setAttribute('role', 'group');
for (const element of document.querySelectorAll('[data-copy]')) {
    const value = content.copy?.[element.dataset.copy];
    if (typeof value === 'string') element.textContent = value;
}
hubScroll.setAttribute('aria-label', content.labels.hubScroll);
finaleScroll.setAttribute('aria-label', content.labels.finaleScroll);
const letter = byId('letter-text').parentElement;
letter.setAttribute('aria-label', content.labels.letterScroll);
for (const line of content.finale.letter) {
    const paragraph = document.createElement('p');
    paragraph.textContent = line;
    byId('letter-text').append(paragraph);
}

const monthButtons = content.months.map((month, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'month-node';
    button.dataset.monthIndex = String(index);
    const name = document.createElement('span');
    name.className = 'month-name';
    name.textContent = month.label;
    button.append(name);
    button.addEventListener('pointerleave', () => {
        if (hovered === index) hovered = -1;
    });
    button.addEventListener('pointerdown', (event) => {
        if (event.pointerType !== 'touch') {
            suppressTouchClick = false;
            return;
        }
        if (!event.isPrimary) return;
        suppressTouchClick = false;
        touchPress = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
        };
        pressedMonth = index;
    });
    button.addEventListener('focus', () => {
        if (button.matches(':focus-visible')) focused = index;
    });
    button.addEventListener('blur', () => {
        if (focused === index) focused = -1;
    });
    button.addEventListener('click', (event) => {
        if (transition || current.view !== 'hub') return;
        if (event.detail !== 0 && suppressTouchClick) {
            suppressTouchClick = false;
            return;
        }
        lastOpened = index;
        openingMonth = index;
        go({ view: 'month', index }, { fromHub: true });
    });
    monthNavigation.append(button);
    return button;
});

function readRoute() {
    const path = location.pathname.replace(/\/$/, '') || '/';
    if (path === '/spine') return { view: 'hub' };
    if (path === '/farewell') return { view: 'finale' };
    const index = content.months.findIndex(
        (month) => path === `/month/${month.slug}`,
    );
    if (index >= 0) return { view: 'month', index };
    return { view: 'entry' };
}

function urlFor(route) {
    if (route.view === 'hub') return '/spine';
    if (route.view === 'month')
        return `/month/${content.months[route.index].slug}`;
    if (route.view === 'finale') return '/farewell';
    return '/';
}

function sceneAudio(route) {
    if (route.view === 'month') {
        return {
            key: content.months[route.index].slug,
            path: content.months[route.index].audio,
            preset: route.index,
        };
    }
    if (route.view === 'finale') {
        return {
            key: 'finale',
            path: content.finale.audio || content.audio.farewell,
            preset: 8,
            finale: true,
        };
    }
    return {
        key: route.view,
        path: content.audio[route.view],
        preset: route.view === 'entry' ? -4 : -1,
    };
}

function scrollRange(scroll) {
    return Math.max(0, scroll.scrollHeight - scroll.clientHeight);
}

function scrollFraction(scroll) {
    const range = scrollRange(scroll);
    return range > 0 ? clamp(scroll.scrollTop / range) : 0;
}

function applyView(route, focus = true) {
    const previous = current;
    current = route;
    if (previous?.view === 'finale') {
        burnAttempt++;
        burning = false;
        retryBurnAudio = false;
        audio.resetFinale();
        finale.clear();
    }
    for (const [view, section] of Object.entries(sections)) {
        section.hidden = view !== route.view;
        section.inert = section.hidden;
    }
    if (previous?.view === 'month')
        byId('board-content').querySelector('dialog[open]')?.close();
    root.dataset.view = route.view;
    document.body.dataset.scene = route.view;
    hovered = -1;
    focused = -1;
    pressedMonth = -1;
    touchPress = null;
    if (route.view === 'entry' && focus)
        holdButton.focus({ preventScroll: true });
    if (route.view === 'hub') {
        if (previous?.view === 'month' && lastOpened === -1)
            hubPosition = (previous.index / lastMonth) * hubTravel;
        hubScroll.scrollTop = hubPosition * scrollRange(hubScroll);
        visibleTravel = clamp(hubPosition / hubTravel);
        travelVelocity = 0;
        updateHubScroll();
        if (focus) {
            const target =
                previous?.view === 'month' &&
                monthButtons[previous.index]?.tabIndex === 0
                    ? monthButtons[previous.index]
                    : hubScroll;
            target.focus({ preventScroll: true });
        }
    }
    if (route.view === 'month') {
        const month = content.months[route.index];
        setHeading('board-heading', month.heading);
        setText('board-intro', month.intro);
        renderBoard(byId('board-content'), month, content.labels);
        byId('month-scroll').scrollTop = 0;
        if (focus) byId('board-heading').focus({ preventScroll: true });
    }
    if (route.view === 'finale') {
        burning = false;
        retryBurnAudio = false;
        sections.finale.removeAttribute('data-burning');
        sections.finale.removeAttribute('data-audio-blocked');
        sections.finale.removeAttribute('data-scrolled');
        setText('finale-status', '');
        finaleScroll.scrollTop = 0;
        finale.render(0, 0, 0, motion.matches, false);
        if (focus) finaleScroll.focus({ preventScroll: true });
    }
    audio.ambient(sceneAudio(route));
}

function go(route, pushState) {
    if (
        ended ||
        (transition && pushState) ||
        (current.view === route.view &&
            current.index === route.index &&
            !transition)
    )
        return;
    cancelHold();
    const commit = () => {
        if (pushState) history.pushState(pushState, '', urlFor(route));
        applyView(route);
    };
    if (motion.matches) {
        transition = null;
        veil.style.opacity = '0';
        commit();
        openingMonth = -1;
        return;
    }
    transition = { start: performance.now(), commit, switched: false };
}

function updateMute() {
    muteButton.setAttribute(
        'aria-label',
        muted ? content.labels.unmute : content.labels.mute,
    );
    muteButton.setAttribute('aria-pressed', String(muted));
    setText('mute-icon', muted ? '◖×' : '◖))');
}

muteButton.addEventListener('click', () => {
    muted = !muted;
    updateMute();
    audio.setMuted(muted);
    unlockAudio();
});
updateMute();

function beginHold(key) {
    if (hold || transition || current.view !== 'entry') return;
    audio.unlock();
    hold = { key, start: performance.now() };
    holdButton.setAttribute('data-holding', '');
    if (!motion.matches) navigator.vibrate?.(16);
}

function cancelHold(key) {
    if (!hold || (key !== undefined && key !== hold.key)) return;
    hold = null;
    holdButton.removeAttribute('data-holding');
}

holdButton.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    holdButton.setPointerCapture(event.pointerId);
    beginHold(event.pointerId);
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    holdButton.addEventListener(type, (event) => cancelHold(event.pointerId));
}
for (const type of ['keydown', 'keyup']) {
    holdButton.addEventListener(type, (event) => {
        if (event.key !== ' ' && event.key !== 'Enter') return;
        event.preventDefault();
        if (type === 'keydown' && !event.repeat) beginHold(event.key);
        if (type === 'keyup') cancelHold(event.key);
    });
}
holdButton.addEventListener('blur', () => cancelHold());
window.addEventListener('blur', () => cancelHold());
document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelHold();
});

window.addEventListener(
    'pointermove',
    (event) => {
        if (!event.isPrimary) return;
        if (
            touchPress &&
            event.pointerId === touchPress.id &&
            Math.hypot(
                event.clientX - touchPress.x,
                event.clientY - touchPress.y,
            ) > 10
        ) {
            pressedMonth = -1;
            suppressTouchClick = true;
        }
        if (
            event.pointerType !== 'touch' &&
            current?.view === 'hub' &&
            (event.movementX || event.movementY)
        ) {
            const button = event.target.closest?.('.month-node');
            hovered = button ? Number(button.dataset.monthIndex) : -1;
        }
        const x = clamp(event.clientX / window.innerWidth);
        const y = clamp(event.clientY / window.innerHeight);
        const seconds = Math.max(0.008, (event.timeStamp - pointerTime) / 1000);
        pointer.vx =
            0.45 * pointer.vx +
            0.55 * Math.max(-3, Math.min(3, (x - pointer.x) / seconds));
        pointer.vy =
            0.45 * pointer.vy +
            0.55 * Math.max(-3, Math.min(3, (y - pointer.y) / seconds));
        pointer.x = x;
        pointer.y = y;
        pointerTime = event.timeStamp;
    },
    { passive: true },
);
for (const type of ['pointerup', 'pointercancel']) {
    window.addEventListener(
        type,
        (event) => {
            if (touchPress?.id !== event.pointerId) return;
            if (type === 'pointercancel') suppressTouchClick = true;
            touchPress = null;
            pressedMonth = -1;
        },
        { passive: true },
    );
}
for (const event of ['pointerdown', 'pointerup', 'keydown']) {
    document.addEventListener(
        event,
        (gesture) => {
            if (!gesture.target.closest?.('#mute-button')) unlockAudio();
        },
        { capture: true, passive: true },
    );
}

function updateHubScroll() {
    if (current.view !== 'hub') return;
    hovered = -1;
    hubPosition = scrollFraction(hubScroll);
    hubScroll.style.setProperty(
        '--hub-intro-opacity',
        1 - clamp(hubPosition / 0.055),
    );
    const bottom =
        scrollRange(hubScroll) > 0 &&
        hubScroll.scrollTop >= scrollRange(hubScroll) - 2;
    if (bottom && exitButton.hidden) {
        exitButton.hidden = false;
        if (!motion.matches)
            exitButton.animate(
                [
                    { opacity: 0, translate: '0 8px' },
                    { opacity: 1, translate: '0 0' },
                ],
                500,
            );
    } else if (!bottom) {
        exitButton.hidden = true;
    }
}

hubScroll.addEventListener('scroll', updateHubScroll, { passive: true });
hubScroll.addEventListener('keydown', (event) => {
    const step = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[
        event.key
    ];
    if (
        !step ||
        event.altKey ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey
    )
        return;
    event.preventDefault();
    const active = Math.round(clamp(hubPosition / hubTravel) * lastMonth);
    const atLast = active === lastMonth && step === 1;
    const index = Math.max(0, Math.min(lastMonth, active + step));
    hubScroll.scrollTop =
        (atLast ? 1 : (index / lastMonth) * hubTravel) * scrollRange(hubScroll);
    updateHubScroll();
    if (atLast) exitButton.focus({ preventScroll: true });
    else hubScroll.focus({ preventScroll: true });
});
exitButton.addEventListener('click', () => go({ view: 'finale' }, {}));
byId('return-button').addEventListener('click', () => {
    if (transition) return;
    if (history.state?.fromHub) history.back();
    else go({ view: 'hub' }, {});
});

function updateNodes(anchors, selected) {
    sections.hub.toggleAttribute('data-fallback', anchors === null);
    if (
        byId('hub-active-month').textContent !== content.months[selected].label
    ) {
        setText('hub-active-month', content.months[selected].label);
    }
    const width = hubScroll.clientWidth;
    for (const [index, button] of monthButtons.entries()) {
        const anchor = anchors?.[index];
        const visible = !anchors || (anchor?.visible ?? false);
        const active = index === selected;
        if (anchor) {
            button.style.setProperty('--node-x', `${anchor.x}px`);
            button.style.setProperty('--node-y', `${anchor.y}px`);
            const labelOnLeft =
                anchor.x > width - 142 ||
                (anchor.x >= 142 && anchor.x < width * 0.52);
            button.dataset.labelSide = labelOnLeft ? 'left' : 'right';
            button.style.zIndex = String(
                active ? 30 : Math.round(15 + (anchor.depth || 0)),
            );
        }
        button.dataset.active = String(active);
        button.dataset.visible = String(visible);
        button.tabIndex = visible ? 0 : -1;
        if (!visible && document.activeElement === button) {
            hubScroll.focus({ preventScroll: true });
        }
        if (visible) button.removeAttribute('aria-hidden');
        else button.setAttribute('aria-hidden', 'true');
    }
}

function enterBlack() {
    if (ended || transition || !burning || current.view !== 'finale') return;
    ended = true;
    cancelAnimationFrame(frameId);
    finale.clear();
    root.inert = true;
    document.documentElement.style.background = '#000000';
    document.body.setAttribute('data-ended', '');
}

function startBurn() {
    if (current.view !== 'finale' || transition || burning) return;
    burning = true;
    sections.finale.setAttribute('data-burning', '');
    startBurnAudio();
}

function unlockAudio() {
    audio.unlock();
    if (retryBurnAudio && burning && current.view === 'finale')
        startBurnAudio();
}

function startBurnAudio() {
    retryBurnAudio = false;
    const attempt = ++burnAttempt;
    sections.finale.removeAttribute('data-audio-blocked');
    setText('finale-status', content.labels.finalePlaying);
    void audio.playFinale(sceneAudio(current), enterBlack).then((playing) => {
        if (playing || attempt !== burnAttempt) return;
        retryBurnAudio = true;
        sections.finale.setAttribute('data-audio-blocked', '');
        setText('finale-status', content.labels.finaleAudioBlocked);
    });
}

finaleScroll.addEventListener(
    'scroll',
    () => {
        if (current?.view === 'finale' && finaleScroll.scrollTop > 0)
            sections.finale.setAttribute('data-scrolled', '');
        if (burning) finaleScroll.scrollTop = scrollRange(finaleScroll);
    },
    { passive: true },
);
window.addEventListener('popstate', () => {
    const route = readRoute();
    if (!ended) {
        go(route);
        return;
    }
    if (route.view === 'finale') return;
    ended = false;
    root.inert = false;
    document.documentElement.style.removeProperty('background');
    document.body.removeAttribute('data-ended');
    applyView(route);
    previousTime = performance.now();
    frameId = requestAnimationFrame(tick);
});
history.scrollRestoration = 'manual';

function tick(now) {
    if (ended) return;
    const dt = Math.min(0.05, Math.max(0, (now - previousTime) / 1000));
    const time = (now - startTime) / 1000;
    previousTime = now;
    let dissolve = 0;
    let zoom = 0;
    if (transition) {
        const t = clamp(
            (now - transition.start) / (openingMonth < 0 ? 840 : 1050),
        );
        const cover = openingMonth < 0 ? 0.48 : 0.66;
        const approach = clamp(t / cover);
        zoom = openingMonth < 0 ? 0 : 1 - (1 - approach) ** 3;
        dissolve =
            t < cover
                ? approach ** (openingMonth < 0 ? 2 : 4)
                : ((1 - t) / (1 - cover)) ** 2;
        veil.style.opacity = String(dissolve);
        veil.style.setProperty('--veil-spread', `${dissolve * 145}%`);
        if (t >= cover && !transition.switched) {
            transition.switched = true;
            transition.commit();
        }
        if (t === 1) {
            transition = null;
            openingMonth = -1;
        }
    }

    if (hold) {
        holdProgress = clamp((now - hold.start) / holdDuration);
        if (holdProgress === 1) {
            if (!motion.matches) navigator.vibrate?.([24, 30, 24]);
            go({ view: 'hub' }, {});
        }
    } else {
        holdProgress = Math.max(0, holdProgress - dt * 2.8);
    }
    if (current.view === 'entry' || holdProgress > 0) {
        holdButton.style.setProperty(
            '--hold-progress',
            holdProgress.toFixed(4),
        );
        audio.hold(holdProgress);
    } else {
        audio.hold(0);
    }

    const destination = clamp(hubPosition / hubTravel);
    const travelStep =
        (destination - visibleTravel) *
        (motion.matches ? 1 : 1 - Math.exp(-dt * 7.5));
    visibleTravel += travelStep;
    const speed = travelStep / Math.max(dt, 0.001);
    travelVelocity +=
        (Math.tanh(speed * 2.2) - travelVelocity) * (1 - Math.exp(-dt * 6.5));
    const interactionMonth =
        openingMonth >= 0
            ? openingMonth
            : pressedMonth >= 0
              ? pressedMonth
              : focused >= 0
                ? focused
                : hovered;
    const selected =
        interactionMonth >= 0
            ? interactionMonth
            : Math.round(visibleTravel * lastMonth);
    const sceneState = {
        view: current.view,
        time,
        dt,
        pointer,
        progress: holdProgress,
        scroll: visibleTravel,
        travelVelocity: motion.matches ? 0 : travelVelocity,
        activeMonth: selected,
        interactionMonth,
        zoom,
        dissolve,
        reducedMotion: motion.matches,
    };
    const anchors = graphics.render(sceneState);
    pointer.vx *= Math.exp(-dt * 7);
    pointer.vy *= Math.exp(-dt * 7);
    if (current.view === 'hub') {
        const spatial = Boolean(graphics.hasSpatialAtmosphere);
        if (atmosphereCanvas.hidden !== spatial)
            atmosphereCanvas.hidden = spatial;
        if (!spatial) {
            spineAtmosphere ??= createSpineAtmosphere(atmosphereCanvas);
            spineAtmosphere.render(sceneState);
        }
        updateNodes(anchors, selected);
    }
    if (current.view === 'month') {
        const boardStyle = byId('board-content').style;
        const strength = motion.matches ? 0 : 1;
        boardStyle.setProperty(
            '--board-x',
            `${(pointer.x - 0.5) * strength * 16}px`,
        );
        boardStyle.setProperty(
            '--board-y',
            `${(pointer.y - 0.5) * strength * 12}px`,
        );
    }
    if (current.view === 'finale') {
        const position = scrollFraction(finaleScroll);
        const scrolledToBottom =
            finaleScroll.scrollTop >= scrollRange(finaleScroll) - 2;
        if (scrolledToBottom && scrollRange(finaleScroll) > 0) startBurn();
        const reveal = burning ? 1 : clamp(position / 0.88);
        const burn = audio.finaleProgress();
        const readable = reveal === 1 && !burning;
        sections.finale.toggleAttribute('data-letter-open', readable);
        letter.tabIndex =
            readable && letter.scrollHeight > letter.clientHeight ? 0 : -1;
        finale.render(reveal, burn, time, motion.matches, burning);
        if (burn >= 1) enterBlack();
    }
    if (!ended) frameId = requestAnimationFrame(tick);
}

applyView(readRoute(), false);
frameId = requestAnimationFrame(tick);
