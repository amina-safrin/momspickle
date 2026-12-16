const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { pool, getClient } = require('../config/db');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const SEED_IMG_DIR = path.resolve(__dirname, '../../uploads/seed');

function generateSvgIllustration({ bg1, bg2, accent, title, subtitle, jarColor }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 480" width="600" height="480">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
    <linearGradient id="jar" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${jarColor}"/>
      <stop offset="100%" stop-color="${accent}"/>
    </linearGradient>
  </defs>
  <rect width="600" height="480" fill="url(#bg)"/>
  <circle cx="490" cy="95" r="72" fill="${accent}" opacity="0.14"/>
  <circle cx="110" cy="390" r="95" fill="${jarColor}" opacity="0.12"/>
  <ellipse cx="300" cy="378" rx="115" ry="18" fill="#3a2a1a" opacity="0.14"/>
  <!-- Mason Jar -->
  <rect x="218" y="138" width="164" height="232" rx="34" fill="#fffaf3" stroke="#d9c6b0" stroke-width="4"/>
  <rect x="230" y="176" width="140" height="182" rx="22" fill="url(#jar)" opacity="0.92"/>
  <!-- Spice texture dots -->
  <circle cx="268" cy="230" r="8" fill="#fff7ea" opacity="0.5"/>
  <circle cx="325" cy="262" r="11" fill="#3b1d0a" opacity="0.28"/>
  <circle cx="286" cy="295" r="9" fill="#f6d365" opacity="0.55"/>
  <circle cx="338" cy="218" r="6" fill="#3b1d0a" opacity="0.35"/>
  <circle cx="255" cy="322" r="7" fill="#fff7ea" opacity="0.45"/>
  <!-- Lid -->
  <rect x="235" y="106" width="130" height="32" rx="10" fill="#8b4513"/>
  <rect x="242" y="114" width="116" height="8" rx="4" fill="#b86b35" opacity="0.65"/>
  <!-- Label -->
  <rect x="246" y="216" width="108" height="86" rx="12" fill="#fffdf8" stroke="#e4d5c1" stroke-width="2"/>
  <text x="300" y="252" text-anchor="middle" font-family="Georgia, serif" font-size="16" font-weight="bold" fill="#3f2b1d">${title}</text>
  <text x="300" y="276" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#7c5c43">${subtitle}</text>
  <!-- Curry leaves accent -->
  <ellipse cx="186" cy="356" rx="26" ry="11" transform="rotate(-24 186 356)" fill="#587a52"/>
  <ellipse cx="416" cy="360" rx="24" ry="10" transform="rotate(20 416 360)" fill="#6e9166"/>
</svg>`;
}

function generateBrandLogoSvg(initials, bg, fg) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">
  <rect width="240" height="240" rx="48" fill="${bg}"/>
  <circle cx="120" cy="120" r="88" fill="none" stroke="${fg}" stroke-width="4" stroke-dasharray="8 6" opacity="0.65"/>
  <text x="120" y="138" text-anchor="middle" font-family="Georgia, serif" font-size="68" font-weight="bold" fill="${fg}">${initials}</text>
  <text x="120" y="176" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" letter-spacing="2" fill="${fg}" opacity="0.9">HOMEMADE</text>
</svg>`;
}

function createSeedAssets() {
  if (!fs.existsSync(SEED_IMG_DIR)) {
    fs.mkdirSync(SEED_IMG_DIR, { recursive: true });
  }

  const productSvgs = {
    'pickle-mango.svg': { bg1: '#f9f1e4', bg2: '#eedcc2', jarColor: '#d96b27', accent: '#9e2a1b', title: 'Mango', subtitle: 'Kanni Manga' },
    'pickle-lemon.svg': { bg1: '#f6f4e6', bg2: '#e9e2bf', jarColor: '#e2a325', accent: '#b85c1b', title: 'Lemon', subtitle: 'Naranga Achar' },
    'pickle-garlic.svg': { bg1: '#f7efe8', bg2: '#ead8cb', jarColor: '#c9532b', accent: '#802315', title: 'Garlic', subtitle: 'Veluthulli' },
    'pickle-chilli.svg': { bg1: '#faece7', bg2: '#f0cfc5', jarColor: '#c73222', accent: '#7a120a', title: 'Chilli', subtitle: 'Kanthari' },
    'pickle-veg.svg': { bg1: '#eef4ea', bg2: '#dbe6d5', jarColor: '#cf7429', accent: '#6d8242', title: 'Mixed Veg', subtitle: 'Garden Harvest' },
    'pickle-fish.svg': { bg1: '#f8ece6', bg2: '#ebd4c9', jarColor: '#a82c1d', accent: '#59120a', title: 'Fish Pickle', subtitle: 'Meen Achar' },
    'pickle-prawn.svg': { bg1: '#faeae3', bg2: '#edd0c3', jarColor: '#c44525', accent: '#731b0e', title: 'Prawn', subtitle: 'Chemmeen' },
    'pickle-chicken.svg': { bg1: '#f6ede4', bg2: '#e8d4c1', jarColor: '#9f331c', accent: '#57180c', title: 'Chicken', subtitle: 'Nadan Kozhi' },
    'pickle-gooseberry.svg': { bg1: '#eef2e6', bg2: '#dce4cc', jarColor: '#7b8c3b', accent: '#4d5c1e', title: 'Nellikka', subtitle: 'Gooseberry' },
    'pickle-dates.svg': { bg1: '#f4ebe5', bg2: '#e5d1c5', jarColor: '#7a3520', accent: '#45190d', title: 'Dates', subtitle: 'Sweet & Tangy' },
  };

  for (const [filename, opts] of Object.entries(productSvgs)) {
    fs.writeFileSync(path.join(SEED_IMG_DIR, filename), generateSvgIllustration(opts));
  }

  const brandLogos = {
    'brand-amma.svg': ['AT', '#4f6d4a', '#fdf8ef'],
    'brand-kerala.svg': ['KH', '#c45b2d', '#fff8ef'],
    'brand-grandma.svg': ['GP', '#8a4b2a', '#fdf5e8'],
    'brand-malabar.svg': ['MT', '#6a4028', '#faeedc'],
    'brand-default.svg': ['AK', '#5c7355', '#faf4e8'],
  };

  for (const [filename, [initials, bg, fg]] of Object.entries(brandLogos)) {
    fs.writeFileSync(path.join(SEED_IMG_DIR, filename), generateBrandLogoSvg(initials, bg, fg));
  }
}

