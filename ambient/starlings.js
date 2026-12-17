import { createFlight } from './flight.js?v=1';

// Project each bird's forward axis, bank and two articulated wings in 3D.
// Small silhouettes need subpixel coverage or they sparkle as the flock turns.
const vertexShader = `
    attribute vec4 heading;
    attribute vec3 detail;
    uniform float clock;
    uniform float span;
    uniform float vertical;
    varying vec4 leftWing, rightWing;
    varying vec2 body;
    varying float pixels, opacity;

    void main() {
        vec4 eye = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * eye;
        float depth = 3.0 / -eye.z;
        pixels = span * detail.z * depth;
        gl_PointSize = ceil(pixels * 1.36 + 2.0);

        vec3 f = normalize(heading.xyz * vec3(1.0, vertical, 1.0) + vec3(.00001, 0., .00001));
        vec3 r = normalize(cross(f, vec3(0., 1., 0.)));
        vec3 u = cross(r, f);
        float bank = heading.w;
        vec3 right = r * cos(bank) + u * sin(bank);
        vec3 up = u * cos(bank) - r * sin(bank);
        float phase = detail.x + clock * detail.y * 6.2831853;
        float glide = smoothstep(.64, .94, sin(detail.x * 17.0 + clock * 2.5));
        float flap = (.79 * sin(phase) + .10) * (1.0 - glide);
        float tip = flap + .24 * cos(phase) * (1.0 - glide);
        vec2 inner = right.xy * (.23 * cos(flap));
        vec2 rise = up.xy * (.23 * sin(flap)) + f.xy * .038;
        vec2 outer = inner + right.xy * (.275 * cos(tip));
        vec2 reach = rise + up.xy * (.275 * sin(tip)) - f.xy * (.141 + .054 * glide);
        leftWing = vec4(rise - inner, reach - outer) * pixels;
        rightWing = vec4(rise + inner, reach + outer) * pixels;
        body = f.xy * pixels;
        opacity = clamp(.81 + .53 * (depth - 1.0) + .05 * sin(bank * 4.), .52, .96);
    }`;

const fragmentShader = `
    varying vec4 leftWing, rightWing;
    varying vec2 body;
    varying float pixels, opacity;
    float segment(vec2 p, vec2 a, vec2 b, float r0, float r1) {
        vec2 axis = b - a;
        float h = clamp(dot(p-a, axis) / max(.0001, dot(axis,axis)), 0., 1.);
        return length(p - a - h * axis) - mix(r0, r1, h);
    }
    float wing(vec2 p, vec4 w) {
        float joint = .076 * pixels;
        return min(segment(p, vec2(0.), w.xy, .081 * pixels, joint),
                   segment(p, w.xy, w.zw, joint, .011 * pixels));
    }
    void main() {
        vec2 p = (gl_PointCoord - .5) * vec2(1., -1.) * ceil(pixels * 1.36 + 2.0);
        float bird = segment(p, -.266 * body, .20 * body, .044 * pixels, .076 * pixels);
        bird = min(bird, min(wing(p, leftWing), wing(p, rightWing)));
        float coverage = 1. - smoothstep(-.53, .63, bird);
        gl_FragColor = vec4(.066, .073, .092, opacity * coverage);
    }`;

// Only the first visit to Focus loads Three.js. Reuse the same version as Timewalk.
async function threeRenderer(canvas, flight) {
    const THREE = await import('../timewalk/three.module.min.js');
    const gl = canvas.getContext('webgl2', { alpha: true, depth: false, antialias: false });
    if (!gl) throw new Error('WebGL 2 unavailable');
    const renderer = new THREE.WebGLRenderer({canvas, context:gl, alpha:true});
    renderer.setClearColor(0, 0);
    const camera = new THREE.PerspectiveCamera(2 * Math.atan(1/3) * 180/Math.PI, 1, .1, 8);
    camera.position.z = 3;
    const scene = new THREE.Scene();
    const geometry = new THREE.BufferGeometry();
    const pos = new THREE.BufferAttribute(flight.position, 3).setUsage(THREE.DynamicDrawUsage);
    const direction = new THREE.BufferAttribute(flight.heading, 4).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', pos);
    geometry.setAttribute('heading', direction);
    geometry.setAttribute('detail', new THREE.BufferAttribute(flight.detail, 3));
    const uniforms = {clock: {value:0}, span: {value:1}, vertical: {value:1}};
    const material = new THREE.ShaderMaterial({
        uniforms, vertexShader, fragmentShader, transparent:true, depthTest:false, depthWrite:false
    });
    const flock = new THREE.Points(geometry, material);
    flock.frustumCulled = false;
    scene.add(flock);
    return {
        resize(view) {
            renderer.setSize(view.width, view.height, false);
            camera.aspect = view.aspect;
            camera.updateProjectionMatrix();
            camera.projectionMatrix.elements[5] *= view.vertical;
            camera.projectionMatrix.elements[9] = -view.center;
            uniforms.span.value = view.span;
            uniforms.vertical.value = view.vertical;
        },
        draw(t) {
            pos.needsUpdate = direction.needsUpdate = true;
            uniforms.clock.value = t;
            renderer.render(scene, camera);
        },
        dispose() {
            geometry.dispose();
            material.dispose();
            renderer.dispose();
            renderer.forceContextLoss();
        }
    };
}

