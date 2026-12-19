export const SIZES = ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'];

const SHEET_A =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_111544_6033edfa-72b6-4565-bea5-98af606a7577.png';
const SHEET_B =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_071531_25726926-dfbe-42fd-9a1b-4d359b7cbfd6.png';
const SINGLE_VOLT =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261206_064931_d6df0d15-119a-4b3c-92ab-fa3f5edaa476.png';

// Reusable cropped shoe artwork. `imageIndex` on each colourway points here.
const IMAGE_REFS = [
  {
    sourceType: 'sheet',
    sourceW: 3504,
    sourceH: 2336,
    bbox: [0.3516, 0.0582, 0.6364, 0.4401],
    resultUrl: SHEET_A,
  },
  {
    sourceType: 'sheet',
    sourceW: 3504,
    sourceH: 2336,
    bbox: [0.6815, 0.5214, 0.9823, 0.9264],
    resultUrl: SHEET_B,
  },
  {
    sourceType: 'sheet',
    sourceW: 3504,
    sourceH: 2336,
    bbox: [0.3482, 0.0539, 0.6501, 0.4572],
    resultUrl: SHEET_B,
  },
  {
    sourceType: 'single',
    sourceW: 2048,
    sourceH: 1360,
    bbox: [0.166, 0.0824, 0.832, 0.9294],
    resultUrl: SINGLE_VOLT,
  },
  {
    sourceType: 'sheet',
    sourceW: 3504,
    sourceH: 2336,
    bbox: [0.016, 0.0557, 0.3168, 0.4572],
    resultUrl: SHEET_B,
  },
  {
    sourceType: 'sheet',
    sourceW: 3504,
    sourceH: 2336,
    bbox: [0.0297, 0.0591, 0.3162, 0.4392],
    resultUrl: SHEET_A,
  },
  {
    sourceType: 'sheet',
    sourceW: 3504,
    sourceH: 2336,
    bbox: [0.0291, 0.5248, 0.3162, 0.9084],
    resultUrl: SHEET_A,
  },
  {
    sourceType: 'sheet',
    sourceW: 3504,
    sourceH: 2336,
    bbox: [0.3482, 0.5214, 0.6501, 0.9255],
    resultUrl: SHEET_B,
  },
  {
    sourceType: 'sheet',
    sourceW: 3504,
    sourceH: 2336,
    bbox: [0.6809, 0.0539, 0.9823, 0.4572],
    resultUrl: SHEET_B,
  },
  {
    sourceType: 'sheet',
    sourceW: 3504,
    sourceH: 2336,
    bbox: [0.6747, 0.0591, 0.9623, 0.4401],
    resultUrl: SHEET_A,
  },
  {
    sourceType: 'sheet',
    sourceW: 3504,
    sourceH: 2336,
    bbox: [0.3527, 0.524, 0.6364, 0.9092],
    resultUrl: SHEET_A,
  },
  {
    sourceType: 'sheet',
    sourceW: 3504,
    sourceH: 2336,
    bbox: [0.016, 0.5231, 0.3168, 0.9264],
    resultUrl: SHEET_B,
  },
];

