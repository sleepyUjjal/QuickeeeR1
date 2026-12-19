export function getShoeImageUrl(resultUrl, width = 1600) {
  return `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(resultUrl)}&w=${width}&q=85`;
}

export function getShoeAspect(product) {
  const [x0, y0, x1, y1] = product.bbox;
  const bw = x1 - x0;
  const bh = y1 - y0;
  return (bw * product.sourceW) / (bh * product.sourceH);
}

export function getMaxBoxAspect(products) {
  return products.reduce((max, p) => Math.max(max, getShoeAspect(p)), 1);
}

/**
 * Returns CSS style objects for the .fit container and inner <img> so the shoe's
 * alpha bounding box fills the container and aligns soles along the same baseline.
 */
export function getFitStyles(product, boxAr = null) {
  const [x0, y0, x1, y1] = product.bbox;
  const bw = x1 - x0;
  const bh = y1 - y0;
  const ar = getShoeAspect(product);

  let boxStyle;
  if (boxAr) {
    if (ar >= boxAr) {
      const hPct = (boxAr / ar) * 100;
      boxStyle = {
        position: 'absolute',
        left: '0%',
        width: '100%',
        height: `${hPct}%`,
        top: `${100 - hPct}%`,
        overflow: 'hidden',
      };
    } else {
      const wPct = (ar / boxAr) * 100;
      boxStyle = {
        position: 'absolute',
        top: '0%',
        height: '100%',
        width: `${wPct}%`,
        left: `${(100 - wPct) / 2}%`,
        overflow: 'hidden',
      };
    }
  } else {
    boxStyle = {
      position: 'relative',
      width: '100%',
      paddingTop: `${100 / ar}%`,
      overflow: 'hidden',
    };
  }

  const imgStyle = {
    position: 'absolute',
    width: `${(100 / bw).toFixed(4)}%`,
    height: `${(100 / bh).toFixed(4)}%`,
    left: `${((-x0 / bw) * 100).toFixed(4)}%`,
    top: `${((-y0 / bh) * 100).toFixed(4)}%`,
    maxWidth: 'none',
    pointerEvents: 'none',
    userSelect: 'none',
  };

  return { boxStyle, imgStyle, ar };
}