const INGREDIENT_KB = [
  { standard: 'Raw Mango', ml: 'പച്ച മാങ്ങ', cat: 'Fruit/Vegetable', aliases: ['Manga', 'Pacha Manga', 'Kanni Manga', 'Green Mango', 'Maanga'] },
  { standard: 'Tender Mango', ml: 'കണ്ണിമാങ്ങ', cat: 'Fruit/Vegetable', aliases: ['Kannimanga', 'Kanni Maanga', 'Baby Mango'] },
  { standard: 'Lemon', ml: 'നാരങ്ങ', cat: 'Fruit/Vegetable', aliases: ['Naranga', 'Cherunaranga', 'Lime', 'Naaranga', 'Vadukapuli'] },
  { standard: 'Indian Gooseberry', ml: 'നെല്ലിക്ക', cat: 'Fruit/Vegetable', aliases: ['Nellikka', 'Amla', 'Nellika'] },
  { standard: 'Dates', ml: 'ഈന്തപ്പഴം', cat: 'Fruit/Vegetable', aliases: ['Eenthapazham', 'Eenthappazham', 'Khajoor'] },
  { standard: 'Garlic', ml: 'വെളുത്തുള്ളി', cat: 'Aromatic', aliases: ['Veluthulli', 'Vellulli', 'Lahasun'] },
  { standard: 'Ginger', ml: 'ഇഞ്ചി', cat: 'Aromatic', aliases: ['Inji', 'Inchi', 'Adrak'] },
  { standard: 'Green Chilli', ml: 'പച്ചമുളക്', cat: 'Spice', aliases: ['Pacha Mulaku', 'Pachamulaku', 'Kanthari', 'Bird Eye Chilli'] },
  { standard: 'Red Chilli Powder', ml: 'മുളകുപൊടി', cat: 'Spice', aliases: ['Mulaku podi', 'Mulakupodi', 'Chilli Powder', 'Kashmiri Mulaku Podi', 'Chilly Powder'] },
  { standard: 'Kashmiri Chilli Powder', ml: 'കാശ്മീരി മുളകുപൊടി', cat: 'Spice', aliases: ['Kashmiri Mulaku', 'Kashmiri Chilli'] },
  { standard: 'Turmeric Powder', ml: 'മഞ്ഞൾപ്പൊടി', cat: 'Spice', aliases: ['Manjal podi', 'Manjalpodi', 'Manjal', 'Haldi'] },
  { standard: 'Fenugreek', ml: 'ഉലുവ', cat: 'Spice', aliases: ['Uluva', 'Ulava', 'Methi', 'Uluva podi', 'Fenugreek Powder'] },
  { standard: 'Mustard Seeds', ml: 'കടുക്', cat: 'Spice', aliases: ['Kaduku', 'Kadugu', 'Rai', 'Mustard'] },
  { standard: 'Asafoetida', ml: 'കായം', cat: 'Spice', aliases: ['Kayam', 'Kaayam', 'Hing', 'Kayam Podi'] },
  { standard: 'Curry Leaves', ml: 'കറിവേപ്പില', cat: 'Herb', aliases: ['Kariveppila', 'Karivepila', 'Kariyappila', 'Curry Leaf'] },
  { standard: 'Sesame Oil', ml: 'നല്ലെണ്ണ', cat: 'Oil', aliases: ['Nallenna', 'Nallanna', 'Gingelly Oil', 'Ellenna', 'Til Oil'] },
  { standard: 'Coconut Oil', ml: 'വെളിച്ചെണ്ണ', cat: 'Oil', aliases: ['Velichenna', 'Velichanna', 'Pure Coconut Oil'] },
  { standard: 'Mustard Oil', ml: 'കടുകെണ്ണ', cat: 'Oil', aliases: ['Kadukenna', 'Sarson Oil'] },
  { standard: 'Vinegar', ml: 'വിനാഗിരി', cat: 'Preservative/Acid', aliases: ['Vinagiri', 'Sirka', 'White Vinegar', 'Coconut Vinegar'] },
  { standard: 'Crystal Salt', ml: 'കല്ലുപ്പ്', cat: 'Seasoning', aliases: ['Kalluppu', 'Uppu', 'Salt', 'Sea Salt', 'Rock Salt'] },
  { standard: 'Jaggery', ml: 'ശർക്കര', cat: 'Sweetener', aliases: ['Sharkkara', 'Sarkkara', 'Vellam', 'Gud'] },
  { standard: 'Tamarind', ml: 'പുളി', cat: 'Acid/Souring', aliases: ['Puli', 'Valanpuli', 'Imli'] },
  { standard: 'Black Pepper', ml: 'കുരുമുളക്', cat: 'Spice', aliases: ['Kurumulaku', 'Kurumulagu', 'Pepper', 'Kali Mirch'] },
  { standard: 'Cumin Seeds', ml: 'ജീരകം', cat: 'Spice', aliases: ['Jeerakam', 'Jeera', 'Nalla Jeerakam'] },
  { standard: 'Fennel Seeds', ml: 'പെരുംജീരകം', cat: 'Spice', aliases: ['Perumjeerakam', 'Perinjeerakam', 'Saunf'] },
  { standard: 'Coriander Powder', ml: 'മല്ലിപ്പൊടി', cat: 'Spice', aliases: ['Malli podi', 'Mallipodi', 'Dhania Powder'] },
  { standard: 'Cloves', ml: 'ഗ്രാമ്പൂ', cat: 'Spice', aliases: ['Grambu', 'Karamboo', 'Laung'] },
  { standard: 'Cinnamon', ml: 'കറുവപ്പട്ട', cat: 'Spice', aliases: ['Karuvapatta', 'Patta', 'Dalchini'] },
  { standard: 'Cardamom', ml: 'ഏലക്ക', cat: 'Spice', aliases: ['Elakka', 'Elakkaya', 'Elaichi'] },
  { standard: 'Shallots', ml: 'ചെറിയ ഉള്ളി', cat: 'Aromatic', aliases: ['Cheriya Ulli', 'Kunjulli', 'Sambar Onion'] },
  { standard: 'Carrot', ml: 'കാരറ്റ്', cat: 'Fruit/Vegetable', aliases: ['Kerala Carrot', 'Gajar'] },
  { standard: 'Beetroot', ml: 'ബീറ്റ്റൂട്ട്', cat: 'Fruit/Vegetable', aliases: ['Beet'] },
  { standard: 'King Fish', ml: 'നെയ്മീൻ', cat: 'Seafood/Meat', aliases: ['Neymeen', 'Meen', 'Fish', 'Tuna', 'Ayakura'] },
  { standard: 'Prawns', ml: 'ചെമ്മീൻ', cat: 'Seafood/Meat', aliases: ['Chemmeen', 'Konju', 'Shrimp', 'Unakka Chemmeen'] },
  { standard: 'Chicken', ml: 'കോഴി ഇറച്ചി', cat: 'Seafood/Meat', aliases: ['Kozhi', 'Boneless Chicken', 'Nadan Kozhi'] },
  { standard: 'Bitter Gourd', ml: 'പാവയ്ക്ക', cat: 'Fruit/Vegetable', aliases: ['Pavakka', 'Kaipakka', 'Karela'] },
  { standard: 'White Sugar', ml: 'പഞ്ചസാര', cat: 'Sweetener', aliases: ['Panchasara', 'Sugar'] },
];