// The original 12 shoes grouped into one product card per category, with each
// shoe becoming a colourway variant of that category product.
const BASE_PRODUCT_DEFS = [
  {
    id: 'aero-drift-road',
    name: 'Aero Drift Road',
    category: 'Road',
    tagline:
      'Road-ready cushioning built for daily miles, from cold-morning tempo to city commutes.',
    rating: 4.9,
    colourways: [
      {
        id: 'polar-glide',
        name: 'Polar Glide',
        colourway: 'Glacier',
        number: '01',
        price: 8999,
        mrp: 11999,
        rating: 4.8,
        isNew: false,
        imageIndex: 0,
        tagline: 'Crisp winter-road cushion with a breathable engineered knit.',
      },
      {
        id: 'aero-drift',
        name: 'Aero Drift',
        colourway: 'Ember',
        number: '06',
        price: 8499,
        mrp: 11499,
        rating: 4.9,
        isNew: false,
        imageIndex: 5,
        tagline: 'Signature flagship runner with Plushfoam sole and recycled laces.',
      },
      {
        id: 'reef-dash',
        name: 'Reef Dash',
        colourway: 'Coral',
        number: '07',
        price: 5499,
        mrp: 8999,
        rating: 4.7,
        isNew: true,
        imageIndex: 6,
        tagline: 'Featherlight warm-weather knit with sculpted heel geometry.',
      },
      {
        id: 'mono-flux',
        name: 'Mono Flux',
        colourway: 'Panda',
        number: '12',
        price: 7499,
        mrp: 10999,
        rating: 4.9,
        isNew: true,
        imageIndex: 11,
        tagline: 'Monochrome versatility with marathon-grade arch support.',
      },
    ],
  },
  {
    id: 'aero-drift-tempo',
    name: 'Aero Drift Tempo',
    category: 'Tempo',
    tagline: 'Responsive, snappy trainers tuned for fast cadence and race-day pace.',
    rating: 4.9,
    colourways: [
      {
        id: 'wave-shift',
        name: 'Wave Shift',
        colourway: 'Aqua',
        number: '02',
        price: 9499,
        mrp: 12999,
        rating: 4.9,
        isNew: true,
        imageIndex: 1,
        tagline: 'Responsive rebound foam tuned for fast tempo intervals.',
      },
      {
        id: 'volt-surge',
        name: 'Volt Surge',
        colourway: 'Volt',
        number: '04',
        price: 12499,
        mrp: 14999,
        rating: 4.9,
        isNew: false,
        imageIndex: 3,
        tagline: 'High-visibility race-day runner with maximum energy return.',
      },
      {
        id: 'dusk-racer',
        name: 'Dusk Racer',
        colourway: 'Navy',
        number: '11',
        price: 9999,
        mrp: 13999,
        rating: 4.8,
        isNew: false,
        imageIndex: 10,
        tagline: 'Night-run reflective accents over a snappy rocker midsole.',
      },
    ],
  },
  {
    id: 'aero-drift-trail',
    name: 'Aero Drift Trail',
    category: 'Trail',
    tagline:
      'Grip-first builds with lugged outsoles and reinforced protection for rough ground.',
    rating: 4.7,
    colourways: [
      {
        id: 'moss-trail',
        name: 'Moss Trail',
        colourway: 'Olive',
        number: '03',
        price: 10499,
        mrp: 13499,
        rating: 4.7,
        isNew: false,
        imageIndex: 2,
        tagline: 'All-terrain lugged outsole built for gravel and wet park paths.',
      },
      {
        id: 'ruby-pulse',
        name: 'Ruby Pulse',
        colourway: 'Burgundy',
        number: '09',
        price: 8999,
        mrp: 12499,
        rating: 4.7,
        isNew: false,
        imageIndex: 8,
        tagline: 'Reinforced midfoot cage with plush impact protection.',
      },
    ],
  },
  {
    id: 'aero-drift-lifestyle',
    name: 'Aero Drift Lifestyle',
    category: 'Lifestyle',
    tagline: 'Everyday silhouettes with cloud-soft cushioning for all-day city wear.',
    rating: 4.8,
    colourways: [
      {
        id: 'dune-pacer',
        name: 'Dune Pacer',
        colourway: 'Sandstone',
        number: '05',
        price: 6999,
        mrp: 9999,
        rating: 4.6,
        isNew: false,
        imageIndex: 4,
        tagline: 'Neutral earth-toned daily trainer for city miles and travel.',
      },
      {
        id: 'bloom-rise',
        name: 'Bloom Rise',
        colourway: 'Rose',
        number: '08',
        price: 4999,
        mrp: 7999,
        rating: 4.8,
        isNew: true,
        imageIndex: 7,
        tagline: 'Cloud-soft everyday silhouette crafted for all-day comfort.',
      },
      {
        id: 'lilac-float',
        name: 'Lilac Float',
        colourway: 'Lavender',
        number: '10',
        price: 5999,
        mrp: 8499,
        rating: 4.6,
        isNew: false,
        imageIndex: 9,
        tagline: 'Pastel knit upper paired with zero-gravity foam cushioning.',
      },
    ],
  },
];

