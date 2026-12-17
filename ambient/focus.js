(() => {
    const id = name => document.getElementById(name);
    const view = id('skyView');
    const controls = id('skyControls');
    const dialog = id('landscapeDialog');
    const background = id('landscape');
    const button = id('focusMode');
    const exit = id('exitFocusMode');
    const toggle = id('showFlock');
    const pause = id('pauseFlock');
    const altitude = id('altitude');
    const flock = id('murmuration');
    const photoButton = dialog.querySelector('[data-scene="photo"]');
    const fileInput = id('sceneFile');
    const notice = id('sceneNotice');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const presets = { reedwater: 'scenes/reedwater.webp', 'blue-ridge': 'scenes/blue-ridge.webp' };
    const choices = [...dialog.querySelectorAll('[data-scene]')];
    const key = 'justBreathe.focus.';
    let scene = readStorage(key + 'scene');
    if (!choices.some(item => item.dataset.scene === scene)) scene = 'reedwater';
    toggle.checked = readStorage(key + 'birds') !== 'off';
    let paused = motion.matches;
    let lastScroll = 0;
    let idle;
    let renderer;
    let building = false;
    let photoURL = '';
    const heights = {};
    let checkedPhoto = false;
    let revision = 0;

    // The one personal photo is stored in this browser, never sent to a server.
    function photoStore(action, value) {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open('justBreatheLandscapes', 1);
            request.onupgradeneeded = () => request.result.createObjectStore('photos');
            request.onerror = () => reject(request.error);
            request.onblocked = () => reject(new Error('Photo storage is blocked.'));
            request.onsuccess = () => {
                const db = request.result;
                const tx = db.transaction('photos', action === 'get' ? 'readonly' : 'readwrite');
                const store = tx.objectStore('photos');
                const result = action === 'put' ? store.put(value, 'custom') : store[action]('custom');
                tx.oncomplete = () => resolve(result.result);
                tx.onabort = () => reject(tx.error);
                db.close();
            };
        });
    }

    async function convertPhoto(file) {
        // Downsample large camera photos and discard metadata before saving.
        if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') throw new Error();
        const src = URL.createObjectURL(file);
        try {
            const img = new Image();
            img.src = src;
            await img.decode();
            const scale = Math.min(1, 3200 / Math.max(img.naturalWidth, img.naturalHeight));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
            canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
            canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
            return await new Promise((resolve, reject) => canvas.toBlob(
                blob => blob ? resolve(blob) : reject(new Error()), 'image/jpeg', .93
            ));
        } finally {
            URL.revokeObjectURL(src);
        }
    }

    function displayPhoto(blob) {
        if (photoURL) URL.revokeObjectURL(photoURL);
        photoURL = blob ? URL.createObjectURL(blob) : '';
        photoButton.querySelector('.scene-thumb').style.backgroundImage = blob ? 'url("' + photoURL + '")' : '';
        photoButton.querySelector('svg').style.display = blob ? 'none' : '';
        id('photoLabel').textContent = blob ? 'My photo' : 'Choose photo';
        id('photoActions').hidden = !blob;
    }

    async function restorePhoto() {
        if (checkedPhoto) return;
        checkedPhoto = true;
        const request = revision;
        let photo;
        try {
            photo = await photoStore('get');
        } catch {
            // The built-in landscapes still work with private storage disabled.
        }
        if (revision !== request) return;
        if (photo instanceof Blob) displayPhoto(photo);
        if (scene === 'photo') {
            if (!photoURL) scene = 'reedwater';
            selectScene(scene, false);
        }
    }

    function selectScene(name, persist = true) {
        scene = name;
        const src = scene === 'photo' ? photoURL : presets[scene];
        background.hidden = !src;
        background.classList.toggle('personal', scene === 'photo');
        if (src) background.src = src;
        else background.removeAttribute('src');
        for (const choice of choices) {
            choice.setAttribute('aria-pressed', String(choice.dataset.scene === scene));
        }
        const fallback = scene === 'photo' ? 48 : scene === 'color' ? 15 : 30;
        if (!heights[scene]) {
            const saved = Number(readStorage(key + 'height.' + scene));
            heights[scene] = saved >= 10 && saved <= 78 ? saved : fallback;
        }
        altitude.value = heights[scene];
        if (persist) writeStorage(key + 'scene', scene);
        updateHeight();
    }

    function updateHeight() {
        heights[scene] = Number(altitude.value);
        altitude.setAttribute('aria-valuetext', Math.round((altitude.value - 10) / 68 * 100) + '%');
        renderer?.setSky(1 - heights[scene] / 100);
    }

    async function refreshFlock() {
        const active = !view.hidden && toggle.checked;
        flock.hidden = pause.hidden = !toggle.checked;
        altitude.closest('label').hidden = !toggle.checked;
        const label = paused ? 'Play starlings' : 'Pause starlings';
        pause.setAttribute('aria-label', label);
        pause.title = label;
        pause.firstElementChild.style.display = paused ? 'none' : '';
        pause.lastElementChild.toggleAttribute('hidden', !paused);
        if (!active) {
            renderer?.dispose();
            renderer = null;
            return;
        }
        if (!renderer && !building) {
            building = true;
            try {
                const { createMurmuration } = await import('./starlings.js?v=1');
                if (view.hidden || !toggle.checked) return;
                renderer = await createMurmuration(flock);
                if (view.hidden || !toggle.checked) {
                    renderer.dispose();
                    renderer = null;
                    return;
                }
            } catch (error) {
                console.error('Could not load starlings.', error);
                notice.textContent = 'Starlings could not load. Turn them on again to retry.';
                toggle.checked = false;
                pause.hidden = altitude.closest('label').hidden = true;
                return;
            } finally {
                building = false;
            }
        }
        if (renderer) {
            updateHeight();
            renderer.setRunning(!paused);
        }
    }

    function wake() {
        clearTimeout(idle);
        view.classList.remove('idle');
        if (!dialog.open && !view.hidden) {
            idle = setTimeout(() => {
                const hovering = matchMedia('(hover: hover)').matches && controls.matches(':hover');
                if (!controls.querySelector(':focus-visible') && !hovering) {
                    view.classList.add('idle');
                }
            }, 3600);
        }
    }

    function setFocusMode(enabled) {
        if (enabled) lastScroll = scrollY;
        document.body.classList.toggle('focus-mode', enabled);
        button.setAttribute('aria-pressed', String(enabled));
        view.hidden = !enabled;
        if (enabled) {
            selectScene(scene, false);
            void restorePhoto();
            exit.focus({preventScroll:true});
        } else {
            button.focus({preventScroll:true});
            window.scrollTo(0, lastScroll);
        }
        wake();
        void refreshFlock();
    }

    button.addEventListener('click', () => setFocusMode(true));
    exit.addEventListener('click', () => setFocusMode(false));
    document.addEventListener('keydown', event => {
        if (view.hidden || dialog.open) return;
        if (event.key === 'Escape') setFocusMode(false);
        else wake();
    });
    view.addEventListener('pointermove', event => {
        if (event.pointerType === 'mouse') wake();
    });
    view.addEventListener('pointerdown', wake);
    // A tap on the scenery can also dismiss the dock immediately.
    let tappedWhileIdle = false;
    view.addEventListener('pointerdown', () => {
        tappedWhileIdle = view.classList.contains('idle');
    }, true);
    view.addEventListener('click', event => {
        if (event.target === view && !tappedWhileIdle) {
            clearTimeout(idle);
            view.classList.add('idle');
        }
    });
    view.addEventListener('focusin', wake);
    controls.addEventListener('pointerleave', wake);
    pause.addEventListener('click', () => {
        paused = !paused;
        void refreshFlock();
    });
    motion.addEventListener('change', () => {
        paused = motion.matches;
        void refreshFlock();
    });
    id('landscapeButton').addEventListener('click', () => {
        dialog.showModal();
        controls.hidden = true;
        wake();
    });
    id('closeLandscape').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
        controls.hidden = false;
        id('landscapeButton').focus({preventScroll:true});
        wake();
    });
    dialog.addEventListener('click', event => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right ||
            event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
    for (const choice of choices) {
        choice.addEventListener('click', () => {
            const name = choice.dataset.scene;
            if (name === 'photo' && !photoURL) return fileInput.click();
            notice.textContent = '';
            selectScene(name);
        });
    }
    toggle.addEventListener('change', () => {
        notice.textContent = '';
        writeStorage(key + 'birds', toggle.checked ? 'on' : 'off');
        void refreshFlock();
    });
    altitude.addEventListener('input', updateHeight);
    altitude.addEventListener('change', () => writeStorage(key + 'height.' + scene, altitude.value));
    background.addEventListener('error', () => {
        background.hidden = true;
        notice.textContent = 'The landscape could not be displayed. Choose a different image.';
    });
    id('changePhoto').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async () => {
        const file = fileInput.files[0];
        if (!file) return;
        fileInput.value = '';
        const request = ++revision;
        notice.textContent = 'Preparing photo…';
        let photo;
        try {
            photo = await convertPhoto(file);
        } catch {
            if (request === revision) notice.textContent = 'This image could not be opened. Try a JPEG, PNG or WebP photo.';
            return;
        }
        if (request !== revision) return;
        displayPhoto(photo);
        selectScene('photo');
        notice.textContent = '';
        try {
            await photoStore('put', photo);
        } catch {
            if (request === revision) notice.textContent = 'This photo will be available until you reload the page.';
        }
    });
    id('removePhoto').addEventListener('click', async () => {
        const request = ++revision;
        if (scene === 'photo') selectScene('reedwater');
        displayPhoto(null);
        notice.textContent = '';
        photoButton.focus();
        try {
            await photoStore('delete');
        } catch {
            if (request === revision) notice.textContent = 'Could not clear the stored photo. Check your browser settings.';
        }
    });
})();
