'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { PRODUCTS, SIZES, DEFAULT_SHOE_INDEX } from '@/data/products';
import { applyTheme } from '@/data/themes';
import { useStore } from '@/context/StoreContext';
import { formatINR } from '@/lib/format';
import { getMaxBoxAspect, getFitStyles, getShoeImageUrl } from '@/lib/imageFit';
import { FREE_DELIVERY_THRESHOLD } from '@/lib/pricing';
import HexBadge from '@/components/HexBadge';
import ShoeFit from '@/components/ShoeFit';
import HeroSelector from './HeroSelector';
import styles from './hero.module.css';

function splitWords(name) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return [parts[0], ''];
  return [parts[0], parts.slice(1).join(' ')];
}

export default function HeroStage({ onOpenCatalogue }) {
  const {
    activeShoeIdx,
    setActiveShoeIdx,
    preferredSize,
    setPreferredSize,
    addToBag,
    toggleWishlist,
    wishlist,
    summary,
    hydrated,
  } = useStore();

  const [displayIdx, setDisplayIdx] = useState(activeShoeIdx ?? DEFAULT_SHOE_INDEX);
  const displayIdxRef = useRef(activeShoeIdx ?? DEFAULT_SHOE_INDEX);
  const [giantWords, setGiantWords] = useState(() =>
    splitWords((PRODUCTS[activeShoeIdx] || PRODUCTS[DEFAULT_SHOE_INDEX]).name)
  );
  const [gk, setGk] = useState(1);
  const [introDone, setIntroDone] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isPre, setIsPre] = useState(true);
  const [bagAddedToast, setBagAddedToast] = useState(false);

  const stageRef = useRef(null);
  const shoeWrapRef = useRef(null);
  const shoeFloatRef = useRef(null);
  const shadowRef = useRef(null);
  const shoeLayerRefs = useRef([]);
  const giantRef = useRef(null);
  const bKeyRef = useRef(null);
  const bBadgeRef = useRef(null);
  const nameMaskRef = useRef(null);
  const numMaskRef = useRef(null);
  const subMaskRef = useRef(null);

  const busyRef = useRef(false);
  const queuedIdxRef = useRef(null);
  const swapTokenRef = useRef(0);
  const refEmRef = useRef(null);
  const autoplayRef = useRef(null);
  const interactedRef = useRef(false);
  const swipeStartRef = useRef(null);

  const boxAr = useMemo(() => getMaxBoxAspect(PRODUCTS), []);
  const currentProduct = PRODUCTS[displayIdx] || PRODUCTS[DEFAULT_SHOE_INDEX];
  const isWishlisted = hydrated && wishlist.includes(currentProduct.id);

  // Detect prefers-reduced-motion
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Measure "--gk" against "Aero Drift" width in em
  const measureGk = useCallback((modelName) => {
    if (typeof document === 'undefined') return;
    const probe = document.createElement('span');
    probe.style.cssText =
      'position:absolute;visibility:hidden;pointer-events:none;white-space:nowrap;font-family:SG,sans-serif;font-weight:900;letter-spacing:-0.05em;font-size:100px;';
    document.body.appendChild(probe);
    if (!refEmRef.current) {
      probe.textContent = 'Aero Drift';
      refEmRef.current = probe.getBoundingClientRect().width / 100;
    }
    probe.textContent = modelName;
    const curEm = probe.getBoundingClientRect().width / 100;
    document.body.removeChild(probe);
    if (curEm > 0 && refEmRef.current > 0) {
      setGk(Math.min(1, refEmRef.current / curEm));
    }
  }, []);

  useLayoutEffect(() => {
    measureGk(currentProduct.name);
  }, [currentProduct.name, measureGk]);

  useEffect(() => {
    const onResize = () => measureGk(currentProduct.name);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [currentProduct.name, measureGk]);

  const stopAutoplay = useCallback(() => {
    interactedRef.current = true;
    if (autoplayRef.current) {
      clearInterval(autoplayRef.current);
      autoplayRef.current = null;
    }
  }, []);

  const slideTextSwap = (el, newText, reduced) => {
    if (!el) return;
    if (reduced || !el.animate) {
      el.textContent = newText;
      return;
    }
    const outAnim = el.animate(
      [
        { transform: 'translateY(0%)', opacity: 1 },
        { transform: 'translateY(-100%)', opacity: 0 },
      ],
      { duration: 260, easing: 'ease-in', fill: 'forwards' }
    );
    outAnim.onfinish = () => {
      el.textContent = newText;
      outAnim.cancel();
      const inAnim = el.animate(
        [
          { transform: 'translateY(100%)', opacity: 0 },
          { transform: 'translateY(0%)', opacity: 1 },
        ],
        { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
      );
      inAnim.onfinish = () => inAnim.cancel();
    };
  };

  const go = useCallback(
    (nextIdx, fromAutoplay = false) => {
      const clamped = Math.max(0, Math.min(PRODUCTS.length - 1, nextIdx));
      const prevIdx = displayIdxRef.current;
      if (clamped === prevIdx) return;

      if (!fromAutoplay) stopAutoplay();

      if (busyRef.current) {
        queuedIdxRef.current = clamped;
        return;
      }

      const dir = clamped > prevIdx ? 1 : -1;
      const nextProduct = PRODUCTS[clamped];

      displayIdxRef.current = clamped;
      applyTheme(nextProduct.colourway);
      setActiveShoeIdx(clamped);

      if (reducedMotion) {
        setDisplayIdx(clamped);
        setGiantWords(splitWords(nextProduct.name));
        return;
      }

      busyRef.current = true;
      const token = ++swapTokenRef.current;

      const oldLayer = shoeLayerRefs.current[prevIdx];
      const newLayer = shoeLayerRefs.current[clamped];

      // Cancel any leftover WAAPI fill animations on both layers
      oldLayer?.getAnimations?.().forEach((a) => a.cancel());
      newLayer?.getAnimations?.().forEach((a) => a.cancel());

      if (oldLayer && oldLayer.animate) {
        oldLayer.style.opacity = '1';
        const outAnim = oldLayer.animate(
          [
            { transform: 'translateX(0%) rotate(0deg)', opacity: 1 },
            {
              transform: `translateX(${-dir * 34}%) rotate(${-dir * 7}deg)`,
              opacity: 0,
            },
          ],
          { duration: 380, easing: 'cubic-bezier(0.45, 0, 0.55, 1)', fill: 'forwards' }
        );
        outAnim.onfinish = () => {
          oldLayer.style.opacity = '0';
          oldLayer.style.transform = '';
          outAnim.cancel();
        };
      }

      if (newLayer && newLayer.animate) {
        newLayer.style.opacity = '0';
        const inAnim = newLayer.animate(
          [
            {
              transform: `translateX(${dir * 34}%) rotate(${dir * 7}deg)`,
              opacity: 0,
            },
            { transform: 'translateX(0%) rotate(0deg)', opacity: 1 },
          ],
          {
            duration: 820,
            delay: 380,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'both',
          }
        );
        inAnim.onfinish = () => {
          newLayer.style.opacity = '1';
          newLayer.style.transform = '';
          inAnim.cancel();
        };
      }

      // Shadow dip
      if (shadowRef.current && shadowRef.current.animate) {
        shadowRef.current.animate(
          [{ opacity: 1 }, { opacity: 0.35, offset: 0.38 }, { opacity: 1 }],
          { duration: 1100, easing: 'ease-in-out' }
        );
      }

      // Update selector & active index immediately so pill glides right away
      setDisplayIdx(clamped);

      // Text slides
      slideTextSwap(nameMaskRef.current, nextProduct.name, reducedMotion);
      slideTextSwap(numMaskRef.current, nextProduct.number, reducedMotion);
      slideTextSwap(
        subMaskRef.current,
        `${nextProduct.category.toUpperCase()} · ${nextProduct.colourway.toUpperCase()}`,
        reducedMotion
      );

      // Giant name sink & rise
      const giantEl = giantRef.current;
      const oldChars = giantEl
        ? Array.from(giantEl.querySelectorAll(`.${styles.giantWordChar}`))
        : [];
      let sinkEnd = 0;
      oldChars.forEach((ch, k) => {
        const delay = k * 16;
        sinkEnd = Math.max(sinkEnd, delay + 320);
        ch.animate?.(
          [
            { transform: getComputedStyle(ch).transform || 'translateY(0%)' },
            { transform: 'translateY(105%)' },
          ],
          { duration: 320, delay, easing: 'cubic-bezier(0.5, 0, 0.75, 0)', fill: 'forwards' }
        );
      });

      setTimeout(() => {
        if (swapTokenRef.current !== token) return;
        setGiantWords(splitWords(nextProduct.name));

        requestAnimationFrame(() => {
          if (swapTokenRef.current !== token) return;
          const newChars = giantRef.current
            ? Array.from(giantRef.current.querySelectorAll(`.${styles.giantWordChar}`))
            : [];
          newChars.forEach((ch, k) => {
            ch.animate?.(
              [{ transform: 'translateY(105%)' }, { transform: 'translateY(0%)' }],
              {
                duration: 820,
                delay: k * 34,
                easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
                fill: 'backwards',
              }
            );
          });
        });
      }, Math.min(sinkEnd, 380));

      setTimeout(() => {
        busyRef.current = false;
        if (queuedIdxRef.current !== null && queuedIdxRef.current !== clamped) {
          const next = queuedIdxRef.current;
          queuedIdxRef.current = null;
          go(next);
        } else {
          queuedIdxRef.current = null;
        }
      }, 1220);
    },
    [reducedMotion, setActiveShoeIdx, stopAutoplay]
  );

  // Load intro WAAPI timeline
  useEffect(() => {
    if (reducedMotion) {
      setIsPre(false);
      setIntroDone(true);
      return;
    }

    let cancelled = false;
    const runIntro = () => {
      if (cancelled) return;
      setIsPre(false);

      const stage = stageRef.current;
      if (!stage) return;

      const chars = Array.from(stage.querySelectorAll(`.${styles.giantWordChar}`));
      chars.forEach((ch, k) => {
        ch.animate?.(
          [{ transform: 'translateY(105%)' }, { transform: 'translateY(0%)' }],
          {
            duration: 1000,
            delay: 120 + k * 45,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            fill: 'backwards',
          }
        );
      });

      const activeLayer = shoeLayerRefs.current[displayIdx];
      activeLayer?.animate?.(
        [
          { opacity: 0, transform: 'translateY(-14%) scale(0.94) rotate(-4deg)', offset: 0 },
          { opacity: 1, offset: 0.35 },
          { opacity: 1, transform: 'translateY(1.2%) scale(1.005) rotate(0.4deg)', offset: 0.72 },
          { opacity: 1, transform: 'translateY(0) scale(1) rotate(0deg)', offset: 1 },
        ],
        {
          duration: 1500,
          delay: 380,
          easing: 'cubic-bezier(0.33, 1, 0.68, 1)',
          fill: 'backwards',
        }
      );

      shadowRef.current?.animate?.(
        [
          { opacity: 0, transform: 'translate(-50%, -50%) scale(0.5, 0.6)' },
          { opacity: 1, transform: 'translate(-50%, -50%) scale(1, 1)' },
        ],
        { duration: 1300, delay: 520, easing: 'ease-out', fill: 'backwards' }
      );

      const fadeTargets = Array.from(stage.querySelectorAll(`.${styles.fadeTarget}`));
      fadeTargets.forEach((el, k) => {
        el.animate?.(
          [
            { opacity: 0, transform: 'translateY(12px)' },
            { opacity: 1, transform: 'translateY(0)' },
          ],
          {
            duration: 750,
            delay: 620 + Math.min(k, 10) * 55,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'backwards',
          }
        );
      });

      setTimeout(() => {
        if (!cancelled) setIntroDone(true);
      }, 1750);
    };

    const timeout = setTimeout(runIntro, 1800);
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        clearTimeout(timeout);
        requestAnimationFrame(runIntro);
      });
    }

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion]);

  // Idle float & hover parallax (single rAF loop)
  useEffect(() => {
    if (reducedMotion) return;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const stage = stageRef.current;
    if (!stage) return;

    let tx = 0;
    let ty = 0;
    let mx = 0;
    let my = 0;
    let rafId = 0;

    const onMove = (e) => {
      if (!finePointer || window.innerWidth <= 820) return;
      const rect = stage.getBoundingClientRect();
      tx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ty = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    };

    const onLeave = () => {
      tx = 0;
      ty = 0;
    };

    if (finePointer) {
      stage.addEventListener('pointermove', onMove);
      stage.addEventListener('pointerleave', onLeave);
    }

    const start = performance.now();
    const tick = (now) => {
      mx += (tx - mx) * 0.07;
      my += (ty - my) * 0.07;

      const u = Math.min(window.innerWidth / 1440, window.innerHeight / 900);
      const isMobile = window.innerWidth <= 820 || window.innerWidth <= window.innerHeight;

      if (!isMobile) {
        const pxEls = stage.querySelectorAll('.px');
        pxEls.forEach((el) => {
          const d = Number(el.getAttribute('data-d')) || 0;
          el.style.translate = `${(-mx * d * u).toFixed(2)}px ${(-my * d * 0.6 * u).toFixed(2)}px`;
        });
      }

      const bob = introDone ? Math.sin(((now - start) * 2 * Math.PI) / 4200) : 0;

      if (shoeFloatRef.current) {
        if (isMobile) {
          shoeFloatRef.current.style.transform = `translate3d(0, ${(bob * -5 * u).toFixed(2)}px, 0)`;
        } else {
          shoeFloatRef.current.style.transform = `translate3d(${(mx * 8 * u).toFixed(2)}px, ${(bob * -7 * u).toFixed(2)}px, 0) rotateY(${(mx * 9).toFixed(2)}deg) rotateX(${(-my * 5).toFixed(2)}deg)`;
        }
      }

      if (shadowRef.current && introDone) {
        shadowRef.current.style.scale = `${(1 + bob * 0.05).toFixed(4)} 1`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerleave', onLeave);
    };
  }, [introDone, reducedMotion]);

  // Autoplay after intro until first user interaction
  useEffect(() => {
    if (!introDone || reducedMotion || interactedRef.current) return;
    autoplayRef.current = setInterval(() => {
      const next = (displayIdxRef.current + 1) % PRODUCTS.length;
      go(next, true);
    }, 4200);
    return () => {
      if (autoplayRef.current) clearInterval(autoplayRef.current);
    };
  }, [introDone, reducedMotion, go]);

  // Add to bag with Bezier flyer animation
  const handleAddToBag = useCallback(() => {
    stopAutoplay();
    addToBag(currentProduct.id, preferredSize, 1);
    setBagAddedToast(true);
    setTimeout(() => setBagAddedToast(false), 1800);

    const wrap = shoeWrapRef.current;
    const key = bKeyRef.current;
    if (reducedMotion || !wrap || !key || !document.body) return;

    const startRect = wrap.getBoundingClientRect();
    const endRect = key.getBoundingClientRect();
    const startX = startRect.left;
    const startY = startRect.top;
    const endX = endRect.left + endRect.width / 2 - startRect.width / 2;
    const endY = endRect.top + endRect.height / 2 - startRect.height / 2;
    const ctrlX = (startX + endX) / 2 + (endX - startX) * 0.1;
    const ctrlY = Math.min(startY, endY) - 160;

    const flyer = document.createElement('div');
    flyer.className = styles.flyer;
    flyer.style.left = `${startX}px`;
    flyer.style.top = `${startY}px`;
    flyer.style.width = `${startRect.width}px`;
    flyer.style.height = `${startRect.height}px`;

    const { boxStyle, imgStyle } = getFitStyles(currentProduct, boxAr);
    const fitDiv = document.createElement('div');
    Object.assign(fitDiv.style, boxStyle);
    const img = document.createElement('img');
    img.src = getShoeImageUrl(
      currentProduct.resultUrl,
      currentProduct.sourceType === 'sheet' ? 1600 : 800
    );
    img.alt = '';
    Object.assign(img.style, imgStyle);
    fitDiv.appendChild(img);
    flyer.appendChild(fitDiv);
    document.body.appendChild(flyer);

    const frames = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const omt = 1 - t;
      const x = omt * omt * startX + 2 * omt * t * ctrlX + t * t * endX - startX;
      const y = omt * omt * startY + 2 * omt * t * ctrlY + t * t * endY - startY;
      const scale = 1 - 0.9 * t;
      const rot = -18 * t;
      frames.push({
        transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${scale.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`,
        opacity: t > 0.92 ? 0 : 1,
      });
    }

    const anim = flyer.animate(frames, {
      duration: 950,
      easing: 'cubic-bezier(0.45, 0, 0.35, 1)',
      fill: 'forwards',
    });

    anim.onfinish = () => {
      flyer.remove();
      key.animate?.(
        [
          { transform: 'scale(1)' },
          { transform: 'scale(1.28, 0.8)', offset: 0.3 },
          { transform: 'scale(0.9, 1.1)', offset: 0.65 },
          { transform: 'scale(1)' },
        ],
        { duration: 520, easing: 'ease-out' }
      );
      bBadgeRef.current?.animate?.(
        [{ transform: 'scale(0)' }, { transform: 'scale(1.35)', offset: 0.55 }, { transform: 'scale(1)' }],
        { duration: 480, easing: 'ease-out' }
      );
    };
  }, [addToBag, boxAr, currentProduct, preferredSize, reducedMotion, stopAutoplay]);

  // Keyboard shortcuts: Left/Right arrows + B (Add to bag) + Y (Wishlist)
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft') {
        go(displayIdx - 1);
      } else if (e.key === 'ArrowRight') {
        go(displayIdx + 1);
      } else if (e.key === 'b' || e.key === 'B') {
        handleAddToBag();
      } else if (e.key === 'y' || e.key === 'Y') {
        stopAutoplay();
        toggleWishlist(currentProduct.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentProduct.id, displayIdx, go, handleAddToBag, stopAutoplay, toggleWishlist]);

  const subtotal = hydrated ? summary.subtotal : 0;
  const freePct = Math.min(100, Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100));
  const itemCount = hydrated ? summary.itemCount : 0;

  return (
    <section
      ref={stageRef}
      className={`${styles.stage} ${isPre ? styles.pre : ''}`}
      aria-label="Aero Drift Sneaker Colourway Showcase"
      onTouchStart={(e) => {
        const t = e.touches[0];
        swipeStartRef.current = { x: t.clientX, y: t.clientY };
      }}
      onTouchEnd={(e) => {
        if (!swipeStartRef.current) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - swipeStartRef.current.x;
        const dy = t.clientY - swipeStartRef.current.y;
        swipeStartRef.current = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
          go(displayIdx + (dx < 0 ? 1 : -1));
        }
      }}
    >
      {/* Top-Left Price & Quick Size Selector (Low-friction 1-click Add) */}
      <div className={`${styles.heroTag} ${styles.tl} ${styles.fadeTarget} px`} data-d="8">
        <div className={styles.heroPriceCard}>
          <div className={styles.heroPriceRow}>
            <span className={styles.heroPrice}>{formatINR(currentProduct.price)}</span>
            <span className={styles.heroMrp}>{formatINR(currentProduct.mrp)}</span>
            <span className={styles.heroDisc}>{currentProduct.discountPct}% OFF</span>
          </div>
          <div className={styles.heroSizeRow} role="group" aria-label="Quick UK size select">
            {SIZES.map((sz) => (
              <button
                key={sz}
                type="button"
                className={styles.heroSizeBtn}
                data-active={preferredSize === sz}
                onClick={() => {
                  stopAutoplay();
                  setPreferredSize(sz);
                }}
              >
                {sz.replace('UK ', '')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Top-Right Product Panel */}
      <div className={`${styles.prod} ${styles.tr} px`} data-d="8">
        <div className={`${styles.sneakersTitle} ${styles.fadeTarget}`}>SNEAKERS</div>
        <div className={styles.prodList}>
          <div className={`${styles.headRow} ${styles.fadeTarget}`}>
            <HexBadge className={styles.hexHead}>
              <span ref={numMaskRef} className={styles.slideMask}>
                {currentProduct.number}
              </span>
            </HexBadge>
            <div className={styles.headText}>
              <span className={styles.slideMask}>
                <span ref={nameMaskRef} className={styles.modelName}>
                  {currentProduct.name}
                </span>
              </span>
              <span className={styles.slideMask}>
                <span ref={subMaskRef} className={styles.modelSub}>
                  {currentProduct.category.toUpperCase()} ·{' '}
                  {currentProduct.colourway.toUpperCase()}
                </span>
              </span>
            </div>
          </div>

          <div className={`${styles.featRow} ${styles.fadeTarget}`}>
            <HexBadge className={styles.hexFeat}>
              <svg className={styles.featIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z" />
              </svg>
            </HexBadge>
            <div>
              <div className={styles.featTitle}>Plushfoam sole</div>
              <div className={styles.featSub}>CUSHION</div>
            </div>
          </div>

          <div className={`${styles.featRow} ${styles.fadeTarget}`}>
            <HexBadge className={styles.hexFeat}>
              <svg className={styles.featIcon} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                {[5, 12, 19].map((cx) =>
                  [5, 12, 19].map((cy) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.5" />)
                )}
                <circle cx="8.5" cy="8.5" r="1.5" />
                <circle cx="15.5" cy="8.5" r="1.5" />
                <circle cx="8.5" cy="15.5" r="1.5" />
                <circle cx="15.5" cy="15.5" r="1.5" />
              </svg>
            </HexBadge>
            <div>
              <div className={styles.featTitle}>Breathable knit</div>
              <div className={styles.featSub}>UPPER</div>
            </div>
          </div>

          <div className={`${styles.featRow} ${styles.fadeTarget}`}>
            <HexBadge className={styles.hexFeat}>
              <svg className={styles.featIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z" />
                <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
              </svg>
            </HexBadge>
            <div>
              <div className={styles.featTitle}>Recycled laces</div>
              <div className={styles.featSub}>ECO</div>
            </div>
          </div>
        </div>
      </div>

      {/* Hero Center Box (Mobile grid wrapper, transparent on desktop) */}
      <div className={styles.heroBoxMobile}>
        {/* Giant Split Name */}
        <div
          ref={giantRef}
          className={`${styles.giant} ${styles.c} px`}
          data-d="14"
          style={{ '--gk': gk }}
          aria-hidden="true"
        >
          <span className={styles.giantWord}>
            {giantWords[0].split('').map((ch, idx) => (
              <span key={`w1-${idx}`} className={styles.giantWordChar}>
                {ch}
              </span>
            ))}
          </span>
          {giantWords[1] && <span className={styles.giantSpacer} />}
          {giantWords[1] && (
            <span className={styles.giantWord}>
              {giantWords[1].split('').map((ch, idx) => (
                <span key={`w2-${idx}`} className={styles.giantWordChar}>
                  {ch}
                </span>
              ))}
            </span>
          )}
        </div>

        {/* Soft Floor Shadow */}
        <div ref={shadowRef} className={`${styles.shadow} ${styles.c}`} aria-hidden="true" />

        {/* 12-Layer Floating Sneaker */}
        <div
          ref={shoeWrapRef}
          className={`${styles.shoeWrap} ${styles.c}`}
          style={{ height: `calc(var(--sw) / ${boxAr.toFixed(4)})` }}
        >
          <div ref={shoeFloatRef} className={styles.shoeFloat}>
            {PRODUCTS.map((p, idx) => (
              <div
                key={p.id}
                ref={(el) => {
                  shoeLayerRefs.current[idx] = el;
                }}
                className={styles.shoeLayer}
                data-active={idx === displayIdx}
              >
                <ShoeFit product={p} boxAr={boxAr} width={1600} priority={idx === displayIdx} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 12-Thumbnail Selector */}
      <HeroSelector
        products={PRODUCTS}
        activeIdx={displayIdx}
        onSelect={(idx) => go(idx)}
        onStep={(delta) => go(displayIdx + delta)}
        reducedMotion={reducedMotion}
      />

      {/* Bottom-Left Tagline */}
      <p className={`${styles.desc} ${styles.bl} ${styles.fadeTarget} px`} data-d="6">
        {currentProduct.tagline}
      </p>

      {/* Bottom-Center Free Shipping Progress (₹999 Rule) */}
      <div className={`${styles.ship} ${styles.bc} ${styles.fadeTarget} px`} data-d="6">
        <div className={styles.cubeHex} aria-hidden="true">
          <HexBadge style={{ width: '100%', height: '100%' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M12 2L21 7V17L12 22L3 17V7L12 2Z" fill="var(--esp)" stroke="var(--gold)" strokeWidth="1.6" />
              <path d="M12 22V12M12 12L21 7M12 12L3 7" stroke="var(--gold)" strokeWidth="1.6" />
            </svg>
          </HexBadge>
          <span className={styles.cubeNub} />
        </div>

        <div className={styles.shipBar}>
          <div
            className={styles.shipFill}
            style={{ width: `${Math.max(12, freePct)}%` }}
          >
            <span className={styles.shipTip} />
          </div>
          <span className={styles.shipText}>
            {formatINR(subtotal)}{' '}
            <span className={styles.shipTarget}>/ {formatINR(FREE_DELIVERY_THRESHOLD)}</span>
          </span>
        </div>

        <span className={styles.shipLabel}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="1" y="3" width="15" height="13" rx="2" />
            <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
            <circle cx="5.5" cy="18.5" r="2.5" />
            <circle cx="18.5" cy="18.5" r="2.5" />
          </svg>
          {subtotal >= FREE_DELIVERY_THRESHOLD ? 'You ship free!' : 'free shipping'}
        </span>
      </div>

      {/* Bottom Actions */}
      <div className={styles.mobileActions}>
        <button
          type="button"
          className={`${styles.actionBtn} ${styles.actExplore} ${styles.bl} ${styles.fadeTarget} px`}
          data-d="6"
          onClick={onOpenCatalogue}
        >
          <span className={styles.explorePill}>
            Explore All 12 ↓
          </span>
        </button>

        <button
          type="button"
          className={`${styles.actionBtn} ${styles.actWishlist} ${styles.bc} ${styles.fadeTarget} px`}
          data-d="6"
          onClick={() => {
            stopAutoplay();
            toggleWishlist(currentProduct.id);
          }}
        >
          <span className={styles.keyCircle}>Y</span>
          <span>{isWishlisted ? 'Saved ♥' : 'Wishlist'}</span>
        </button>

        <button
          type="button"
          className={`${styles.actionBtn} ${styles.actBag} ${styles.br} ${styles.fadeTarget} px`}
          data-d="6"
          onClick={handleAddToBag}
        >
          <span ref={bKeyRef} className={styles.keyCircle}>
            B
            {itemCount > 0 && (
              <span ref={bBadgeRef} className={styles.keyBadge}>
                {itemCount}
              </span>
            )}
          </span>
          <span>
            {bagAddedToast
              ? `Added (${preferredSize}) ✓`
              : `Add to bag · ${formatINR(currentProduct.price)}`}
          </span>
        </button>
      </div>
    </section>
  );
}
