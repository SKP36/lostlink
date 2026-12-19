const User = require('./models/User');
const Item = require('./models/Item');
const Match = require('./models/Match');
const Claim = require('./models/Claim');
const Notification = require('./models/Notification');
const { connectDB, disconnectDB } = require('./config/db');
const { generateMatchesForItem } = require('./services/matchService');

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

async function seedDatabase({ reset = true, silent = false } = {}) {
  const log = silent ? () => {} : console.log;

  if (reset) {
    await Promise.all([
      Notification.deleteMany({}),
      Claim.deleteMany({}),
      Match.deleteMany({}),
      Item.deleteMany({}),
      User.deleteMany({}),
    ]);
    log('[SEED] Cleared existing collections');
  }

  const [admin, aarav, maya, rohan] = await User.create([
    {
      name: 'Campus Admin',
      email: 'admin@lostlink.edu',
      password: 'Password123!',
      role: 'admin',
      department: 'Student Affairs Desk',
      phone: 'Ext. 4100',
    },
    {
      name: 'Aarav Sharma',
      email: 'aarav@lostlink.edu',
      password: 'Password123!',
      role: 'user',
      department: 'Computer Science',
      phone: '+1 555-0142',
    },
    {
      name: 'Maya Nair',
      email: 'maya@lostlink.edu',
      password: 'Password123!',
      role: 'user',
      department: 'Architecture',
      phone: '+1 555-0188',
    },
    {
      name: 'Rohan Patel',
      email: 'rohan@lostlink.edu',
      password: 'Password123!',
      role: 'user',
      department: 'Mechanical Engineering',
      phone: '+1 555-0194',
    },
  ]);

  const sampleItems = [
    // Classic high-confidence match pair: Black leather wallet near Central Library
    {
      type: 'lost',
      title: 'Black Leather Wallet',
      description:
        'Lost my black bi-fold leather wallet with a college ID card and two metro transit cards inside. Slight scratch near the Fossil logo corner.',
      category: 'Wallet & ID Cards',
      location: 'Central Library',
      locationDetail: '2nd floor quiet reading zone',
      dateOccurred: daysAgo(2),
      color: 'Black',
      brand: 'Fossil',
      contactPreference: 'platform',
      reporter: aarav._id,
    },
    {
      type: 'found',
      title: 'Found Black Wallet near Library',
      description:
        'Picked up a black leather bifold wallet left under a desk in the library reading area. Contains an ID card and transit cards. Turned in to the desk.',
      category: 'Wallet & ID Cards',
      location: 'Central Library',
      locationDetail: '2nd floor near window desks',
      dateOccurred: daysAgo(1),
      color: 'Black',
      brand: 'Fossil',
      contactPreference: 'platform',
      reporter: maya._id,
    },
    // Second high-confidence pair: Sony wireless earbuds at Cafeteria
    {
      type: 'lost',
      title: 'Sony Wireless Earbuds Case',
      description:
        'Misplaced white Sony WF-1000XM5 earbuds inside their charging case during lunch break. Case has a tiny blue sticker on the back.',
      category: 'Electronics',
      location: 'Student Union / Cafeteria',
      locationDetail: 'Table near coffee counter',
      dateOccurred: daysAgo(3),
      color: 'White',
      brand: 'Sony',
      contactPreference: 'email',
      reporter: maya._id,
    },
    {
      type: 'found',
      title: 'White Earbuds Charging Case',
      description:
        'Found a white Sony wireless earbuds charging case beside the cafeteria coffee stand. Has a small sticker on the back.',
      category: 'Electronics',
      location: 'Student Union / Cafeteria',
      locationDetail: 'Coffee kiosk seating',
      dateOccurred: daysAgo(3),
      color: 'White',
      brand: 'Sony',
      contactPreference: 'platform',
      reporter: rohan._id,
    },
    // Third pair: Silver keys with green lanyard near Engineering Block
    {
      type: 'lost',
      title: 'Hostel Keys with Green Lanyard',
      description:
        'Set of three silver house and locker keys attached to a dark green university lanyard and a small bottle opener keychain.',
      category: 'Keys',
      location: 'Engineering Block',
      locationDetail: 'Room 204 corridor',
      dateOccurred: daysAgo(4),
      color: 'Green',
      brand: '',
      contactPreference: 'platform',
      reporter: rohan._id,
    },
    {
      type: 'found',
      title: 'Keys on Green University Lanyard',
      description:
        'Three silver keys found outside Engineering Block lecture room 204 on a green lanyard with a metal keychain.',
      category: 'Keys',
      location: 'Engineering Block',
      locationDetail: 'Outside Room 204',
      dateOccurred: daysAgo(3),
      color: 'Green',
      brand: '',
      contactPreference: 'platform',
      reporter: aarav._id,
    },
    // Standalone items for browsing & filtering
    {
      type: 'lost',
      title: 'Matte Blue Hydro Flask Bottle',
      description:
        '32 oz matte navy blue insulated water bottle with several coding stickers around the bottom. Left near the bleachers after basketball practice.',
      category: 'Water Bottles & Lunchboxes',
      location: 'Sports Complex / Gym',
      locationDetail: 'Indoor court bleachers',
      dateOccurred: daysAgo(5),
      color: 'Blue',
      brand: 'Hydro Flask',
      contactPreference: 'platform',
      reporter: aarav._id,
    },
    {
      type: 'found',
      title: 'Casio Scientific Calculator',
      description:
        'Found a black Casio FX-991EX scientific calculator left behind on the back row desk after the morning thermodynamics exam.',
      category: 'Electronics',
      location: 'Science Lab Building',
      locationDetail: 'Hall B, row 8',
      dateOccurred: daysAgo(1),
      color: 'Black',
      brand: 'Casio',
      contactPreference: 'platform',
      reporter: maya._id,
    },
    {
      type: 'lost',
      title: 'Canvas Tote Bag with Sketchbook',
      description:
        'Beige cotton tote bag containing a black hardcover A4 sketchbook, Micron fineliner pens, and a brass scale ruler.',
      category: 'Bags & Backpacks',
      location: 'Main Auditorium',
      locationDetail: 'Left aisle row D',
      dateOccurred: daysAgo(6),
      color: 'Beige',
      brand: '',
      contactPreference: 'platform',
      reporter: maya._id,
    },
    {
      type: 'found',
      title: 'Silver Analog Wristwatch',
      description:
        'Classic silver stainless steel wristwatch with a dark dial found near the washroom sink on the ground floor.',
      category: 'Jewelry & Watches',
      location: 'Administration Office',
      locationDetail: 'Ground floor lobby',
      dateOccurred: daysAgo(2),
      color: 'Silver',
      brand: 'Seiko',
      contactPreference: 'platform',
      reporter: rohan._id,
    },
  ];

  const createdItems = [];
  for (const data of sampleItems) {
    const item = await Item.create(data);
    createdItems.push(item);
    await generateMatchesForItem(item, { notify: true });
  }

  // Create one realistic pending claim on the found wallet so Admin Panel immediately shows a workflow!
  const foundWallet = createdItems.find((i) => i.title === 'Found Black Wallet near Library');
  const lostWallet = createdItems.find((i) => i.title === 'Black Leather Wallet');
  if (foundWallet && lostWallet) {
    const sampleClaim = await Claim.create({
      item: foundWallet._id,
      matchedItem: lostWallet._id,
      claimant: aarav._id,
      ownershipProof:
        'It is a black Fossil bifold with a diagonal scratch near the corner logo. Inside is my CS department student ID ending in 4821 and two blue transit cards.',
      contactInfo: 'aarav@lostlink.edu / +1 555-0142',
      status: 'pending',
    });

    await Notification.create({
      user: admin._id,
      type: 'claim_submitted',
      title: 'Claim awaiting admin review',
      message: `Aarav Sharma submitted a claim for "${foundWallet.title}". Review in the Admin Panel.`,
      relatedItem: foundWallet._id,
      relatedClaim: sampleClaim._id,
    });
  }

  const matchCount = await Match.countDocuments();
  log(`[SEED] Seeded ${createdItems.length} items, 4 users (1 admin, 3 users), ${matchCount} smart matches, and 1 pending claim.`);
  log('[SEED] Demo User  -> aarav@lostlink.edu / Password123!');
  log('[SEED] Demo Admin -> admin@lostlink.edu / Password123!');
}

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      await seedDatabase({ reset: true });
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      console.error('[SEED] Error:', err);
      process.exit(1);
    }
  })();
}

module.exports = { seedDatabase };
