// Demo data: 3 students, 1 administrator, 10 active reports and 2 resolved ones.
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Item = require('../models/Item');
const Match = require('../models/Match');
const Notification = require('../models/Notification');
const { runMatchingForItem } = require('../utils/matchService');

const DEMO_PASSWORD = 'Student@123';

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(10, 0, 0, 0);
  return d;
}

async function ensureAdmin() {
  const email = (process.env.ADMIN_EMAIL || 'admin@campus.edu').toLowerCase();
  let admin = await User.findOne({ email });
  if (!admin) {
    admin = await User.create({
      name: process.env.ADMIN_NAME || 'Portal Administrator',
      email,
      studentId: 'ADMIN001',
      passwordHash: await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin@12345', 10),
      role: 'admin'
    });
    console.log('Administrator account created: ' + email);
  }
  return admin;
}

async function seedDatabase({ reset = false } = {}) {
  if (reset) {
    await Promise.all([User.deleteMany({}), Item.deleteMany({}), Match.deleteMany({}), Notification.deleteMany({})]);
  }
  const admin = await ensureAdmin();
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const [riya, arjun, neha] = await User.create([
    { name: 'Riya Sharma', email: 'riya@student.edu', studentId: 'BCA240011', passwordHash: hash },
    { name: 'Arjun Verma', email: 'arjun@student.edu', studentId: 'BCA240022', passwordHash: hash },
    { name: 'Neha Singh', email: 'neha@student.edu', studentId: 'BCA240033', passwordHash: hash }
  ]);

  const items = [
    // ---- Lost ----
    { type: 'Lost', itemName: 'Black Casio calculator', category: 'Electronics', location: 'Exam Hall B', date: daysAgo(3), user: riya,
      description: 'Black Casio fx-991 scientific calculator with a small scratch on the back and the initials RS written in marker. Lost after the mid-semester exam.',
      contactInfo: 'riya@student.edu' },
    { type: 'Lost', itemName: 'Blue water bottle', category: 'Water Bottles', location: 'College Library', date: daysAgo(2), user: arjun,
      description: 'Blue steel water bottle (750 ml) with a white cap and a mountain sticker. Left on a reading table on the first floor of the library.',
      contactInfo: '9876543210' },
    { type: 'Lost', itemName: 'Student ID card', category: 'ID Cards', location: 'Near Cafeteria', date: daysAgo(4), user: neha,
      description: 'BCA third year student ID card with a blue lanyard. The name on the card is Neha Singh. Probably dropped while walking to the cafeteria.',
      contactInfo: 'neha@student.edu' },
    { type: 'Lost', itemName: 'Grey backpack', category: 'Bags', location: 'Computer Lab 2', date: daysAgo(6), user: riya,
      description: 'Grey laptop backpack with a black zip and a small keychain of a panda. Contains notebooks and a pencil box.',
      contactInfo: 'riya@student.edu' },
    { type: 'Lost', itemName: 'House key with red tag', category: 'Keys', location: 'Parking Area', date: daysAgo(1), user: arjun,
      description: 'Silver house key with a red plastic tag and a small bottle opener attached.',
      contactInfo: '9876543210' },
    // ---- Found ----
    { type: 'Found', itemName: 'ID card found near main gate', category: 'ID Cards', location: 'Main Gate', date: daysAgo(3), user: arjun, finderName: 'Arjun Verma',
      description: 'Student ID card with a blue lanyard found near the security cabin at the main gate. Deposited with me until the owner contacts.',
      contactInfo: '9876543210' },
    { type: 'Found', itemName: 'Notebook found in classroom', category: 'Books and Notes', location: 'Classroom 204', date: daysAgo(2), user: riya, finderName: 'Riya Sharma',
      description: 'Blue ruled notebook with Data Structures notes. Found on the third bench of Classroom 204 after the lecture.',
      contactInfo: 'riya@student.edu' },
    { type: 'Found', itemName: 'Earphones found near college ground', category: 'Electronics', location: 'College Ground', date: daysAgo(5), user: neha, finderName: 'Neha Singh',
      description: 'White wired earphones in a small black case, found on the bench next to the cricket pitch.',
      contactInfo: 'neha@student.edu' },
    { type: 'Found', itemName: 'Black scientific calculator', category: 'Electronics', location: 'Exam Hall B corridor', date: daysAgo(2), user: neha, finderName: 'Neha Singh',
      description: 'Black scientific calculator found on a desk after the exam. Some marker writing on the back. Kept safely with me.',
      contactInfo: 'neha@student.edu' },
    { type: 'Found', itemName: 'Blue steel bottle', category: 'Water Bottles', location: 'Library ground floor', date: daysAgo(1), user: riya, finderName: 'Riya Sharma',
      description: 'Blue steel water bottle with a white lid and a sticker, found near the library reading area.',
      contactInfo: 'riya@student.edu' }
  ];

  for (const data of items) {
    await Item.create({ ...data, status: data.type, user: data.user._id });
  }

  // Two closed cases so the statistics show something.
  const lostHoodie = await Item.create({
    type: 'Lost', itemName: 'Navy blue hoodie', category: 'Clothing', location: 'Auditorium', date: daysAgo(14), user: arjun._id,
    description: 'Navy blue hoodie with the college logo on the chest, lost after the annual function.', contactInfo: '9876543210',
    status: 'Resolved', recovered: true, recoveredAt: daysAgo(10)
  });
  const foundHoodie = await Item.create({
    type: 'Found', itemName: 'Blue hoodie with college logo', category: 'Clothing', location: 'Auditorium', date: daysAgo(13), user: neha._id,
    finderName: 'Neha Singh', description: 'Dark blue hoodie with the college logo, found on a seat in the auditorium.', contactInfo: 'neha@student.edu',
    status: 'Resolved', recovered: true, recoveredAt: daysAgo(10)
  });
  await Match.create({ lostItem: lostHoodie._id, foundItem: foundHoodie._id, score: 82, reasons: ['Same category: Clothing', 'Similar location (auditorium)'], status: 'Confirmed' });

  // Run the smart matching for all active reports (creates matches and notifications).
  const active = await Item.find({ status: { $in: ['Lost', 'Found'] } });
  for (const it of active) {
    const fresh = await Item.findById(it._id);
    await runMatchingForItem(fresh);
  }

  await Notification.create([
    { user: riya._id, message: 'Welcome to the Campus Lost and Found Portal! Report lost or found items from the dashboard.', type: 'info' },
    { user: arjun._id, message: 'Welcome to the Campus Lost and Found Portal! Report lost or found items from the dashboard.', type: 'info' },
    { user: neha._id, message: 'Welcome to the Campus Lost and Found Portal! Report lost or found items from the dashboard.', type: 'info' },
    { user: neha._id, message: 'Administrator update: Found items can be handed over at the Student Help Desk (Block A) between 10 AM and 4 PM.', type: 'admin' }
  ]);

  console.log('Demo data created. Student login: riya@student.edu / ' + DEMO_PASSWORD + ' | Admin: ' + admin.email);
}

module.exports = { seedDatabase, ensureAdmin, DEMO_PASSWORD };
