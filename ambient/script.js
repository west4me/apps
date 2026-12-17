const statusMessage = document.getElementById('status');
const toggleButton = document.getElementById('toggleButton');
const creditsDialog = document.getElementById('creditsDialog');
const sidebar = document.getElementById('sidebar');
const saveModal = document.getElementById('saveModal');
const tracks = new Map();
let mixPaused = false;
let breathingEnabled = false;
let breathingTimer;
let storage;
let statusFadeTimer;
let statusClearTimer;
let masterLevel = 1;
let audioContext;
let masterGain;
const audioGains = new WeakMap();
const FADE_MS = 650;
const masterVolume = document.getElementById('masterVolume');
const masterPercent = document.getElementById('masterPercent');

function notify(message, temporary = false) {
    clearTimeout(statusFadeTimer);
    clearTimeout(statusClearTimer);
    statusMessage.classList.remove('is-fading');
    statusMessage.textContent = message;
    if (temporary) {
        statusFadeTimer = setTimeout(() => {
            statusMessage.classList.add('is-fading');
            statusClearTimer = setTimeout(() => {
                statusMessage.textContent = '';
                statusMessage.classList.remove('is-fading');
            }, 600);
        }, 3000);
    }
}

try {
    storage = window.localStorage;
} catch (error) {
    console.error('Browser storage is unavailable.', error);
    notify('Browser storage is unavailable. You can play sounds, but cannot save mixes or colors.');
}

function readStorage(key) {
    if (!storage) return null;
    try {
        return storage.getItem(key);
    } catch (error) {
        console.error('Could not read browser storage.', error);
        notify('Saved settings could not be read. Check your browser storage permissions.');
        return null;
    }
}

function writeStorage(key, value) {
    if (!storage) {
        notify('Saving is unavailable. Enable browser storage to save your settings.');
        return false;
    }
    try {
        storage.setItem(key, value);
        return true;
    } catch (error) {
        console.error('Could not save setting.', error);
        notify('Could not save. Browser storage may be full or disabled.');
        return false;
    }
}

const names = {
    'wind-sound': 'Wind chimes',
    'rain-sound': 'Rain',
    'wave-sound': 'Ocean waves',
    'river-sound': 'River',
    'thunder-sound': 'Thunderstorm',
    'forest-sound': 'Forest',
    'office-sound': 'Office',
    'insects-sound': 'Insects',
    'birds-sound': 'Loons',
    'fire-sound': 'Campfire',
    'rainforest-sound': 'Rainforest',
    'sondra-sound': 'Rain on Sondra'
};

function syncControls() {
    const selected = [...tracks.values()].some(track => track.level > 0);
    toggleButton.disabled = !selected;
    toggleButton.textContent = mixPaused ? 'Resume mix' : selected ? 'Pause mix' : 'Play mix';
    toggleButton.setAttribute('aria-label', toggleButton.textContent);
}

function updateTrack(track) {
    track.card.classList.toggle('has-error', Boolean(track.error));
    track.output.classList.toggle('visually-hidden', !track.error);
    const percent = Math.round(track.level * 100);
    track.playButton.setAttribute('aria-pressed', String(track.level > 0 && !mixPaused && !track.error));
    track.playButton.title = track.name;
    track.slider.setAttribute('aria-valuetext', `${percent} percent`);
    track.output.textContent = track.error || (track.level === 0 ? 'Off' :
        `${mixPaused ? 'Paused' : !track.playing ? 'Loading' : 'Playing'} · ${percent}%`);
    syncControls();
}

// Use a Web Audio gain graph when supported (including iOS, where media.volume
// is not writable). Keep the streaming media elements and existing loop crossfade.
function prepareAudio(track) {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return Promise.resolve();
    if (!audioContext) {
        audioContext = new Context();
        masterGain = audioContext.createGain();
        masterGain.gain.value = masterLevel;
        masterGain.connect(audioContext.destination);
    }
    for (const media of [track.current, track.spare]) {
        if (audioGains.has(media)) continue;
        const gain = audioContext.createGain();
        gain.gain.value = 0;
        gain.connect(masterGain);
        audioContext.createMediaElementSource(media).connect(gain);
        audioGains.set(media, gain);
        media.volume = 1;
    }
    setVolumes(track);
    return audioContext.state !== 'running' ? audioContext.resume() : Promise.resolve();
}

