'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';

const mainLinks = [
  ['Inicio', '#inicio'],
  ['Catálogo', '#coleccion'],
  ['Contacto', '#contacto'],
  ['Blog', '#blog'],
  ['Menú Cafetería', '#menu-cafeteria'],
  ['Empresas y eventos', '#empresas-y-eventos']
];
export function StoreHeader({ brand, count, onHome = false, onCart = false }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();
  const menuButton = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  return (
    <header className="sf-header">
      <div className="sf-width sf-header-inner">
        <a href={onHome ? '#inicio' : '/'} className="sf-logo" onClick={() => setMenuOpen(false)}>
          <img src="/brand/lojanias-wordmark-hero-cream.png" alt={brand.name} width="926" height="252" />
        </a>
        <button
          ref={menuButton}
          type="button"
          className="sf-menu-toggle"
          aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={menuOpen}
          aria-controls={menuId}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span aria-hidden="true" /><span aria-hidden="true" /><span aria-hidden="true" />
        </button>
        <div
          id={menuId}
          className={`sf-header-links${menuOpen ? ' is-open' : ''}`}
          onClick={(event) => {
            if (event.target.closest('a')) setMenuOpen(false);
          }}
        >
          <nav className="sf-main-nav" aria-label="Navegación principal">
            {mainLinks.map(([label, hash]) => onHome ? (
              <a key={hash} href={hash}>{label}</a>
            ) : (
              <Link key={hash} href={`/${hash}`}>{label}</Link>
            ))}
          </nav>
          <nav className="sf-store-nav" aria-label="Accesos a la tienda">
            {onHome ? <a href="#buscar">Buscar</a> : <Link href="/#buscar">Buscar</Link>}
            <Link href="/admin" prefetch={false}>Cuenta</Link>
            <Link href="/carrito" aria-current={onCart ? 'page' : undefined}>
              Carrito{count > 0 && ` (${count})`}
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
}