// 8 new models added so the catalogue totals 12 product cards. Each model gets
// its own colourway variants reusing the established colour palette.
const NEW_PRODUCT_DEFS = [
  {
    id: 'aero-drift-sprint',
    name: 'Aero Drift Sprint',
    category: 'Tempo',
    tagline:
      'A featherweight tempo weapon with a propulsive rocker and breathable mono-mesh.',
    rating: 4.8,
    isNew: true,
    variants: [
      { id: 'sprint-volt', colourway: 'Volt', price: 11999, mrp: 14999, imageIndex: 3 },
      { id: 'sprint-glacier', colourway: 'Glacier', price: 10999, mrp: 13999, imageIndex: 0 },
      { id: 'sprint-coral', colourway: 'Coral', price: 9999, mrp: 12499, imageIndex: 6 },
    ],
  },
  {
    id: 'aero-drift-summit',
    name: 'Aero Drift Summit',
    category: 'Trail',
    tagline:
      'Rugged trail protection with a sticky lugged outsole and rock-plate underfoot.',
    rating: 4.7,
    isNew: true,
    variants: [
      { id: 'summit-olive', colourway: 'Olive', price: 11499, mrp: 14499, imageIndex: 2 },
      { id: 'summit-sandstone', colourway: 'Sandstone', price: 10999, mrp: 13999, imageIndex: 4 },
      { id: 'summit-burgundy', colourway: 'Burgundy', price: 12499, mrp: 15999, imageIndex: 8 },
    ],
  },
  {
    id: 'aero-drift-metro',
    name: 'Aero Drift Metro',
    category: 'Lifestyle',
    tagline:
      'Clean city-ready profile with memory-foam collar and easy slip-on heel.',
    rating: 4.7,
    isNew: true,
    variants: [
      { id: 'metro-panda', colourway: 'Panda', price: 7999, mrp: 10999, imageIndex: 11 },
      { id: 'metro-navy', colourway: 'Navy', price: 8499, mrp: 11499, imageIndex: 10 },
      { id: 'metro-rose', colourway: 'Rose', price: 7499, mrp: 9999, imageIndex: 7 },
    ],
  },
  {
    id: 'aero-drift-circuit',
    name: 'Aero Drift Circuit',
    category: 'Road',
    tagline:
      'Dependable everyday road runner with balanced cushioning and durable rubber.',
    rating: 4.7,
    isNew: false,
    variants: [
      { id: 'circuit-ember', colourway: 'Ember', price: 9999, mrp: 13499, imageIndex: 5 },
      { id: 'circuit-aqua', colourway: 'Aqua', price: 9499, mrp: 12999, imageIndex: 1 },
    ],
  },
  {
    id: 'aero-drift-pulse',
    name: 'Aero Drift Pulse',
    category: 'Tempo',
    tagline:
      'Cadence-boosting trainer with a flexible forefoot and lively rebound core.',
    rating: 4.8,
    isNew: false,
    variants: [
      { id: 'pulse-rose', colourway: 'Rose', price: 8999, mrp: 12499, imageIndex: 7 },
      { id: 'pulse-lavender', colourway: 'Lavender', price: 9499, mrp: 12999, imageIndex: 9 },
      { id: 'pulse-navy', colourway: 'Navy', price: 9999, mrp: 13499, imageIndex: 10 },
    ],
  },
  {
    id: 'aero-drift-ridgeline',
    name: 'Aero Drift Ridgeline',
    category: 'Trail',
    tagline:
      'Stable trail cruiser with shock-absorbing heel and grippy multi-directional lugs.',
    rating: 4.6,
    isNew: false,
    variants: [
      { id: 'ridgeline-sandstone', colourway: 'Sandstone', price: 10499, mrp: 13999, imageIndex: 4 },
      { id: 'ridgeline-olive', colourway: 'Olive', price: 10999, mrp: 14499, imageIndex: 2 },
    ],
  },
  {
    id: 'aero-drift-loft',
    name: 'Aero Drift Loft',
    category: 'Lifestyle',
    tagline:
      'Relaxed weekend silhouette with plush foam and premium knit detailing.',
    rating: 4.6,
    isNew: true,
    variants: [
      { id: 'loft-lavender', colourway: 'Lavender', price: 6999, mrp: 9499, imageIndex: 9 },
      { id: 'loft-panda', colourway: 'Panda', price: 6499, mrp: 8999, imageIndex: 11 },
      { id: 'loft-sandstone', colourway: 'Sandstone', price: 7299, mrp: 9999, imageIndex: 4 },
    ],
  },
  {
    id: 'aero-drift-apex',
    name: 'Aero Drift Apex',
    category: 'Road',
    tagline:
      'Max-cushion long-run shoe with carbon-infused plate feel and breathable upper.',
    rating: 4.9,
    isNew: false,
    variants: [
      { id: 'apex-navy', colourway: 'Navy', price: 11499, mrp: 14999, imageIndex: 10 },
      { id: 'apex-coral', colourway: 'Coral', price: 11999, mrp: 15499, imageIndex: 6 },
      { id: 'apex-ember', colourway: 'Ember', price: 12499, mrp: 16499, imageIndex: 5 },
    ],
  },
];