function setMediaGain(media, value) {
    const gain = audioGains.get(media);
    if (gain) {
        const now = audioContext.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(value, now, 0.012);
    } else {
        media.volume = value * masterLevel;
    }
}

function setVolumes(track) {
    setMediaGain(track.current, track.gain * (1 - track.fade));
    setMediaGain(track.spare, track.gain * track.fade);
}

function setMasterVolume(value) {
    masterLevel = Math.max(0, Math.min(1, Number(value)));
    masterVolume.value = masterLevel;
    masterPercent.textContent = Math.round(masterLevel * 100) + '%';
    masterVolume.setAttribute('aria-valuetext', masterPercent.textContent);
    if (masterGain) {
        const now = audioContext.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setTargetAtTime(masterLevel, now, 0.025);
    }
    tracks.forEach(setVolumes);
}

function rampTrack(track, target, done, duration = FADE_MS) {
    track.ramp = { from: track.gain, target, start: performance.now(), duration, done };
    if (track.gain === target) {
        track.ramp = null;
        setVolumes(track);
        if (done) done();
    }
}

masterVolume.addEventListener('input', () => setMasterVolume(masterVolume.value));
masterVolume.addEventListener('change', () => writeStorage('justBreatheMasterVolume', String(masterLevel)));
const savedMaster = readStorage('justBreatheMasterVolume');
if (savedMaster !== null && savedMaster.trim() !== '' && Number.isFinite(Number(savedMaster))) {
    setMasterVolume(savedMaster);
} else {
    setMasterVolume(1);
}

function failTrack(track, error) {
    console.error(`Playback failed for ${track.name}.`, error);
    track.token++;
    track.current.pause();
    track.playing = false;
    track.pending = false;
    track.gain = 0;
    track.ramp = null;
    cancelFade(track);
    track.error = 'Unavailable - adjust slider to retry';
    setVolumes(track);
    updateTrack(track);
    notify(`Could not play ${track.name}. The file may be missing, unsupported, or blocked. Adjust its slider to retry.`);
}

function cancelFade(track) {
    track.fadeToken++;
    track.spare.pause();
    if (track.spare.readyState > 0) track.spare.currentTime = 0;
    track.fading = false;
    track.fade = 0;
    setVolumes(track);
}

function pauseTrack(track) {
    const token = ++track.token;
    track.pending = false;
    track.playing = false;
    if (track.fading && track.fadeStart === null) cancelFade(track);
    rampTrack(track, 0, () => {
        if (token !== track.token) return;
        track.current.pause();
        cancelFade(track);
    });
    updateTrack(track);
}

async function playTrack(track) {
    const token = ++track.token;
    let timeout;
    track.pending = true;
    if (track.fading && track.fadeStart === null) cancelFade(track);
    track.ramp = null;
    track.error = '';
    updateTrack(track);
    try {
        if (track.current.error) track.current.load();
        let ready;
        try {
            ready = prepareAudio(track);
        } catch (error) {
            console.warn('Web Audio unavailable; using media volume.', error);
            ready = Promise.resolve();
        }
        await Promise.race([
            Promise.all([track.current.play(), ready]),
            new Promise((resolve, reject) => {
                timeout = setTimeout(() => reject(new Error('Audio did not start within 20 seconds.')), 20000);
            })
        ]);
        if (token !== track.token || mixPaused || track.level === 0) return;
        track.pending = false;
        track.playing = true;
        rampTrack(track, track.level);
        updateTrack(track);
    } catch (error) {
        if (token !== track.token) return;
        failTrack(track, error);
    } finally {
        clearTimeout(timeout);
    }
}

function adjustVolume(audioId, value) {
    const track = tracks.get(audioId);
    track.level = Number(value);
    if (track.level > 0) track.lastLevel = track.level;
    track.slider.value = value;
    track.error = '';
    if (track.level === 0) pauseTrack(track);
    else if (!mixPaused && !track.playing && !track.pending) void playTrack(track);
    else if (!mixPaused && track.playing) rampTrack(track, track.level, null, 120);
    if (mixPaused && ![...tracks.values()].some(item => item.level > 0)) mixPaused = false;
    updateTrack(track);
}

