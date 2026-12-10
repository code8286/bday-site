const fadeSeconds = 1;
const sampleRate = 22050;
const tau = Math.PI * 2;

function frequency(semitones) {
    return 110 * 2 ** (semitones / 12);
}

function synthesize(preset, finale) {
    const duration = finale ? 8 : 12;
    const count = duration * sampleRate;
    const wav = new ArrayBuffer(44 + count * 2);
    const data = new DataView(wav);
    for (const [offset, chunk] of [
        [0, 'RIFF'],
        [8, 'WAVEfmt '],
        [36, 'data'],
    ]) {
        for (let index = 0; index < chunk.length; index++) {
            data.setUint8(offset + index, chunk.charCodeAt(index));
        }
    }
    data.setUint32(4, wav.byteLength - 8, true);
    data.setUint32(16, 16, true);
    data.setUint16(20, 1, true);
    data.setUint16(22, 1, true);
    data.setUint32(24, sampleRate, true);
    data.setUint32(28, sampleRate * 2, true);
    data.setUint16(32, 2, true);
    data.setUint16(34, 16, true);
    data.setUint32(40, count * 2, true);

    const root = preset - 7;
    const third = preset % 3 === 0 ? 4 : 3;
    const chord = [root, root + 7, root + 12 + third].map(frequency);
    const melody = [12, 19, 24, 19, 12 + third, 24].map((note) =>
        frequency(root + note),
    );
    for (let index = 0; index < count; index++) {
        const time = index / sampleRate;
        const breath = 0.7 + 0.3 * Math.cos((time / duration) * tau * 2);
        let signal = 0;
        chord.forEach((hz, voice) => {
            const cycles = Math.round(hz * duration) / duration;
            signal += Math.sin(tau * cycles * time) * (0.047 / (voice + 1));
            signal +=
                Math.sin(tau * (cycles * 2 + 1 / duration) * time) * 0.012;
        });
        const beatLength = finale ? 0.8 : 2;
        const note = Math.floor(time / beatLength);
        const phase = time % beatLength;
        const bell =
            Math.sin((Math.PI * phase) / beatLength) ** 3 *
            Math.exp(-phase * 1.25);
        signal =
            signal * breath +
            Math.sin(tau * melody[note % melody.length] * phase) * 0.08 * bell;
        if (finale) {
            const swell = Math.sin((Math.PI * time) / duration) ** 0.75;
            signal = 2.4 * signal * swell;
            signal += Math.sin(tau * chord[0] * 0.5 * time) * 0.06 * swell;
        }
        data.setInt16(44 + index * 2, signal * 32767, true);
    }
    return URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }));
}

