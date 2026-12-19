'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import ShoeFit from '@/components/ShoeFit';
import styles from './hero.module.css';

export default function HeroSelector({
  products,
  activeIdx,
  onSelect,
  onStep,
  reducedMotion,
}) {
  const railRef = useRef(null);
  const trackRef = useRef(null);
  const pillRef = useRef(null);
  const thumbRefs = useRef([]);

  const syncRailAndPill = (instant = false) => {
    const rail = railRef.current;
    const track = trackRef.current;
    const pill = pillRef.current;
    const thumb = thumbRefs.current[activeIdx];
    if (!rail || !track || !pill || !thumb) return;

    const thumbCentre = thumb.offsetLeft + thumb.offsetWidth / 2;
    const viewW = rail.clientWidth;
    const trackW = track.scrollWidth;
    const maxOffset = Math.max(0, trackW - viewW);
    const offset = Math.max(0, Math.min(thumbCentre - viewW / 2, maxOffset));

    if (instant || reducedMotion) {
      track.style.transition = 'none';
      track.style.transform = `translateX(${-offset}px)`;
      requestAnimationFrame(() => {
        track.style.transition = '';
      });
    } else {
      track.style.transform = `translateX(${-offset}px)`;
    }

    const targetX = thumbCentre - pill.offsetWidth / 2;
    if (instant || reducedMotion || !pill.animate) {
      pill.style.transform = `translateX(${targetX}px)`;
    } else {
      const currentTransform = getComputedStyle(pill).transform;
      const fromTransform =
        currentTransform && currentTransform !== 'none'
          ? currentTransform
          : `translateX(${targetX}px)`;
      const anim = pill.animate(
        [{ transform: fromTransform }, { transform: `translateX(${targetX}px)` }],
        {
          duration: 750,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'forwards',
        }
      );
      anim.onfinish = () => {
        pill.style.transform = `translateX(${targetX}px)`;
        anim.cancel();
      };
    }
  };

  useLayoutEffect(() => {
    syncRailAndPill(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIdx, reducedMotion]);

  useEffect(() => {
    const onResize = () => syncRailAndPill(true);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIdx, reducedMotion]);

  return (
    <div className={`${styles.sel} ${styles.c} px`} data-d="5">
      <button
        type="button"
        className={`${styles.arrowBtn} ${styles.fadeTarget}`}
        aria-label="Previous sneaker"
        disabled={activeIdx === 0}
        onClick={() => onStep(-1)}
      >
        <svg className={styles.arrowIcon} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M15 5l-7 7 7 7"
            stroke="currentColor"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <div ref={railRef} className={styles.rail}>
        <div ref={trackRef} className={styles.track}>
          <div ref={pillRef} className={`${styles.pill} ${styles.fadeTarget}`} aria-hidden="true">
            <div className={styles.pillGlyph}>
              <div className={styles.pillRing} />
            </div>
            <span className={styles.pillLabel}>Select</span>
          </div>

          {products.map((product, idx) => {
            const selected = idx === activeIdx;
            return (
              <button
                key={product.id}
                ref={(el) => {
                  thumbRefs.current[idx] = el;
                }}
                type="button"
                className={`${styles.thumbBtn} ${styles.fadeTarget}`}
                data-selected={selected}
                aria-label={`Select ${product.name} (${product.colourway})`}
                aria-current={selected ? 'true' : undefined}
                onClick={() => onSelect(idx)}
              >
                {product.isNew && <span className={styles.newDot} aria-hidden="true" />}
                <span className={styles.thumbDisc}>
                  <span className={styles.thumbShoe}>
                    <ShoeFit product={product} width={420} />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        className={`${styles.arrowBtn} ${styles.fadeTarget}`}
        aria-label="Next sneaker"
        disabled={activeIdx === products.length - 1}
        onClick={() => onStep(1)}
      >
        <svg className={styles.arrowIcon} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M9 5l7 7-7 7"
            stroke="currentColor"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );
}
