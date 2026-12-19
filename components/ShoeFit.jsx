import { getFitStyles, getShoeImageUrl } from '@/lib/imageFit';

export default function ShoeFit({
  product,
  boxAr = null,
  width = 420,
  className = '',
  priority = false,
}) {
  if (!product) return null;
  const imgWidth = product.sourceType === 'sheet' ? (width > 800 ? 3504 : 1600) : width;
  const src = getShoeImageUrl(product.resultUrl, imgWidth);
  const { boxStyle, imgStyle } = getFitStyles(product, boxAr);

  return (
    <div className={className} style={boxStyle}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={`${product.name} (${product.colourway})`}
        style={imgStyle}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
      />
    </div>
  );
}
