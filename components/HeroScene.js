'use client';

import { useEffect, useRef, useState } from 'react';

const modelSrc = '/editorial/lojanias-texturas-realistas.glb';
const animationSrc = '/editorial/lojanias-orbita-compatible.webp';
const posterSrc = '/editorial/lojanias-texturas-realistas.webp';
const productAlt = 'Funda de café Lojanías de 400 g junto a una taza de vidrio con espresso';

export function HeroScene({ children, footer }) {
  const canvas = useRef(null);
  const product = useRef(null);
  const [ready, setReady] = useState(false);
  const [animateFallback, setAnimateFallback] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let dispose;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => setAnimateFallback(!motion.matches);
    updateMotion();
    motion.addEventListener('change', updateMotion);

    import('@/lib/hero-scene').then(({ mountHeroScene }) => {
      if (cancelled) return;
      dispose = mountHeroScene(canvas.current, product.current, modelSrc, setReady);
    }).catch(() => {
      // Keep the product and finca photos visible if WebGL is unavailable.
    });

    return () => {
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
          data-motion={animateFallback && !ready} />
        <canvas ref={canvas} className="sf-hero-canvas" data-ready={ready} />
      </div>
      <div className="sf-width sf-hero-stage">
        {children}
        <figure
          ref={product}
          className="sf-hero-product"
          data-ready={ready}
          tabIndex={ready ? 0 : undefined}
          aria-label={ready ? productAlt + '. Arrastra o usa las flechas para girar la escena.' : undefined}
        >
          <img src={animateFallback && !ready ? animationSrc : posterSrc} alt={ready ? '' : productAlt} fetchPriority="high" />
        </figure>
        {footer}
      </div>
    </>
  );
}
