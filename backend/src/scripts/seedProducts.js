import { connectDB, disconnectDB } from '../config/db.js';
import { Product } from '../models/index.js';

const DEMO_PRODUCTS = [
  {
    title: 'Push Limit Apex Oversized Hoodie',
    slug: 'push-limit-apex-oversized-hoodie',
    description:
      '420 GSM French terry heavyweight hoodie engineered for cold-weather training and everyday street wear.',
    category: 'Hoodies',
    priceInr: 1799,
    mrpInr: 2699,
    images: ['/images/apex-hoodie.jpg'],
    variants: [
      { size: 'M', color: 'Jet Black', sku: 'PL-HD-M-BLK', stock: 12 },
      { size: 'L', color: 'Jet Black', sku: 'PL-HD-L-BLK', stock: 18 },
      { size: 'XL', color: 'Charcoal', sku: 'PL-HD-XL-CHR', stock: 10 },
    ],
    codAllowed: true,
    blockedCodPincodes: ['999999'],
    unserviceablePincodes: ['194101'],
    isActive: true,
  },
  {
    title: 'Push Limit Velocity Dry-Fit Tee',
    slug: 'push-limit-velocity-dry-fit-tee',
    description:
      'Ultra-breathable 4-way stretch training tee with sweat-wicking mesh back panel.',
    category: 'T-Shirts',
    priceInr: 699,
    mrpInr: 1199,
    images: ['/images/velocity-tee.jpg'],
    variants: [
      { size: 'S', color: 'Cobalt Blue', sku: 'PL-TS-S-BLU', stock: 15 },
      { size: 'M', color: 'Cobalt Blue', sku: 'PL-TS-M-BLU', stock: 22 },
      { size: 'L', color: 'Obsidian', sku: 'PL-TS-L-OBS', stock: 14 },
    ],
    codAllowed: true,
    blockedCodPincodes: [],
    unserviceablePincodes: [],
    isActive: true,
  },
  {
    title: 'Push Limit Pro Cargo Joggers',
    slug: 'push-limit-pro-cargo-joggers',
    description:
      'Tapered athletic cargo joggers with zippered utility pockets and reinforced knee seams.',
    category: 'Bottoms',
    priceInr: 1499,
    mrpInr: 2199,
    images: ['/images/cargo-joggers.jpg'],
    variants: [
      { size: 'M', color: 'Olive', sku: 'PL-JG-M-OLV', stock: 9 },
      { size: 'L', color: 'Olive', sku: 'PL-JG-L-OLV', stock: 14 },
      { size: 'L', color: 'Jet Black', sku: 'PL-JG-L-BLK', stock: 16 },
    ],
    codAllowed: true,
    blockedCodPincodes: ['999999'],
    unserviceablePincodes: [],
    isActive: true,
  },
  {
    title: 'Push Limit Carbon Gym Duffel',
    slug: 'push-limit-carbon-gym-duffel',
    description:
      'Water-resistant 35L training duffel bag with ventilated shoe compartment.',
    category: 'Accessories',
    priceInr: 1299,
    mrpInr: 1999,
    images: ['/images/carbon-duffel.jpg'],
    variants: [{ size: 'One Size', color: 'Matte Black', sku: 'PL-BG-OS-BLK', stock: 20 }],
    codAllowed: true,
    blockedCodPincodes: [],
    unserviceablePincodes: [],
    isActive: true,
  },
];

async function seed() {
  await connectDB();
  for (const product of DEMO_PRODUCTS) {
    await Product.findOneAndUpdate(
      { slug: product.slug },
      { $set: product },
      { upsert: true, new: true, runValidators: true }
    );
  }
  console.log(`✅ Seeded ${DEMO_PRODUCTS.length} Push Limit products into MongoDB Atlas.`);
  await disconnectDB();
}

seed().catch((err) => {
  console.error('❌ Product seed failed:', err);
  process.exit(1);
});