document.querySelectorAll('.sound audio').forEach(audio => {
    audio.preload = 'none';
    const card = audio.closest('.sound');
    const slider = card.querySelector('input[type="range"]');
    const label = card.querySelector('label');
    slider.setAttribute('aria-label', `${names[audio.id]} volume`);
    card.removeAttribute('data-tooltip');
    card.classList.remove('tooltip--triangle');
    const icon = card.querySelector('svg');
    icon.setAttribute('aria-hidden', 'true');
    const playButton = document.createElement('button');
    playButton.type = 'button';
    playButton.className = 'sound-toggle';
    playButton.setAttribute('aria-label', `Toggle ${names[audio.id]}`);
    card.insertBefore(playButton, icon);
    playButton.append(icon);
    const caption = document.createElement('span');
    caption.className = 'sound-name';
    caption.textContent = names[audio.id];
    caption.setAttribute('aria-hidden', 'true');
    playButton.append(caption);
    label.remove();
    const output = document.createElement('span');
    output.className = 'track-state visually-hidden';
    output.id = `${slider.id}-state`;
    slider.setAttribute('aria-describedby', output.id);
    playButton.setAttribute('aria-describedby', output.id);
    card.appendChild(output);
    const spare = audio.cloneNode(true);
    spare.removeAttribute('id');
    spare.preload = 'none';
    spare.loop = true;
    const track = {
        name: names[audio.id], card, slider, output, playButton, current: audio, spare,
        level: 0, lastLevel: 0.5, gain: 0, ramp: null, pending: false, fade: 0, fading: false, crossfadeAvailable: true, playing: false, token: 0, fadeToken: 0, error: ''
    };
    for (const media of [audio, spare]) {
        media.volume = 0;
        media.addEventListener('error', () => {
            if (media === track.current && track.level > 0 && !track.error) failTrack(track, media.error);
        });
    }
    tracks.set(audio.id, track);
    playButton.addEventListener('click', () => {
        if (track.level > 0 && !mixPaused && !track.error) {
            adjustVolume(audio.id, 0);
        } else {
            adjustVolume(audio.id, track.level || track.lastLevel);
            if (mixPaused) toggleAllSounds();
        }
    });
    updateTrack(track);
});

function toggleAllSounds() {
    if (toggleButton.disabled) return;
    mixPaused = !mixPaused;
    tracks.forEach(track => {
        if (mixPaused) pauseTrack(track);
        else if (track.level > 0) void playTrack(track);
    });
    syncControls();
}

toggleButton.addEventListener('click', toggleAllSounds);

const focusButton = document.getElementById('focusMode');
const exitFocusButton = document.getElementById('exitFocusMode');
function setFocusMode(enabled) {
    document.body.classList.toggle('focus-mode', enabled);
    focusButton.setAttribute('aria-pressed', String(enabled));
    exitFocusButton.hidden = !enabled;
    (enabled ? exitFocusButton : focusButton).focus();
}
focusButton.addEventListener('click', () => setFocusMode(true));
exitFocusButton.addEventListener('click', () => setFocusMode(false));
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && document.body.classList.contains('focus-mode')) {
        setFocusMode(false);
    }
});
document.addEventListener('keydown', event => {
    if (event.code === 'Space' && event.ctrlKey && !event.repeat && !document.querySelector('dialog[open]')) {
        event.preventDefault();
        toggleAllSounds();
    }
});

async function startFade(track) {
    const token = track.token;
    const fadeToken = ++track.fadeToken;
    track.fading = true;
    track.fade = 0;
    track.spare.currentTime = 0;
    setMediaGain(track.spare, 0);
    try {
        await track.spare.play();
        if (token !== track.token || fadeToken !== track.fadeToken) return;
        track.fadeStart = performance.now();
    } catch (error) {
        if (token !== track.token || fadeToken !== track.fadeToken) return;
        console.error(`Smooth looping failed for ${track.name}.`, error);
        track.crossfadeAvailable = false;
        cancelFade(track);
        notify(`A playback transition failed for ${track.name}. The sound is still playing.`);
    }
}