// Pre-render silhouettes for software-only devices. Reusing a single atlas
// avoids tessellating thousands of overlapping paths on every frame.
function canvasRenderer(canvas, flight) {
    const ctx = canvas.getContext('2d');
    const count = Math.min(7400, flight.detail.length / 3);
    const tile = 24, angles = 24, beats = 9, banks = 5;
    const atlas = document.createElement('canvas');
    atlas.width = angles * tile;
    atlas.height = beats * banks * tile;
    const ink = atlas.getContext('2d');
    ink.fillStyle = 'rgba(16,19,24,.9)';
    for (let row = 0; row < beats * banks; row++) {
        const flap = ((row % beats) - 4) / 4;
        const bank = Math.floor(row / beats) / (banks - 1);
        const lift = flap * 7 * (1 - .63 * bank);
        const spread = 2 + 8 * bank;
        for (let col = 0; col < angles; col++) {
            ink.save();
            ink.translate((col + .5) * tile, (row + .5) * tile);
            ink.rotate(col / angles * 2 * Math.PI);
            ink.beginPath();
            ink.moveTo(-6, -.7);
            ink.lineTo(-2, -1.6);
            ink.lineTo(-2, lift - spread);
            ink.lineTo(2, (lift - spread) * .5);
            ink.lineTo(2, -1.6);
            ink.lineTo(5.4, 0);
            ink.lineTo(2, 1.6);
            ink.lineTo(2, (lift + spread) * .5);
            ink.lineTo(-2, lift + spread);
            ink.lineTo(-2, 1.6);
            ink.lineTo(-6, .7);
            ink.fill();
            ink.restore();
        }
    }
    let view;
    return {
        resize(v) {
            view = v;
            canvas.width = view.width;
            canvas.height = view.height;
            ctx.imageSmoothingQuality = 'medium';
        },
        draw(t) {
            const { position:p, detail:d, heading:h } = flight;
            const { width, height, span, aspect, center, vertical } = view;
            ctx.clearRect(0, 0, width, height);
            const size = span * 1.29 * Math.sqrt(d.length / (3 * count));
            for (let i = 0; i < count; i++) {
                const k = 3*i, a = 4*i;
                const z = 3 / (3 - p[k+2]);
                const x = width * .5 * (1 + p[k] * z / aspect);
                const y = height * .5 * (1 - center - p[k+1] * z * vertical);
                const l = size * z * d[k+2];
                const flap = Math.sin(d[k] + t * d[k+1] * Math.PI * 2);
                const yaw = Math.atan2(-h[a+1] * vertical, h[a]);
                const col = Math.round(yaw * angles / (2 * Math.PI) + angles) % angles;
                const bank = Math.round((.5 + .5 * Math.sin(h[a+3] * 1.8)) * (banks-1));
                const row = bank * beats + Math.round((flap + 1) * 4);
                ctx.drawImage(atlas, col * tile, row * tile, tile, tile, x-l/2, y-l/2, l, l);
            }
        },
        dispose() {}
    };
}

// Keep the flight continuous when the user returns from the sound mixer.
let flightTime = 53.2;

export async function createMurmuration(host) {
    const count = Math.round(Math.min(16800, Math.max(5200, Math.sqrt(innerWidth * innerHeight) * 11.2)));
    const flight = createFlight(count);
    let canvas = document.createElement('canvas');
    let renderer;
    try {
        renderer = await threeRenderer(canvas, flight);
    } catch (error) {
        console.info('Using software-rendered starlings.', error);
        canvas = document.createElement('canvas');
        renderer = canvasRenderer(canvas, flight);
    }
    host.replaceChildren(canvas);
    let surface, frame = 0, previous = 0;
    let time = flightTime;
    let running = false;
    let sky = .7;

    function render() {
        renderer.draw(time);
    }
    function resize() {
        const w = host.clientWidth, h = host.clientHeight;
        if (!w || !h) return;
        const scale = Math.min(window.devicePixelRatio || 1, 2.5, Math.sqrt(4500000 / (w * h)));
        const width = Math.round(w * scale), height = Math.round(h * scale);
        surface = {
            width, height, aspect:w/h, center:1 - sky * 1.065,
            vertical: sky * Math.min(1.045, .59 + .42 * w/h),
            span: Math.max(2.7, .426 * Math.sqrt(width * height / count)) * Math.sqrt(sky / .7)
        };
        renderer.resize(surface);
        flight.reset();
        flight.update(time - .03, .03, surface.aspect);
        flight.update(time, .03, surface.aspect);
        render();
    }
    function tick(stamp) {
        frame = 0;
        if (!running || document.hidden || !surface) return;
        if (!previous) previous = stamp;
        const elapsed = stamp - previous;
        if (elapsed >= 15) {
            const dt = Math.min(.065, elapsed / 1000);
            previous = stamp;
            time += dt;
            flight.update(time, dt, surface.aspect);
            render();
        }
        frame = requestAnimationFrame(tick);
    }
    function schedule() {
        cancelAnimationFrame(frame);
        previous = 0;
        frame = running && !document.hidden ? requestAnimationFrame(tick) : 0;
    }
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    document.addEventListener('visibilitychange', schedule);
    canvas.addEventListener('webglcontextrestored', resize);
    return {
        setSky(value) {
            if (!surface || value !== sky) {
                sky = value;
                resize();
            }
        },
        setRunning(active) {
            running = active;
            schedule();
        },
        dispose() {
            running = false;
            schedule();
            document.removeEventListener('visibilitychange', schedule);
            canvas.removeEventListener('webglcontextrestored', resize);
            observer.disconnect();
            flightTime = time;
            renderer.dispose();
            canvas.remove();
        }
    };
}
