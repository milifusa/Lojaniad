'use client';

import { useEffect, useRef, useState } from 'react';

const modelSrc = '/editorial/lojanias-texturas-realistas.glb';
const animationSrc = '/editorial/lojanias-orbita-hd.webp';
const posterSrc = '/editorial/lojanias-orbita-hd-poster.webp';
const productAlt = 'Funda de café Lojanías de 400 g junto a una taza de vidrio con espresso';

export function HeroScene({ children, footer }) {
  const canvas = useRef(null);
  const product = useRef(null);
  const [ready, setReady] = useState(false);
  const [animateFallback, setAnimateFallback] = useState(false);
  const [fallbackNeeded, setFallbackNeeded] = useState(false);
  const [interactive, setInteractive] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let dispose;
    const mobile = window.matchMedia('(max-width: 768px), (pointer: coarse)').matches;
    setInteractive(!mobile);
    const fallbackTimer = window.setTimeout(() => {
      if (!cancelled) setFallbackNeeded(true);
    }, mobile ? 9000 : 3500);
    const sceneReady = (value) => {
      if (cancelled) return;
      setReady(value);
      if (value) window.clearTimeout(fallbackTimer);
      else setFallbackNeeded(true);
    };
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => setAnimateFallback(!motion.matches);
    updateMotion();
    motion.addEventListener('change', updateMotion);

    const sceneModule = mobile ? import('@/lib/hero-mobile') : import('@/lib/hero-scene');
    sceneModule.then((module) => {
      if (cancelled) return;
      const mount = mobile ? module.mountHeroMobile : module.mountHeroScene;
      dispose = mount(canvas.current, product.current, modelSrc, sceneReady);
    }).catch(() => {
      if (!cancelled) setFallbackNeeded(true);
    });

    return () => {
      window.clearTimeout(fallbackTimer);
      motion.removeEventListener('change', updateMotion);
      cancelled = true;
      dispose?.();
    };
  }, []);

  return (
    <>
      <div className="sf-hero-landscape" aria-hidden="true">
        <img src="/editorial/finca-cafetera.webp" alt="" fetchPriority="high" />
        <img className="sf-hero-fallback-roastery" src="/editorial/tostadora.webp" alt=""
          data-motion={animateFallback && fallbackNeeded && !ready} />
        <canvas ref={canvas} className="sf-hero-canvas" data-ready={ready} />
      </div>
      <div className="sf-width sf-hero-stage">
        {children}
        <figure
          ref={product}
          className="sf-hero-product"
          data-ready={ready}
          data-interactive={interactive && ready}
          tabIndex={ready && interactive ? 0 : undefined}
          aria-label={ready ? productAlt + (interactive ? '. Arrastra o usa las flechas para girar la escena.' : '') : undefined}
        >
          <img src={animateFallback && fallbackNeeded && !ready ? animationSrc : posterSrc} alt={ready ? '' : productAlt} fetchPriority="high" />
        </figure>
        {footer}
      </div>
    </>
  );
}