export function createAudioManager() {
    let context,
        master,
        hum,
        requested,
        active,
        pending,
        pendingPromise,
        finaleClock;
    let muted = false,
        unlocked = false,
        revision = 0,
        clockRevision = 0;

    function connect(track) {
        if (!context || track.gain || track.closed) return;
        track.gain = context.createGain();
        track.gain.gain.value = track === active ? 0.7 : 0;
        track.source = context.createMediaElementSource(track.element);
        track.source.connect(track.gain).connect(master);
        track.element.volume = 1;
        track.element.muted = muted;
    }

    function unlock() {
        if (!context) {
            const AudioContext =
                window.AudioContext || window.webkitAudioContext;
            if (AudioContext) {
                context = new AudioContext();
                master = context.createGain();
                master.gain.value = muted ? 0 : 0.8;
                master.connect(context.destination);
                if (active) connect(active);
                if (pending) connect(pending);
            }
        }
        unlocked = true;
        if (context && context.state !== 'running')
            void context.resume().catch(() => {});
        for (const track of [active, pending]) {
            if (!track || track.closed) continue;
            track.element.muted = muted;
            if (track.element.paused) void track.element.play().catch(() => {});
        }
        if (requested && !pending && active?.spec.key !== requested.key)
            void startAmbient(requested);
    }

    function makeTrack(spec, forceFallback) {
        const element = new Audio();
        element.loop = true;
        element.preload = 'auto';
        const objectURL =
            !spec.path || forceFallback
                ? synthesize(spec.preset, !!spec.finale)
                : null;
        element.src = objectURL || spec.path;
        element.volume = 0;
        element.muted = muted || !unlocked;
        const track = { element, objectURL, spec, closed: false };
        connect(track);
        return track;
    }

    function close(track) {
        if (!track || track.closed) return;
        track.closed = true;
        track.element.pause();
        track.element.removeAttribute('src');
        track.element.load();
        track.source?.disconnect();
        track.gain?.disconnect();
        if (track.objectURL) URL.revokeObjectURL(track.objectURL);
    }

    function ramp(track, level) {
        if (!track?.gain) {
            if (track) track.element.volume = level;
            return;
        }
        const now = context.currentTime,
            parameter = track.gain.gain;
        if (parameter.cancelAndHoldAtTime) parameter.cancelAndHoldAtTime(now);
        else {
            const value = parameter.value;
            parameter.cancelScheduledValues(now);
            parameter.setValueAtTime(value, now);
        }
        parameter.linearRampToValueAtTime(level, now + fadeSeconds);
    }

    function retire(track) {
        if (!track) return;
        ramp(track, 0);
        window.setTimeout(() => close(track), fadeSeconds * 1000 + 50);
    }

    function startAmbient(spec) {
        if (!unlocked && !spec.finale) return Promise.resolve(false);
        if (active?.spec.key === spec.key) return Promise.resolve(true);
        if (pending?.spec.key === spec.key) return pendingPromise;
        const generation = ++revision;
        close(pending);
        pending = null;
        pendingPromise = (async () => {
            for (const fallback of spec.path ? [false, true] : [true]) {
                const track = makeTrack(spec, fallback);
                pending = track;
                try {
                    await track.element.play();
                } catch (error) {
                    close(track);
                    if (generation !== revision) return false;
                    pending = null;
                    // A gesture, not a substitute file, is needed after autoplay rejection.
                    if (error?.name === 'NotAllowedError') return false;
                    continue;
                }
                if (generation !== revision) {
                    close(track);
                    return false;
                }
                const duration = track.element.duration;
                if (
                    spec.finale &&
                    (!Number.isFinite(duration) || duration <= 0)
                ) {
                    close(track);
                    pending = null;
                    continue;
                }
                pending = null;
                retire(active);
                active = track;
                ramp(track, 0.7);
                return true;
            }
            return false;
        })();
        return pendingPromise;
    }

    function ambient(spec) {
        requested = spec;
        if (pending && pending.spec.key !== spec.key) {
            revision++;
            close(pending);
            pending = null;
        }
        void startAmbient(spec);
    }

    function setMuted(value) {
        muted = value;
        if (master)
            master.gain.setTargetAtTime(
                muted ? 0 : 0.8,
                context.currentTime,
                0.055,
            );
        for (const track of [active, pending])
            if (track) track.element.muted = muted || !unlocked;
    }

    function hold(progress) {
        if (!context) return;
        if (!hum && progress > 0) {
            const tone = context.createOscillator(),
                level = context.createGain();
            tone.type = 'sine';
            level.gain.value = 0;
            tone.connect(level).connect(master);
            tone.start();
            hum = { tone, level };
        }
        if (hum) {
            const now = context.currentTime;
            hum.tone.frequency.setTargetAtTime(48 + progress * 55, now, 0.08);
            hum.level.gain.setTargetAtTime(0.12 * progress ** 1.5, now, 0.07);
        }
    }

    function resetFinale() {
        clockRevision++;
        if (finaleClock) {
            const { element } = finaleClock.track;
            element.removeEventListener('timeupdate', finaleClock.observe);
            element.removeEventListener('seeking', finaleClock.observe);
        }
        finaleClock = null;
    }

    async function playFinale(spec, onFirstFullLoop) {
        resetFinale();
        const generation = clockRevision;
        requested = spec;
        const playing = await startAmbient(spec);
        if (
            !playing ||
            generation !== clockRevision ||
            active?.spec.key !== spec.key
        )
            return false;
        const track = active,
            element = track.element;
        try {
            element.currentTime = 0;
        } catch {
            return false;
        }
        const clock = { track, last: 0, complete: false, observe: null };
        clock.observe = () => {
            if (finaleClock !== clock || clock.complete) return;
            const now = element.currentTime;
            if (now + 0.05 < clock.last) {
                clock.complete = true;
                onFirstFullLoop();
            } else clock.last = now;
        };
        finaleClock = clock;
        element.addEventListener('timeupdate', clock.observe);
        element.addEventListener('seeking', clock.observe);
        return true;
    }

    function finaleProgress() {
        if (!finaleClock) return 0;
        finaleClock.observe();
        if (finaleClock.complete) return 1;
        const element = finaleClock.track.element;
        return Number.isFinite(element.duration) && element.duration > 0
            ? Math.min(1, element.currentTime / element.duration)
            : 0;
    }

    function stop() {
        resetFinale();
        revision++;
        close(pending);
        close(active);
        pending = null;
        active = null;
        requested = null;
        hold(0);
        if (context?.state === 'running')
            void context.suspend().catch(() => {});
    }

    return {
        unlock,
        ambient,
        setMuted,
        hold,
        playFinale,
        resetFinale,
        finaleProgress,
        stop,
    };
}
