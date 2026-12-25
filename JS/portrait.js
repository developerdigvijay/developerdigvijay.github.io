// Particle Agent's idle effect, mapped to the hero portrait.
(() => {
    const canvas = document.querySelector('.portrait-particles');
    if (!canvas) return;

    const card = canvas.parentElement;
    const photo = card.querySelector('img');
    const enabled = matchMedia(
        'screen and (min-width: 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'
    );

    const vertex = `
        attribute vec4 aPoint; // image coordinates, luminance and rim
        attribute vec3 aSeed;
        uniform vec2 uScale;
        uniform float uSize;
        uniform float uTime;
        uniform vec3 uPointer;
        uniform vec2 uLook;
        varying vec4 vColor;

        void main() {
            vec2 uv = aPoint.xy;
            vec2 p = uv - vec2(0.56, 0.5);

            // Give the face more depth than the shoulders for a gentle turn.
            vec2 head = (uv - vec2(0.52, 0.205)) / vec2(0.155, 0.21);
            float depth = sqrt(max(0.0, 1.0 - dot(head, head)));
            p += uLook * (0.009 + 0.024 * depth);

            // Stagger the springs so the dust settles into the portrait in waves.
            float t = max(0.0, uTime - 0.24 * aSeed.z) * (6.5 + 4.0 * aSeed.x);
            float scatter = (1.0 + t) * exp(-t);
            vec2 drift = sin(uTime * (0.55 + aSeed.xy) + 6.283 * aSeed.yz);
            p += drift * (0.00055 + 0.0013 * aSeed.z);
            p += (aSeed.xy - 0.5) * scatter * (0.25 + 0.95 * aSeed.z);

            vec2 away = p - uPointer.xy;
            float push = exp(-dot(away, away) * 92.0) * uPointer.z;
            p += away / max(length(away), 0.001) * push * (0.012 + 0.031 * aSeed.z);

            float light = 0.055 + aPoint.z * 0.98 + aPoint.w * 0.65;
            light *= 0.88 + 0.24 * aSeed.y + 0.08 * drift.x;
            light += 0.44 * push;
            light *= 1.0 - smoothstep(0.79, 1.0, uv.y);
            light *= 1.0 - 0.7 * scatter;
            vec3 tint = mix(vec3(0.93, 1.0, 0.98), vec3(0.49, 1.0, 0.79), max(push, aPoint.w));
            vColor = vec4(tint, min(1.0, light));
            gl_Position = vec4(p * uScale, 0.0, 1.0);
            gl_PointSize = max(1.0, uSize * (1.22 + 0.66 * light) * (0.83 + 0.34 * aSeed.x));
        }
    `;

    const fragment = `
        precision mediump float;
        varying vec4 vColor;

        void main() {
            float d = length(gl_PointCoord - 0.5);
            float a = (1.0 - smoothstep(0.2, 0.5, d)) * vColor.a;
            gl_FragColor = vec4(vColor.rgb * a, a);
        }
    `;

    // Sample the transparent PNG once. Keep the original image for layout and alt text.
    function samplePortrait(size) {
        const source = document.createElement('canvas');
        source.width = source.height = size;
        const ctx = source.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(photo, 0, 0, size, size);
        const pixels = ctx.getImageData(0, 0, size, size).data;
        const data = new Float32Array(size * size * 7);
        let n = 0;
        for (let y = 1; y < size - 1; y++) {
            for (let x = 1; x < size - 1; x++) {
                const i = (y * size + x) * 4;
                const alpha = i + 3;
                if (pixels[alpha] < 110) continue;
                // A transparent neighbour marks the silhouette for rim lighting.
                const edge = Math.min(pixels[alpha - 4], pixels[alpha + 4],
                    pixels[alpha - size * 4], pixels[alpha + size * 4]);
                data[n++] = (x + Math.random()) / size;
                data[n++] = (y + Math.random()) / size;
                data[n++] = pixels[i + 1] / 255;
                data[n++] = 1 - edge / 255;
                data[n++] = Math.random();
                data[n++] = Math.random();
                data[n++] = Math.random();
            }
        }
        return data.subarray(0, n);
    }

    function portraitSize(width, height) {
        return Math.min(width * 1.16, height * 0.91);
    }

    function createRenderer() {
        const gl = canvas.getContext('webgl', { antialias: false, depth: false });
        if (!gl) return;
        const size = Math.min(580, Math.max(400, canvas.clientWidth));
        const points = samplePortrait(size);
        const count = points.length / 7;
        if (!count) return;
        const program = gl.createProgram();
        for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
            const shader = gl.createShader(type);
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            gl.attachShader(program, shader);
            gl.deleteShader(shader);
        }
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            gl.deleteProgram(program);
            return;
        }

        gl.useProgram(program);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
        function attribute(name, length, offset) {
            const location = gl.getAttribLocation(program, name);
            gl.enableVertexAttribArray(location);
            gl.vertexAttribPointer(location, length, gl.FLOAT, false, 7 * 4, offset * 4);
        }
        attribute('aPoint', 4, 0);
        attribute('aSeed', 3, 4);

        const scale = gl.getUniformLocation(program, 'uScale');
        const pointSize = gl.getUniformLocation(program, 'uSize');
        const time = gl.getUniformLocation(program, 'uTime');
        const pointer = gl.getUniformLocation(program, 'uPointer');
        const look = gl.getUniformLocation(program, 'uLook');
        return (elapsed, x, y, presence, lookX, lookY) => {
            const dpr = Math.min(window.devicePixelRatio, 2);
            const width = Math.round(canvas.clientWidth * dpr);
            const height = Math.round(canvas.clientHeight * dpr);
            if (canvas.width !== width || canvas.height !== height) {
                canvas.width = width;
                canvas.height = height;
                gl.viewport(0, 0, width, height);
            }
            const side = portraitSize(width, height);
            gl.uniform2f(scale, 2 * side / width, -2 * side / height);
            gl.uniform1f(pointSize, side / size);
            gl.uniform1f(time, elapsed);
            gl.uniform3f(pointer, x, y, presence);
            gl.uniform2f(look, lookX, lookY);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.drawArrays(gl.POINTS, 0, count);
        };
    }

    let draw;
    let frame;
    let inView = false;
    let last = 0;
    let elapsed = 0;
    let target = null;
    let x = 0, y = 0, presence = 0, lookX = 0, lookY = 0;

    function animate(now) {
        frame = requestAnimationFrame(animate);
        // Subtle idle drift only needs 30 fps. Follow input at the display's refresh rate.
        if (elapsed > 1.6 && !target && presence < 0.01 && now - last < 32) return;
        const dt = Math.max(0, (now - last) / 1000);
        last = now;
        elapsed += dt;
        const quick = 1 - Math.exp(-dt * 13);
        const slow = 1 - Math.exp(-dt * 4);
        if (target) {
            x += (target.x - x) * quick;
            y += (target.y - y) * quick;
        }
        presence += ((target ? 1 : 0) - presence) * quick;
        lookX += ((target ? x * 2 : 0) - lookX) * slow;
        lookY += ((target ? y * 2 : 0) - lookY) * slow;
        draw(elapsed, x, y, presence, lookX, lookY);
    }

    function update() {
        cancelAnimationFrame(frame);
        if (!enabled.matches || !inView || document.hidden || !photo.naturalWidth || draw === null) {
            target = null;
            card.classList.remove('has-particles');
            return;
        }
        if (!draw) {
            try {
                draw = createRenderer() ?? null;
            } catch (error) {
                // Direct file previews may block pixel access. Keep the original photo.
                if (error.name !== 'SecurityError') throw error;
                draw = null;
                return;
            }
            if (!draw) return;
            // Let the dust gather during the loader's fade, even on a cached visit.
            const loader = document.querySelector('.site-loader')?.getAnimations()[0];
            if (loader) elapsed = (loader.currentTime - loader.effect.getComputedTiming().endTime) / 1000 + 0.4;
        }
        last = document.timeline.currentTime ?? performance.now();
        draw(elapsed, x, y, presence, lookX, lookY);
        frame = requestAnimationFrame(animate);
        card.classList.add('has-particles');
    }

    function follow(event) {
        if (!draw) return;
        const rect = canvas.getBoundingClientRect();
        const side = portraitSize(rect.width, rect.height);
        target = {
            x: (event.clientX - rect.left - rect.width / 2) / side,
            y: (event.clientY - rect.top - rect.height / 2) / side
        };
        if (presence < 0.01) {
            x = target.x;
            y = target.y;
        }
    }

    function watchPortrait() {
        const controller = new AbortController();
        const { signal } = controller;
        card.addEventListener('pointermove', follow, { signal });
        card.addEventListener('pointerdown', follow, { signal });
        card.addEventListener('pointerleave', () => { target = null; }, { signal });
        card.addEventListener('pointercancel', () => { target = null; }, { signal });
        canvas.addEventListener('webglcontextlost', event => {
            event.preventDefault();
            draw = null;
            update();
        }, { signal });
        canvas.addEventListener('webglcontextrestored', () => {
            draw = undefined;
            update();
        }, { signal });
        photo.addEventListener('load', update, { signal });
        document.addEventListener('visibilitychange', update, { signal });
        const observer = new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting;
            update();
        });
        observer.observe(card);

        return () => {
            controller.abort();
            observer.disconnect();
            inView = false;
            update();
        };
    }

    let stopWatching;
    function syncPortrait() {
        stopWatching?.();
        stopWatching = enabled.matches ? watchPortrait() : undefined;
    }

    enabled.addEventListener('change', syncPortrait);
    syncPortrait();
})();