async function seedDatabase({ includeDemo = process.argv.includes('--demo') } = {}) {
  createSeedAssets();
  const schemaPath = path.resolve(__dirname, '../../../database/schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  const client = await getClient();
  try {
    console.log('Applying PostgreSQL schema...');
    await client.query(schemaSql);

    await client.query('BEGIN');

    // 1. Seed Ingredient Knowledge Base
    const ingredientMap = new Map();
    for (const item of INGREDIENT_KB) {
      const ingRes = await client.query(
        `INSERT INTO ingredients (standard_name, malayalam_name, category, description)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (standard_name) DO UPDATE SET malayalam_name = EXCLUDED.malayalam_name
         RETURNING id, standard_name, malayalam_name, category`,
        [item.standard, item.ml, item.cat, `Traditional kitchen ingredient: ${item.standard} (${item.ml})`]
      );
      const ingRow = ingRes.rows[0];
      ingredientMap.set(item.standard.toLowerCase(), ingRow);

      for (const alias of item.aliases) {
        await client.query(
          `INSERT INTO ingredient_aliases (ingredient_id, alias_name, language)
           VALUES ($1, $2, 'manglish')
           ON CONFLICT DO NOTHING`,
          [ingRow.id, alias]
        );
      }
      if (item.ml) {
        await client.query(
          `INSERT INTO ingredient_aliases (ingredient_id, alias_name, language)
           VALUES ($1, $2, 'ml')
           ON CONFLICT DO NOTHING`,
          [ingRow.id, item.ml]
        );
      }
    }

    // 2. Seed Users (Admin, 4 Approved Sellers, 1 Pending Seller, 2 Buyers)
    const adminHash = await bcrypt.hash('Admin@123', 10);
    const sellerHash = await bcrypt.hash('Seller@123', 10);
    const buyerHash = await bcrypt.hash('Buyer@123', 10);

    const existingAdmin = await client.query("SELECT id FROM users WHERE email = 'admin@ammaskitchen.in'");
    let adminId;
    if (existingAdmin.rows.length > 0) {
      adminId = existingAdmin.rows[0].id;
    } else {
      const adminRes = await client.query(
        `INSERT INTO users (full_name, email, phone, password_hash, role)
         VALUES ('Meera Nair (Admin)', 'admin@ammaskitchen.in', '+91 98470 00001', $1, 'admin')
         RETURNING id`,
        [adminHash]
      );
      adminId = adminRes.rows[0].id;
    }

    if (!includeDemo) {
      await client.query('COMMIT');
      console.log('Seeded schema, Ingredient Knowledge Base, and Admin account.');
      return;
    }

    const demoAlreadySeeded = await client.query("SELECT id FROM users WHERE email = 'amma@pickles.in'");
    if (demoAlreadySeeded.rows.length > 0) {
      await client.query('COMMIT');
      console.log('Demo sellers and pickles already exist.');
      return;
    }

    const buyersData = [
      { name: 'Ananya Menon', email: 'ananya@buyer.in', phone: '+91 98471 11223', city: 'Kochi', pin: '682011', street: '14 Marine Drive Residency' },
      { name: 'Rahul Krishnan', email: 'rahul@buyer.in', phone: '+91 98472 44556', city: 'Thiruvananthapuram', pin: '695001', street: '22 Kowdiar Garden Lane' },
    ];
    const buyerIds = [];
    for (const b of buyersData) {
      const bRes = await client.query(
        `INSERT INTO users (full_name, email, phone, password_hash, role)
         VALUES ($1, $2, $3, $4, 'buyer') RETURNING id`,
        [b.name, b.email, b.phone, buyerHash]
      );
      const bId = bRes.rows[0].id;
      buyerIds.push(bId);
      await client.query('INSERT INTO carts (user_id) VALUES ($1)', [bId]);
      await client.query(
        `INSERT INTO addresses (user_id, label, recipient_name, phone, street_line1, city, state, postal_code, is_default)
         VALUES ($1, 'Home', $2, $3, $4, $5, 'Kerala', $6, TRUE)`,
        [bId, b.name, b.phone, b.street, b.city, b.pin]
      );
    }

    const sellersData = [
      {
        owner: 'Lakshmi Amma',
        email: 'amma@pickles.in',
        phone: '+91 94471 10201',
        brand: "Amma's Traditional Pickles",
        slug: 'ammas-traditional-pickles',
        location: 'Thrissur, Kerala',
        fssai: '21324189000412',
        logo: '/uploads/seed/brand-amma.svg',
        status: 'approved',
        intro: 'Handcrafted by Lakshmi Amma in her sunlit Thrissur courtyard kitchen using cold-pressed gingelly oil and heirloom earthen bharanis.',
        desc: 'Authentic central Kerala pickles sun-cured in clay jars with zero artificial preservatives.',
      },
      {
        owner: 'Suhara Beevi',
        email: 'kerala@pickles.in',
        phone: '+91 94472 20302',
        brand: 'Kerala Homemade Delights',
        slug: 'kerala-homemade-delights',
        location: 'Kozhikode, Kerala',
        fssai: '21324191000785',
        logo: '/uploads/seed/brand-kerala.svg',
        status: 'approved',
        intro: 'Suhara brings generations of Kozhikode coastal spice blending to every small-batch jar of pickles.',
        desc: 'Small-batch sweet, tangy, and fiery homemade pickles straight from Kozhikode kitchens.',
      },
      {
        owner: 'Rosamma Thomas',
        email: 'grandma@pickles.in',
        phone: '+91 94473 30403',
        brand: "Grandma's Pickle Kitchen",
        slug: 'grandmas-pickle-kitchen',
        location: 'Kottayam, Kerala',
        fssai: '21324177000219',
        logo: '/uploads/seed/brand-grandma.svg',
        status: 'approved',
        intro: 'Rosamma prepares classic Kottayam-style pickles with homegrown kanthari chillies and organic curry leaves.',
        desc: 'Homestyle vegetarian & meat pickles slow-cooked with hand-roasted spices.',
      },
      {
        owner: 'Fathima Kunhi',
        email: 'malabar@pickles.in',
        phone: '+91 94474 40504',
        brand: 'Malabar Taste House',
        slug: 'malabar-taste-house',
        location: 'Kannur, Kerala',
        fssai: '21324166000931',
        logo: '/uploads/seed/brand-malabar.svg',
        status: 'approved',
        intro: 'Famous in Kannur for rich coastal seafood pickles using fresh catch and aromatic Malabar spices.',
        desc: 'Coastal Malabar fish, prawn, and heritage pickles prepared fresh to order.',
      },
      {
        owner: 'Devika Varma',
        email: 'pending@pickles.in',
        phone: '+91 94475 50605',
        brand: 'Travancore Spice Jar',
        slug: 'travancore-spice-jar',
        location: 'Alappuzha, Kerala',
        fssai: '21324199000108',
        logo: '/uploads/seed/brand-default.svg',
        status: 'pending',
        intro: 'Home-cooked heritage pickles from the backwaters of Alappuzha.',
        desc: 'Traditional Travancore pickles awaiting final FSSAI verification.',
      },
    ];

    const sellerRecords = [];
    for (const s of sellersData) {
      const uRes = await client.query(
        `INSERT INTO users (full_name, email, phone, password_hash, role)
         VALUES ($1, $2, $3, $4, 'seller') RETURNING id`,
        [s.owner, s.email, s.phone, sellerHash]
      );
      const sRes = await client.query(
        `INSERT INTO sellers (user_id, business_location, business_contact, fssai_number, verification_status)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [uRes.rows[0].id, s.location, s.phone, s.fssai, s.status]
      );
      const sellerId = sRes.rows[0].id;
      const bRes = await client.query(
        `INSERT INTO brands (seller_id, name, slug, description, seller_intro, location, logo_url, contact_info, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
        [sellerId, s.brand, s.slug, s.desc, s.intro, s.location, s.logo, s.phone, s.status === 'approved']
      );
      await client.query(
        `INSERT INTO seller_verifications (seller_id, admin_id, fssai_license_no, notes, status, reviewed_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          sellerId,
          s.status === 'approved' ? adminId : null,
          s.fssai,
          s.status === 'approved' ? 'FSSAI basic registration and homemade kitchen hygiene verified.' : 'Pending admin review.',
          s.status,
          s.status === 'approved' ? new Date() : null,
        ]
      );
      sellerRecords.push({ ...s, sellerId, brandId: bRes.rows[0].id });
    }

    // 3. Seed Authentic Products with Seller-Specific Confirmed Ingredients
    const productsData = [
      {
        sellerIdx: 0,
        name: 'Homemade Kanni Mango Pickle',
        slug: 'homemade-kanni-mango-pickle',
        category: 'Mango Pickle',
        price: 240,
        weight: '250g',
        weightOptions: [{ weight: '250g', price: 240 }, { weight: '500g', price: 450 }, { weight: '1kg', price: 860 }],
        qty: 35,
        spice: 'Medium',
        shelfLife: '9 Months',
        img: '/uploads/seed/pickle-mango.svg',
        desc: 'Tender baby mangoes cured in crystal salt for weeks and tempered in pure sesame oil with roasted fenugreek and Kashmiri chilli.',
        salesCount: 42,
        ingredients: [
          ['Kanni Manga', 'Tender Mango'],
          ['Nallenna', 'Sesame Oil'],
          ['Mulaku podi', 'Red Chilli Powder'],
          ['Uluva', 'Fenugreek'],
          ['Kaduku', 'Mustard Seeds'],
          ['Kayam', 'Asafoetida'],
          ['Kalluppu', 'Crystal Salt'],
        ],
      },
      {
        sellerIdx: 0,
        name: 'Vadukapuli Lemon Pickle',
        slug: 'vadukapuli-lemon-pickle',
        category: 'Lemon Pickle',
        price: 210,
        weight: '250g',
        weightOptions: [{ weight: '250g', price: 210 }, { weight: '500g', price: 395 }],
        qty: 28,
        spice: 'Spicy',
        shelfLife: '12 Months',
        img: '/uploads/seed/pickle-lemon.svg',
        desc: 'Traditional Sadya-style wild lemon pickle infused with crushed ginger, green chillies, and aromatic asafoetida.',
        salesCount: 31,
        ingredients: [
          ['Naranga', 'Lemon'],
          ['Inji', 'Ginger'],
          ['Pachamulaku', 'Green Chilli'],
          ['Mulaku podi', 'Red Chilli Powder'],
          ['Manjal podi', 'Turmeric Powder'],
          ['Nallenna', 'Sesame Oil'],
          ['Kayam', 'Asafoetida'],
          ['Kariveppila', 'Curry Leaves'],
        ],
      },
      {
        sellerIdx: 0,
        name: 'Earthen Jar Garlic Pickle',
        slug: 'earthen-jar-garlic-pickle',
        category: 'Garlic Pickle',
        price: 230,
        weight: '250g',
        weightOptions: [{ weight: '250g', price: 230 }, { weight: '500g', price: 430 }],
        qty: 22,
        spice: 'Medium',
        shelfLife: '8 Months',
        img: '/uploads/seed/pickle-garlic.svg',
        desc: 'Whole peeled native garlic cloves slow-simmered in tamarind reduction, sesame oil, and roasted fenugreek.',
        salesCount: 24,
        ingredients: [
          ['Veluthulli', 'Garlic'],
          ['Puli', 'Tamarind'],
          ['Nallenna', 'Sesame Oil'],
          ['Mulaku podi', 'Red Chilli Powder'],
          ['Uluva', 'Fenugreek'],
          ['Kaduku', 'Mustard Seeds'],
          ['Sharkkara', 'Jaggery'],
        ],
      },
      {
        sellerIdx: 1,
        name: 'Kozhikode Mango & Garlic Fusion Pickle',
        slug: 'kozhikode-mango-garlic-fusion',
        category: 'Mango Pickle',
        price: 255,
        weight: '250g',
        weightOptions: [{ weight: '250g', price: 255 }, { weight: '500g', price: 480 }],
        qty: 30,
        spice: 'Spicy',
        shelfLife: '8 Months',
        img: '/uploads/seed/pickle-mango.svg',
        desc: 'Tangy raw mango cubes paired with roasted garlic and Kozhikode-style spice tempering. Perfect with biriyani or curd rice.',
        salesCount: 37,
        ingredients: [
          ['Manga', 'Raw Mango'],
          ['Veluthulli', 'Garlic'],
          ['Nallenna', 'Sesame Oil'],
          ['Kashmiri Mulaku', 'Kashmiri Chilli Powder'],
          ['Manjal podi', 'Turmeric Powder'],
          ['Uluva', 'Fenugreek'],
          ['Vinagiri', 'Vinegar'],
        ],
      },
      {
        sellerIdx: 1,
        name: 'Sweet & Tangy Dates Pickle',
        slug: 'sweet-tangy-dates-pickle',
        category: 'Other Traditional Pickles',
        price: 270,
        weight: '250g',
        weightOptions: [{ weight: '250g', price: 270 }, { weight: '500g', price: 510 }],
        qty: 20,
        spice: 'Mild',
        shelfLife: '10 Months',
        img: '/uploads/seed/pickle-dates.svg',
        desc: 'Malabar wedding-style dates pickle balanced with tamarind, ginger, garlic, and warm spices without any artificial sugar.',
        salesCount: 29,
        ingredients: [
          ['Eenthapazham', 'Dates'],
          ['Puli', 'Tamarind'],
          ['Inji', 'Ginger'],
          ['Veluthulli', 'Garlic'],
          ['Mulaku podi', 'Red Chilli Powder'],
          ['Vinagiri', 'Vinegar'],
          ['Nallenna', 'Sesame Oil'],
        ],
      },
      {
        sellerIdx: 1,
        name: 'Mixed Garden Vegetable Pickle',
        slug: 'mixed-garden-vegetable-pickle',
        category: 'Mixed Vegetable Pickle',
        price: 195,
        weight: '250g',
        weightOptions: [{ weight: '250g', price: 195 }, { weight: '500g', price: 370 }],
        qty: 40,
        spice: 'Medium',
        shelfLife: '6 Months',
        img: '/uploads/seed/pickle-veg.svg',
        desc: 'Crisp carrots, raw mango, lemon, and green chillies tossed in mustard-fenugreek spice oil (garlic-free recipe).',
        salesCount: 19,
        ingredients: [
          ['Carrot', 'Carrot'],
          ['Manga', 'Raw Mango'],
          ['Naranga', 'Lemon'],
          ['Pachamulaku', 'Green Chilli'],
          ['Kaduku', 'Mustard Seeds'],
          ['Uluva', 'Fenugreek'],
          ['Nallenna', 'Sesame Oil'],
        ],
      },
      {
        sellerIdx: 2,
        name: 'Kanthari Green Chilli Pickle',
        slug: 'kanthari-green-chilli-pickle',
        category: 'Chilli Pickle',
        price: 225,
        weight: '250g',
        weightOptions: [{ weight: '250g', price: 225 }, { weight: '500g', price: 420 }],
        qty: 25,
        spice: 'Extra Spicy',
        shelfLife: '9 Months',
        img: '/uploads/seed/pickle-chilli.svg',
        desc: 'Fiery homegrown bird-eye kanthari chillies mellowed in lemon juice, sesame oil, and roasted cumin-fenugreek.',
        salesCount: 27,
        ingredients: [
          ['Kanthari', 'Green Chilli'],
          ['Naranga', 'Lemon'],
          ['Nallenna', 'Sesame Oil'],
          ['Uluva', 'Fenugreek'],
          ['Jeerakam', 'Cumin Seeds'],
          ['Kalluppu', 'Crystal Salt'],
          ['Kariveppila', 'Curry Leaves'],
        ],
      },
      {
        sellerIdx: 2,
        name: 'Kottayam Nadan Chicken Pickle',
        slug: 'kottayam-nadan-chicken-pickle',
        category: 'Chicken Pickle',
        price: 360,
        weight: '250g',
        weightOptions: [{ weight: '250g', price: 360 }, { weight: '500g', price: 690 }],
        qty: 18,
        spice: 'Spicy',
        shelfLife: '4 Months',
        img: '/uploads/seed/pickle-chicken.svg',
        desc: 'Tender boneless country chicken morsels crisp-fried in pure coconut oil and slow-infused with crushed pepper, ginger, and curry leaves.',
        salesCount: 34,
        ingredients: [
          ['Kozhi', 'Chicken'],
          ['Velichenna', 'Coconut Oil'],
          ['Veluthulli', 'Garlic'],
          ['Inji', 'Ginger'],
          ['Kurumulaku', 'Black Pepper'],
          ['Mulaku podi', 'Red Chilli Powder'],
          ['Manjal podi', 'Turmeric Powder'],
          ['Kariveppila', 'Curry Leaves'],
          ['Vinagiri', 'Vinegar'],
        ],
      },
      {
        sellerIdx: 2,
        name: 'Honey-Cured Gooseberry (Nellikka) Pickle',
        slug: 'gooseberry-nellikka-pickle',
        category: 'Other Traditional Pickles',
        price: 215,
        weight: '250g',
        weightOptions: [{ weight: '250g', price: 215 }, { weight: '500g', price: 400 }],
        qty: 32,
        spice: 'Mild',
        shelfLife: '10 Months',
        img: '/uploads/seed/pickle-gooseberry.svg',
        desc: 'Vitamin-C rich wild gooseberries gently steamed and pickled in sesame oil with mustard and curry leaves — zero garlic.',
        salesCount: 16,
        ingredients: [
          ['Nellikka', 'Indian Gooseberry'],
          ['Nallenna', 'Sesame Oil'],
          ['Kaduku', 'Mustard Seeds'],
          ['Manjal podi', 'Turmeric Powder'],
          ['Mulaku podi', 'Red Chilli Powder'],
          ['Kayam', 'Asafoetida'],
          ['Kariveppila', 'Curry Leaves'],
        ],
      },
      {
        sellerIdx: 3,
        name: 'Malabar King Fish Pickle (Neymeen)',
        slug: 'malabar-king-fish-pickle',
        category: 'Fish Pickle',
        price: 390,
        weight: '250g',
        weightOptions: [{ weight: '250g', price: 390 }, { weight: '500g', price: 750 }],
        qty: 20,
        spice: 'Spicy',
        shelfLife: '4 Months',
        img: '/uploads/seed/pickle-fish.svg',
        desc: 'Fresh-caught Arabian Sea king fish cubed, marinated with turmeric and pepper, and folded into a rich Malabar masala gravy.',
        salesCount: 45,
        ingredients: [
          ['Neymeen', 'King Fish'],
          ['Nallenna', 'Sesame Oil'],
          ['Veluthulli', 'Garlic'],
          ['Inji', 'Ginger'],
          ['Kashmiri Mulaku', 'Kashmiri Chilli Powder'],
          ['Manjal podi', 'Turmeric Powder'],
          ['Uluva', 'Fenugreek'],
          ['Vinagiri', 'Vinegar'],
          ['Kariveppila', 'Curry Leaves'],
        ],
      },
      {
        sellerIdx: 3,
        name: 'Kannur Chemmeen (Prawn) Pickle',
        slug: 'kannur-chemmeen-prawn-pickle',
        category: 'Prawn Pickle',
        price: 420,
        weight: '250g',
        weightOptions: [{ weight: '250g', price: 420 }, { weight: '500g', price: 790 }],
        qty: 16,
        spice: 'Extra Spicy',
        shelfLife: '4 Months',
        img: '/uploads/seed/pickle-prawn.svg',
        desc: 'Succulent coastal prawns roasted with shallots, curry leaves, black pepper, and hand-ground fenugreek in sesame oil.',
        salesCount: 39,
        ingredients: [
          ['Chemmeen', 'Prawns'],
          ['Nallenna', 'Sesame Oil'],
          ['Veluthulli', 'Garlic'],
          ['Inji', 'Ginger'],
          ['Cheriya Ulli', 'Shallots'],
          ['Mulaku podi', 'Red Chilli Powder'],
          ['Kurumulaku', 'Black Pepper'],
          ['Vinagiri', 'Vinegar'],
        ],
      },
      {
        sellerIdx: 3,
        name: 'Spicy Bitter Gourd (Pavakka) Pickle',
        slug: 'spicy-bitter-gourd-pickle',
        category: 'Mixed Vegetable Pickle',
        price: 205,
        weight: '250g',
        weightOptions: [{ weight: '250g', price: 205 }, { weight: '500g', price: 380 }],
        qty: 24,
        spice: 'Medium',
        shelfLife: '7 Months',
        img: '/uploads/seed/pickle-veg.svg',
        desc: 'Crisp sun-dried bitter gourd rings balanced with jaggery, tamarind, and roasted garlic — a beloved Kannur delicacy.',
        salesCount: 15,
        ingredients: [
          ['Pavakka', 'Bitter Gourd'],
          ['Puli', 'Tamarind'],
          ['Sharkkara', 'Jaggery'],
          ['Veluthulli', 'Garlic'],
          ['Mulaku podi', 'Red Chilli Powder'],
          ['Nallenna', 'Sesame Oil'],
        ],
      },
    ];

    const productIds = [];
    for (const p of productsData) {
      const seller = sellerRecords[p.sellerIdx];
      const pRes = await client.query(
        `INSERT INTO products (
          seller_id, brand_id, name, slug, description, category, price, weight,
          weight_options, available_quantity, spice_level, preparation_date, shelf_life,
          availability_status, ingredients_confirmed, sales_count
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,CURRENT_DATE - INTERVAL '4 days',$12,'available',TRUE,$13)
        RETURNING id`,
        [
          seller.sellerId,
          seller.brandId,
          p.name,
          p.slug,
          p.desc,
          p.category,
          p.price,
          p.weight,
          JSON.stringify(p.weightOptions),
          p.qty,
          p.spice,
          p.shelfLife,
          p.salesCount,
        ]
      );
      const pid = pRes.rows[0].id;
      productIds.push({ pid, ...p, sellerId: seller.sellerId, brandId: seller.brandId });

      await client.query(
        `INSERT INTO product_images (product_id, image_url, is_primary, sort_order) VALUES ($1, $2, TRUE, 0)`,
        [pid, p.img]
      );

      for (let i = 0; i < p.ingredients.length; i++) {
        const [orig, stdName] = p.ingredients[i];
        const kb = ingredientMap.get(stdName.toLowerCase());
        await client.query(
          `INSERT INTO product_ingredients (
            product_id, ingredient_id, original_input, standardized_name, malayalam_name, category, is_uncertain, is_confirmed, sort_order
          ) VALUES ($1,$2,$3,$4,$5,$6,FALSE,TRUE,$7)`,
          [pid, kb ? kb.id : null, orig, stdName, kb ? kb.ml : null, kb ? kb.category : 'Spice', i]
        );
      }
    }

    // 4. Seller-Specific Discounts
    await client.query(
      `INSERT INTO discounts (seller_id, product_id, title, discount_percentage, starts_at, ends_at, is_active)
       VALUES
         ($1, $2, 'Onam Courtyard Special - 15% Off', 15, NOW() - INTERVAL '1 day', NOW() + INTERVAL '20 days', TRUE),
         ($3, $4, 'Coastal Harvest Deal - 20% Off', 20, NOW() - INTERVAL '1 day', NOW() + INTERVAL '14 days', TRUE),
         ($5, $6, 'Weekend Kitchen Treat - 10% Off', 10, NOW() - INTERVAL '1 day', NOW() + INTERVAL '10 days', TRUE)`,
      [
        productIds[0].sellerId, productIds[0].pid,
        productIds[10].sellerId, productIds[10].pid,
        productIds[4].sellerId, productIds[4].pid,
      ]
    );

    // 5. Realistic Historical Orders (Multi-vendor order + single-vendor delivered order)
    const o1Res = await client.query(
      `INSERT INTO orders (order_number, buyer_id, shipping_name, shipping_phone, shipping_address, subtotal, discount_total, delivery_charge, total_amount, payment_method, payment_status, status)
       VALUES ('AK-901201', $1, 'Ananya Menon', '+91 98471 11223', '14 Marine Drive Residency, Kochi, Kerala 682011', 660, 120, 0, 540, 'online', 'paid', 'Delivered')
       RETURNING id`,
      [buyerIds[0]]
    );
    const o1Id = o1Res.rows[0].id;
    const so1Res = await client.query(
      `INSERT INTO seller_orders (order_id, seller_id, brand_id, suborder_number, subtotal, discount_total, delivery_charge, total_amount, status, tracking_note)
       VALUES ($1, $2, $3, 'AK-901201-S1', 240, 36, 0, 204, 'Delivered', 'Delivered via India Post Speed Parcel')
       RETURNING id`,
      [o1Id, productIds[0].sellerId, productIds[0].brandId]
    );
    await client.query(
      `INSERT INTO order_items (order_id, seller_order_id, product_id, seller_id, product_name, weight, quantity, unit_price, discount_percentage, discounted_unit_price, line_total)
       VALUES ($1, $2, $3, $4, $5, '250g', 1, 240, 15, 204, 204)`,
      [o1Id, so1Res.rows[0].id, productIds[0].pid, productIds[0].sellerId, productIds[0].name]
    );

    const so2Res = await client.query(
      `INSERT INTO seller_orders (order_id, seller_id, brand_id, suborder_number, subtotal, discount_total, delivery_charge, total_amount, status, tracking_note)
       VALUES ($1, $2, $3, 'AK-901201-S2', 420, 84, 0, 336, 'Delivered', 'Hand-packed in leak-proof glass jar')
       RETURNING id`,
      [o1Id, productIds[10].sellerId, productIds[10].brandId]
    );
    await client.query(
      `INSERT INTO order_items (order_id, seller_order_id, product_id, seller_id, product_name, weight, quantity, unit_price, discount_percentage, discounted_unit_price, line_total)
       VALUES ($1, $2, $3, $4, $5, '250g', 1, 420, 20, 336, 336)`,
      [o1Id, so2Res.rows[0].id, productIds[10].pid, productIds[10].sellerId, productIds[10].name]
    );

    await client.query(
      `INSERT INTO payments (order_id, provider, transaction_ref, amount, status)
       VALUES ($1, 'razorpay_test', 'TEST-PAY-901201', 540, 'paid')`,
      [o1Id]
    );

    // Order 2 (Pending / Processing)
    const o2Res = await client.query(
      `INSERT INTO orders (order_number, buyer_id, shipping_name, shipping_phone, shipping_address, subtotal, discount_total, delivery_charge, total_amount, payment_method, payment_status, status)
       VALUES ('AK-901202', $1, 'Rahul Krishnan', '+91 98472 44556', '22 Kowdiar Garden Lane, Thiruvananthapuram, Kerala 695001', 390, 0, 49, 439, 'cod', 'pending', 'Confirmed')
       RETURNING id`,
      [buyerIds[1]]
    );
    const o2Id = o2Res.rows[0].id;
    const so3Res = await client.query(
      `INSERT INTO seller_orders (order_id, seller_id, brand_id, suborder_number, subtotal, discount_total, delivery_charge, total_amount, status)
       VALUES ($1, $2, $3, 'AK-901202-S1', 390, 0, 49, 439, 'Confirmed')
       RETURNING id`,
      [o2Id, productIds[9].sellerId, productIds[9].brandId]
    );
    await client.query(
      `INSERT INTO order_items (order_id, seller_order_id, product_id, seller_id, product_name, weight, quantity, unit_price, discount_percentage, discounted_unit_price, line_total)
       VALUES ($1, $2, $3, $4, $5, '250g', 1, 390, 0, 390, 390)`,
      [o2Id, so3Res.rows[0].id, productIds[9].pid, productIds[9].sellerId, productIds[9].name]
    );

    // 6. Seed Authentic Customer Reviews
    await client.query(
      `INSERT INTO reviews (product_id, buyer_id, order_id, rating, comment, seller_reply)
       VALUES
         ($1, $2, $3, 5, 'Tastes exactly like my grandmother used to make in Thrissur! Pure sesame oil aroma and tender mangoes.', 'Thank you so much Ananya! Glad you loved our bharani-cured batch.'),
         ($4, $2, $3, 5, 'Generous prawn pieces and authentic Kannur masala. Packed cleanly with zero leakage.', 'Nanni Ananya! Looking forward to serving your next order.'),
         ($5, $6, NULL, 4, 'Bold garlic flavour and balanced tanginess. Great alongside hot kanji and pappadam.', NULL),
         ($7, $6, NULL, 5, 'Best fish pickle online — soft neymeen cubes and rich masala.', NULL)`,
      [
        productIds[0].pid, buyerIds[0], o1Id,
        productIds[10].pid,
        productIds[2].pid, buyerIds[1],
        productIds[9].pid,
      ]
    );

    await client.query('COMMIT');
    console.log('Seeded database successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Database seed error:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

if (require.main === module) {
  seedDatabase().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { seedDatabase };