let nextVariantNumber = 13;

function buildNewProduct(def) {
  const shortName = def.name.replace(/^Aero Drift\s+/, '');
  const colourways = def.variants.map((variant) => ({
    ...variant,
    number: String(nextVariantNumber++).padStart(2, '0'),
    name: variant.name || `${shortName} ${variant.colourway}`,
    rating: variant.rating ?? def.rating,
    isNew: variant.isNew ?? def.isNew ?? false,
    tagline: variant.tagline ?? def.tagline,
  }));
  return {
    id: def.id,
    name: def.name,
    category: def.category,
    tagline: def.tagline,
    rating: def.rating,
    colourways,
  };
}

const PRODUCT_DEFS = [...BASE_PRODUCT_DEFS, ...NEW_PRODUCT_DEFS.map(buildNewProduct)];

export const PRODUCTS = PRODUCT_DEFS.map((def) => {
  const colourways = def.colourways.map((cw) => {
    const image = IMAGE_REFS[cw.imageIndex % IMAGE_REFS.length];
    const discountPct = Math.round(((cw.mrp - cw.price) / cw.mrp) * 100);
    return {
      ...image,
      id: cw.id,
      productId: def.id,
      productName: def.name,
      name: cw.name,
      number: cw.number,
      colourway: cw.colourway,
      brand: 'Aero Drift',
      category: def.category,
      isNew: Boolean(cw.isNew),
      mrp: cw.mrp,
      price: cw.price,
      discountPct,
      rating: cw.rating ?? def.rating,
      tagline: cw.tagline ?? def.tagline,
      sizes: SIZES,
    };
  });
  const prices = colourways.map((v) => v.price);
  const first = colourways[0];
  return {
    id: def.id,
    name: def.name,
    brand: 'Aero Drift',
    category: def.category,
    tagline: def.tagline,
    rating: def.rating,
    isNew: colourways.some((v) => v.isNew),
    price: first.price,
    mrp: first.mrp,
    discountPct: first.discountPct,
    minPrice: Math.min(...prices),
    maxPrice: Math.max(...prices),
    maxDiscountPct: Math.max(...colourways.map((v) => v.discountPct)),
    colourways,
  };
});

// Flat list of every orderable colourway variant (bag, pricing, hero, header).
export const VARIANTS = PRODUCTS.flatMap((product) => product.colourways);

export const CATEGORIES = ['All', 'Road', 'Tempo', 'Trail', 'Lifestyle'];

export const DEFAULT_SHOE_INDEX = 0; // #01 Polar Glide (Glacier)