// Two streaming players overlap at the seam; recordings are not decoded into large memory buffers.
setInterval(() => {
    tracks.forEach(track => {
        if (track.ramp) {
            const ramp = track.ramp;
            const progress = Math.min(1, (performance.now() - ramp.start) / ramp.duration);
            track.gain = ramp.from + (ramp.target - ramp.from) * progress;
            setVolumes(track);
            if (progress === 1) {
                track.ramp = null;
                if (ramp.done) ramp.done();
            }
        }
        if (!track.crossfadeAvailable) return;
        const audio = track.current;
        if (track.fading) {
            if (track.fadeStart === null) return;
            track.fade = Math.min(1, (performance.now() - track.fadeStart) / track.fadeLength);
            setVolumes(track);
            if (track.fade === 1) {
                audio.pause();
                track.current = track.spare;
                track.spare = audio;
                track.fade = 0;
                track.fading = false;
                setVolumes(track);
            }
        } else if (!mixPaused && track.playing && track.level > 0 && Number.isFinite(audio.duration) && audio.duration > 2 && !audio.paused) {
            const overlap = Math.min(1.5, audio.duration / 4);
            const remaining = audio.duration - audio.currentTime;
            if (remaining > 0 && remaining <= overlap) {
                track.fadeLength = remaining * 1000;
                track.fadeStart = null;
                void startFade(track);
            }
        }
    });
}, 50);

function toggleBreathing() {
    breathingEnabled = !breathingEnabled;
    const overlay = document.getElementById('breathing-orb');
    const text = document.getElementById('orb-text');
    overlay.hidden = !breathingEnabled;
    document.getElementById('breathing').setAttribute('aria-pressed', String(breathingEnabled));
    clearInterval(breathingTimer);
    if (breathingEnabled) {
        let inhale = true;
        text.textContent = 'Breathe in';
        breathingTimer = setInterval(() => {
            inhale = !inhale;
            text.textContent = inhale ? 'Breathe in' : 'Breathe out';
        }, 6000);
    }
}

function openColorPicker() {
    document.getElementById('colorPicker').click();
}

function getBrightness(color) {
    const rgb = color.match(/[a-f\d]{2}/gi).map(value => parseInt(value, 16));
    return 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
}

function applyColorAndContrast(color) {
    const textColor = getBrightness(color) > 128 ? '#333333' : '#ffffff';
    const root = document.documentElement.style;
    root.setProperty('--green', color);
    root.setProperty('--text-color', textColor);
    root.setProperty('--button-color', textColor);
    root.setProperty('--icon-fill', textColor);
    root.setProperty('--bg-color', 'rgba(255, 255, 255, 0.15)');
}

const colorPicker = document.getElementById('colorPicker');
const savedColor = readStorage('selectedColor');
if (savedColor && !/^#[a-f\d]{6}$/i.test(savedColor)) notify('The saved background color is invalid. Using the default color.');
colorPicker.value = savedColor && /^#[a-f\d]{6}$/i.test(savedColor) ? savedColor : '#2695ab';
applyColorAndContrast(colorPicker.value);
colorPicker.addEventListener('input', () => applyColorAndContrast(colorPicker.value));
colorPicker.addEventListener('change', () => writeStorage('selectedColor', colorPicker.value));

document.getElementById('hamburgerBtn').addEventListener('click', () => {
    sidebar.showModal();
    document.getElementById('hamburgerBtn').setAttribute('aria-expanded', 'true');
});
document.getElementById('closeSidebar').addEventListener('click', () => sidebar.close());
sidebar.addEventListener('close', () => {
    document.getElementById('hamburgerBtn').setAttribute('aria-expanded', 'false');
});
document.getElementById('save').addEventListener('click', () => {
    document.getElementById('saveError').textContent = '';
    saveModal.showModal();
});
document.getElementById('closeSave').addEventListener('click', () => saveModal.close());
document.getElementById('creditsButton').addEventListener('click', () => creditsDialog.showModal());
document.getElementById('closeCredits').addEventListener('click', () => creditsDialog.close());
for (const dialog of [sidebar, saveModal, creditsDialog]) {
    dialog.addEventListener('click', event => {
        const bounds = dialog.getBoundingClientRect();
        if (event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right ||
            event.clientY < bounds.top || event.clientY > bounds.bottom)) dialog.close();
    });
}

