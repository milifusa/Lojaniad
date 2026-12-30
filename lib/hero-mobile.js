import * as THREE from 'three';

const videoUrl = '/editorial/lojanias-orbita-60.mp4';

// The H.264 frame packs RGB above its alpha mask. Mobile hardware decodes the
// orbit; one inexpensive shader restores transparency and turns the landscape.
// This avoids the extra render passes required by the cup's physical glass.
export function mountHeroMobile(canvas, anchor, _modelUrl, onReady) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const video = document.createElement('video');
  video.muted = video.defaultMuted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.disablePictureInPicture = true;
  video.setAttribute('aria-hidden', 'true');
  video.className = 'sf-hero-video-source';
  video.src = videoUrl;
  canvas.parentElement.append(video);

  let disposed = false;
  let loaded = false;
  let visible = false;
  let frame = 0;
  let videoFrame = 0;
  let failed = false;
  let sampleStart = 0;
  let sampleFrames = 0;
  const textures = [];
  const videoTexture = new THREE.VideoTexture(video);
  textures.push(videoTexture);
  const uniforms = {
    orbit: { value: videoTexture },
    panorama: { value: null },
    roastery: { value: null },
    productRect: { value: new THREE.Vector4() },
    aspect: { value: 1 },
    roasteryRatio: { value: new THREE.Vector2(1, 1) },
    progress: { value: 0 }
  };
  const geometry = new THREE.PlaneGeometry(2, 2);
  const material = new THREE.RawShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      precision mediump float;
      attribute vec3 position;
      attribute vec2 uv;
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }
    `,
    fragmentShader: `
      precision mediump float;
      uniform sampler2D orbit;
      uniform sampler2D panorama;
      uniform sampler2D roastery;
      uniform vec4 productRect;
      uniform vec2 roasteryRatio;
      uniform float aspect;
      uniform float progress;
      varying vec2 vUv;
      const float pi = 3.14159265;
      void main() {
        float turn = progress - sin(progress * 2. * pi) / (2. * pi);
        float angle = .14 + 2. * pi * turn + 2.55;
        vec3 ray = normalize(vec3((vUv.x - .5) * aspect * .768, (vUv.y - .5) * .768 - .17, -1.));
        ray.xz = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * ray.xz;
        vec2 skyUv = vec2(fract(atan(ray.z, ray.x) / (2. * pi) + .5), asin(ray.y) / pi + .5);
        vec3 background = texture2D(panorama, skyUv).rgb;
        float reveal = clamp((progress - .61) / .33, 0., 1.);
        reveal = reveal * reveal * reveal * (reveal * (reveal * 6. - 15.) + 10.);
        vec2 photoUv = (vUv - .5) * roasteryRatio / (1.09 - .09 * reveal) + .5;
        background = mix(background, texture2D(roastery, photoUv).rgb, reveal);
        vec2 uv = (vUv - productRect.xy) / productRect.zw;
        vec3 color = texture2D(orbit, vec2(uv.x, .5 + uv.y * .5)).rgb;
        float alpha = texture2D(orbit, vec2(uv.x, uv.y * .5)).r;
        alpha *= step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
        gl_FragColor = vec4(mix(background, color, alpha), 1.);
      }
    `
  });
  const plane = new THREE.Mesh(geometry, material);
  plane.frustumCulled = false;
  scene.add(plane);

  function draw() {
    if (!loaded || disposed || failed) return;
    uniforms.progress.value = motion.matches ? 0 : Math.min(video.currentTime / 6, 1);
    renderer.render(scene, camera);
  }

  function measure() {
    if (!loaded || disposed) return;
    const bounds = canvas.getBoundingClientRect();
    const product = anchor.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    renderer.setSize(bounds.width, bounds.height, false);
    // Contain the square orbit in the same box as the high-resolution poster.
    const size = Math.min(product.width, product.height);
    uniforms.productRect.value.set(
      (product.left + (product.width - size) / 2 - bounds.left) / bounds.width,
      1 - (product.top + (product.height + size) / 2 - bounds.top) / bounds.height,
      size / bounds.width,
      size / bounds.height
    );
    uniforms.aspect.value = bounds.width / bounds.height;
    const photo = uniforms.roastery.value.image;
    const ratio = (bounds.width / bounds.height) / (photo.width / photo.height);
    uniforms.roasteryRatio.value.set(Math.min(1, ratio), Math.min(1, 1 / ratio));
    draw();
  }

  function stop() {
    video.pause();
    cancelAnimationFrame(frame);
    if (videoFrame) video.cancelVideoFrameCallback?.(videoFrame);
    frame = videoFrame = 0;
    sampleStart = sampleFrames = 0;
  }

  function tick(now) {
    frame = videoFrame = 0;
    if (disposed || video.paused || video.ended) return;
    draw();
    if (!sampleStart) sampleStart = now;
    else sampleFrames += 1;
    if (now - sampleStart >= 1000) {
      canvas.dataset.frameRate = String(Math.round(sampleFrames * 1000 / (now - sampleStart)));
      sampleStart = now;
      sampleFrames = 0;
    }
    schedule();
  }

  function schedule() {
    if (video.requestVideoFrameCallback) videoFrame = video.requestVideoFrameCallback(tick);
    else frame = requestAnimationFrame(tick);
  }

  function fail() {
    if (disposed || failed) return;
    failed = true;
    stop();
    onReady(false);
  }

  function syncPlayback() {
    if (!loaded || disposed || failed) return;
    stop();
    if (motion.matches) {
      video.currentTime = 0;
      draw();
    } else if (visible && !document.hidden && !video.ended) {
      video.play().then(() => { if (!disposed && !video.paused) schedule(); }).catch(fail);
    }
  }

  function contextLost(event) { event.preventDefault(); fail(); }
  const resize = new ResizeObserver(measure);
  resize.observe(canvas);
  resize.observe(anchor);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  });
  intersection.observe(canvas);
  motion.addEventListener('change', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);
  canvas.addEventListener('webglcontextlost', contextLost);
  video.addEventListener('error', fail);
  video.addEventListener('ended', draw);
  video.addEventListener('seeked', draw);

  const loader = new THREE.TextureLoader();
  const loadTexture = async (url) => {
    const texture = await loader.loadAsync(url);
    if (disposed) texture.dispose();
    else textures.push(texture);
    return texture;
  };
  const videoReady = new Promise((resolve, reject) => {
    video.addEventListener('loadeddata', resolve, { once: true });
    video.addEventListener('error', reject, { once: true });
    video.load();
  });
  Promise.all([
    loadTexture('/editorial/finca-panorama.webp'),
    loadTexture('/editorial/tostadora.webp'),
    videoReady
  ]).then(([panorama, roastery]) => {
    if (disposed || failed) return;
    uniforms.panorama.value = panorama;
    uniforms.roastery.value = roastery;
    loaded = true;
    measure();
    onReady(true);
    syncPlayback();
  }).catch(fail);

  return () => {
    disposed = true;
    stop();
    resize.disconnect();
    intersection.disconnect();
    motion.removeEventListener('change', syncPlayback);
    document.removeEventListener('visibilitychange', syncPlayback);
    canvas.removeEventListener('webglcontextlost', contextLost);
    video.removeEventListener('error', fail);
    video.removeEventListener('ended', draw);
    video.removeEventListener('seeked', draw);
    video.removeAttribute('src');
    video.load();
    video.remove();
    for (const texture of textures) texture.dispose();
    geometry.dispose();
    material.dispose();
    renderer.dispose();
    delete canvas.dataset.frameRate;
  };
}
