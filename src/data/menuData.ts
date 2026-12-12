import type { MenuCategory, Voucher } from '../types/menu';

export const CATEGORIES: MenuCategory[] = [
  {
    id: 'new-arrivals',
    label: 'New Arrivals',
    railLabel: 'New',
    iconKey: 'sparkles',
    items: [
      {
        id: 'relaxed-linen-shirt',
        tag: 'Apparel',
        title: 'Relaxed Linen Overshirt',
        price: 129.0,
        displayPrice: 'RM 129.00',
        illustration: 'linen-shirt',
        itemType: 'Apparel',
        description:
          'Breathable 100% washed linen overshirt tailored for warm weather with mother-of-pearl buttons.',
        variants: [
          { id: 'v-linen-s', label: 'Oat · S', sku: 'LIN-OAT-S', priceSen: 12900, isAvailable: true, sortOrder: 0 },
          { id: 'v-linen-m', label: 'Oat · M', sku: 'LIN-OAT-M', priceSen: 12900, isAvailable: true, sortOrder: 1 },
          { id: 'v-linen-l', label: 'Sage · L', sku: 'LIN-SGE-L', priceSen: 12900, isAvailable: true, sortOrder: 2 },
        ],
      },
      {
        id: 'everyday-canvas-tote',
        tag: 'Accessories',
        title: 'Heavyweight Canvas Tote',
        price: 68.0,
        displayPrice: 'RM 68.00',
        illustration: 'canvas-tote',
        itemType: 'Accessories',
        description:
          'Structured 16oz cotton canvas carry-all with interior laptop sleeve and magnetic snap closure.',
        variants: [
          { id: 'v-tote-nat', label: 'Natural Ecru', sku: 'TOT-ECR-01', priceSen: 6800, isAvailable: true, sortOrder: 0 },
          { id: 'v-tote-for', label: 'Forest Green', sku: 'TOT-GRN-02', priceSen: 7200, isAvailable: true, sortOrder: 1 },
        ],
      },
      {
        id: 'botanical-glow-serum',
        tag: 'Skincare',
        title: 'Botanical Barrier Serum',
        price: 89.0,
        displayPrice: 'RM 89.00',
        illustration: 'skincare-serum',
        itemType: 'Beauty',
        description:
          'Lightweight centella & niacinamide serum crafted for daily hydration and calm, radiant skin.',
        variants: [
          { id: 'v-ser-30', label: '30ml Standard', sku: 'SER-30', priceSen: 8900, isAvailable: true, sortOrder: 0 },
          { id: 'v-ser-50', label: '50ml Value', sku: 'SER-50', priceSen: 13500, isAvailable: true, sortOrder: 1 },
        ],
      },
      {
        id: 'signature-gift-hamper',
        tag: 'Gift Set',
        title: 'Curated Self-Care Box',
        price: 148.0,
        displayPrice: 'RM 148.00',
        illustration: 'gift-hamper',
        itemType: 'Gift',
        description:
          'Hand-packed gift box featuring a soy candle, botanical hand cream, and handwritten message card.',
        modifierGroupIds: ['mg-gift-wrap', 'mg-greeting-card'],
      },
    ],
  },
  {
    id: 'apparel',
    label: 'Apparel',
    railLabel: 'Apparel',
    iconKey: 'shirt',
    items: [
      {
        id: 'organic-cotton-tee',
        tag: 'Essential',
        title: 'Heavyweight Cotton Tee',
        price: 59.0,
        displayPrice: 'RM 59.00',
        illustration: 'linen-shirt',
        itemType: 'Apparel',
        description:
          '260gsm combed organic cotton boxy tee with ribbed collar and pre-shrunk finish.',
        variants: [
          { id: 'v-tee-s', label: 'Chalk · S', sku: 'TEE-CHK-S', priceSen: 5900, isAvailable: true, sortOrder: 0 },
          { id: 'v-tee-m', label: 'Chalk · M', sku: 'TEE-CHK-M', priceSen: 5900, isAvailable: true, sortOrder: 1 },
          { id: 'v-tee-l', label: 'Charcoal · L', sku: 'TEE-CHR-L', priceSen: 5900, isAvailable: true, sortOrder: 2 },
        ],
      },
      {
        id: 'pleated-wide-trouser',
        tag: 'Tailored',
        title: 'Pleated Wide-Leg Trouser',
        price: 139.0,
        displayPrice: 'RM 139.00',
        illustration: 'linen-shirt',
        itemType: 'Apparel',
        description:
          'Relaxed high-waisted drape trousers with deep side pockets and elasticated back waist.',
        variants: [
          { id: 'v-trs-s', label: 'Stone · S', sku: 'TRS-STN-S', priceSen: 13900, isAvailable: true, sortOrder: 0 },
          { id: 'v-trs-m', label: 'Stone · M', sku: 'TRS-STN-M', priceSen: 13900, isAvailable: true, sortOrder: 1 },
          { id: 'v-trs-l', label: 'Olive · L', sku: 'TRS-OLV-L', priceSen: 13900, isAvailable: true, sortOrder: 2 },
        ],
      },
    ],
  },
  {
    id: 'beauty',
    label: 'Beauty & Skincare',
    railLabel: 'Beauty',
    iconKey: 'leaf',
    items: [
      {
        id: 'ceramide-cloud-cream',
        tag: 'Moisturizer',
        title: 'Ceramide Cloud Cream',
        price: 76.0,
        displayPrice: 'RM 76.00',
        illustration: 'botanical-cream',
        itemType: 'Beauty',
        description:
          'Whipped gel-cream moisturizer with five ceramides and squalane for all-day moisture lock.',
        variants: [
          { id: 'v-crm-50', label: '50ml Jar', sku: 'CRM-50', priceSen: 7600, isAvailable: true, sortOrder: 0 },
          { id: 'v-crm-100', label: '100ml Refill', sku: 'CRM-100', priceSen: 12800, isAvailable: true, sortOrder: 1 },
        ],
      },
      {
        id: 'mineral-daily-spf',
        tag: 'Sun Care',
        title: 'Sheer Mineral Daily SPF 50',
        price: 64.0,
        displayPrice: 'RM 64.00',
        illustration: 'skincare-serum',
        itemType: 'Beauty',
        description:
          'Zero-white-cast broad-spectrum sunscreen with soothing green tea extract and satin finish.',
      },
    ],
  },
  {
    id: 'gifts',
    label: 'Gifts & Hampers',
    railLabel: 'Gifts',
    iconKey: 'gift',
    items: [
      {
        id: 'hinoki-soy-candle',
        tag: 'Home Scent',
        title: 'Hinoki & Cedar Soy Candle',
        price: 78.0,
        displayPrice: 'RM 78.00',
        illustration: 'scented-candle',
        itemType: 'Gift',
        description:
          'Hand-poured 220g natural soy wax candle in a reusable speckled ceramic vessel. 45-hour burn time.',
        modifierGroupIds: ['mg-gift-wrap', 'mg-greeting-card'],
      },
      {
        id: 'celebration-gift-set',
        tag: 'Bundle',
        title: 'Housewarming Gift Hamper',
        price: 188.0,
        displayPrice: 'RM 188.00',
        illustration: 'gift-hamper',
        itemType: 'Gift',
        description:
          'Ceramic reed diffuser, hand-poured candle, linen coaster pair, and ribbon-tied keepsake box.',
        modifierGroupIds: ['mg-gift-wrap', 'mg-greeting-card'],
      },
    ],
  },
  {
    id: 'accessories',
    label: 'Everyday Carry',
    railLabel: 'Carry',
    iconKey: 'watch',
    items: [
      {
        id: 'matte-insulated-tumbler',
        tag: 'Drinkware',
        title: 'Matte Insulated Tumbler 500ml',
        price: 85.0,
        displayPrice: 'RM 85.00',
        illustration: 'insulated-tumbler',
        itemType: 'Accessories',
        description:
          'Double-wall vacuum stainless steel tumbler with leak-proof flip lid. Keeps cold 18h / hot 8h.',
        variants: [
          { id: 'v-tum-sag', label: 'Sage Matte', sku: 'TUM-SGE', priceSen: 8500, isAvailable: true, sortOrder: 0 },
          { id: 'v-tum-snd', label: 'Warm Sand', sku: 'TUM-SND', priceSen: 8500, isAvailable: true, sortOrder: 1 },
        ],
      },
      {
        id: 'fullgrain-cardholder',
        tag: 'Leather Goods',
        title: 'Full-Grain Slim Cardholder',
        price: 95.0,
        displayPrice: 'RM 95.00',
        illustration: 'leather-cardholder',
        itemType: 'Accessories',
        description:
          'Hand-stitched vegetable-tanned leather wallet holding up to 6 cards and folded bills.',
      },
      {
        id: 'studio-anc-earbuds',
        tag: 'Audio',
        title: 'Studio Wireless ANC Earbuds',
        price: 199.0,
        displayPrice: 'RM 199.00',
        illustration: 'wireless-earbuds',
        itemType: 'Gadget',
        description:
          'Compact USB-C wireless earbuds with active noise cancellation and 30-hour battery life.',
      },
      {
        id: 'minimal-field-watch',
        tag: 'Timepiece',
        title: 'Minimal Steel Watch 38mm',
        price: 269.0,
        displayPrice: 'RM 269.00',
        illustration: 'classic-watch',
        itemType: 'Accessories',
        description:
          'Brushed stainless steel case, sapphire crystal glass, and quick-release strap.',
      },
    ],
  },
  {
    id: 'home',
    label: 'Home & Living',
    railLabel: 'Home',
    iconKey: 'home',
    items: [
      {
        id: 'stoneware-ribbed-vase',
        tag: 'Decor',
        title: 'Stoneware Ribbed Vase',
        price: 62.0,
        displayPrice: 'RM 62.00',
        illustration: 'ceramic-vase',
        itemType: 'Home',
        description:
          'Matte cream ceramic table vase with subtle vertical fluting for dried botanicals or fresh stems.',
      },
      {
        id: 'linen-table-runner',
        tag: 'Textiles',
        title: 'Washed Linen Table Runner',
        price: 74.0,
        displayPrice: 'RM 74.00',
        illustration: 'canvas-tote',
        itemType: 'Home',
        description:
          'Soft pre-washed European flax linen runner in neutral oat tone (40cm x 220cm).',
      },
    ],
  },
];

export const VOUCHERS: Voucher[] = [
  {
    code: 'WELCOME10',
    title: 'RM 10.00 OFF First Order',
    subtitle: 'Valid on orders above RM 80.00',
    discount: 10,
    minSpend: 80,
    expiry: 'No expiry',
  },
  {
    code: 'SAVE5',
    title: 'RM 5.00 OFF Storewide',
    subtitle: 'Valid on all items above RM 50.00',
    discount: 5,
    minSpend: 50,
    expiry: 'No expiry',
  },
  {
    code: 'GIFT15',
    title: 'RM 15.00 OFF Gift Sets',
    subtitle: 'Valid on orders above RM 120.00',
    discount: 15,
    minSpend: 120,
    expiry: 'No expiry',
  },
];