function validateCombo(value) {
    if (!Array.isArray(value) || value.length === 0) throw new Error('Empty or invalid sound mix.');
    const ids = new Set();
    for (const setting of value) {
        if (!setting || !tracks.has(setting.id) || !Number.isFinite(setting.volume) ||
            setting.volume <= 0 || setting.volume > 1 || ids.has(setting.id)) {
            throw new Error('Invalid sound mix settings.');
        }
        ids.add(setting.id);
    }
    return value;
}

function loadCombo(key) {
    let settings;
    try {
        settings = validateCombo(JSON.parse(readStorage(key)));
    } catch (error) {
        console.error('Could not load sound mix.', error);
        sidebar.close();
        notify('This saved mix contains invalid or unavailable sounds. Your current mix has not changed.');
        return;
    }
    mixPaused = false;
    const levels = new Map(settings.map(setting => [setting.id, setting.volume]));
    tracks.forEach((track, id) => adjustVolume(id, levels.get(id) || 0));
    sidebar.close();
    notify(`Loaded "${key.slice('soundCombo_'.length)}".`, true);
}

function listSavedCombos() {
    const list = document.getElementById('saved-combos');
    list.replaceChildren();
    if (!storage) {
        list.textContent = 'Browser storage is unavailable.';
        return;
    }
    let keys;
    try {
        keys = Object.keys(storage).filter(key => key.startsWith('soundCombo_')).sort();
    } catch (error) {
        console.error('Could not list saved mixes.', error);
        list.textContent = 'Saved mixes could not be read.';
        notify('Check your browser storage permissions to access saved mixes.');
        return;
    }
    if (keys.length === 0) list.textContent = 'No saved mixes yet. Layer some sounds and save your favorite.';
    keys.forEach(key => {
        const name = key.slice('soundCombo_'.length);
        const item = document.createElement('li');
        const load = document.createElement('button');
        load.className = 'mix-load';
        load.textContent = name;
        load.setAttribute('aria-label', `Play mix: ${name}`);
        load.addEventListener('click', () => loadCombo(key));
        const remove = document.createElement('button');
        remove.className = 'mix-delete';
        remove.textContent = 'Delete';
        remove.setAttribute('aria-label', `Delete mix: ${name}`);
        remove.addEventListener('click', () => {
            if (!confirm(`Delete "${name}"?`)) return;
            try {
                storage.removeItem(key);
                listSavedCombos();

                for (const [id, label] of [['breathing', 'Breathe'], ['save', 'Save mix']]) {
                    const caption = document.createElement('span');
                    caption.textContent = label;
                    document.getElementById(id).appendChild(caption);
                }
                const colorCaption = document.createElement('span');
                colorCaption.textContent = 'Color';
                document.querySelector('.colorChange button').appendChild(colorCaption);
                document.getElementById('closeSidebar').focus();
                notify(`Deleted "${name}".`);
            } catch (error) {
                console.error('Could not delete sound mix.', error);
                sidebar.close();
                notify('Could not delete this mix. Check browser storage permissions.');
            }
        });
        item.append(load, remove);
        list.appendChild(item);
    });
}

document.getElementById('saveForm').addEventListener('submit', event => {
    event.preventDefault();
    const name = document.getElementById('mixName').value.trim();
    const errorMessage = document.getElementById('saveError');
    if (!name) {
        errorMessage.textContent = 'Please enter a name for your mix.';
        return;
    }
    const settings = [...tracks.entries()].filter(([, track]) => track.level > 0 && !track.error)
        .map(([id, track]) => ({ id, volume: track.level }));
    if (!settings.length) {
        errorMessage.textContent = 'Choose at least one sound before saving.';
        return;
    }
    const key = `soundCombo_${name}`;
    if (readStorage(key) !== null && !confirm(`Replace the saved mix "${name}"?`)) return;
    if (!writeStorage(key, JSON.stringify(settings))) {
        errorMessage.textContent = 'Could not save. Browser storage may be full or disabled.';
        return;
    }
    saveModal.close();
    listSavedCombos();
    notify(`Saved "${name}".`, true);
});

listSavedCombos();
