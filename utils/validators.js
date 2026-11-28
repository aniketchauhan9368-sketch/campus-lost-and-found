const { CATEGORIES } = require('../config/constants');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function str(v) {
  return typeof v === 'string' ? v.trim() : '';
}

function validateRegistration(body) {
  const errors = [];
  const name = str(body.name);
  const email = str(body.email).toLowerCase();
  const studentId = str(body.studentId).toUpperCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const confirm = typeof body.confirmPassword === 'string' ? body.confirmPassword : '';

  if (name.length < 2 || name.length > 80) errors.push('Full name must be 2 to 80 characters.');
  else if (!/^[A-Za-z][A-Za-z .'-]*$/.test(name)) errors.push('Full name can contain only letters, spaces and . \' -');

  if (!EMAIL_RE.test(email)) errors.push('Please enter a valid college email address.');
  else if (process.env.COLLEGE_EMAIL_DOMAIN) {
    const domain = process.env.COLLEGE_EMAIL_DOMAIN.trim().toLowerCase().replace(/^@/, '');
    if (domain && !email.endsWith('@' + domain)) errors.push('Please use your college email (ending with @' + domain + ').');
  }

  if (!/^[A-Z0-9-]{4,20}$/.test(studentId)) errors.push('Student ID must be 4 to 20 letters or numbers.');

  if (password.length < 8) errors.push('Password must be at least 8 characters long.');
  else if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) errors.push('Password must contain at least one letter and one number.');
  if (password.length > 72) errors.push('Password must be at most 72 characters long.');
  if (password !== confirm) errors.push('Password and confirm password do not match.');

  return { errors, data: { name, email, studentId, password } };
}

function validateItem(body, type) {
  const errors = [];
  const data = {
    itemName: str(body.itemName),
    category: str(body.category),
    description: str(body.description),
    location: str(body.location),
    contactInfo: str(body.contactInfo),
    finderName: str(body.finderName)
  };

  if (data.itemName.length < 2 || data.itemName.length > 100) errors.push('Item name must be 2 to 100 characters.');
  if (!CATEGORIES.includes(data.category)) errors.push('Please choose a valid category.');
  if (data.description.length < 10 || data.description.length > 1000) errors.push('Description must be 10 to 1000 characters.');
  if (data.location.length < 2 || data.location.length > 150) errors.push('Location must be 2 to 150 characters.');

  const contact = data.contactInfo;
  const isEmail = EMAIL_RE.test(contact);
  const isPhone = /^[0-9+\-\s()]{7,20}$/.test(contact);
  if (!isEmail && !isPhone) errors.push('Contact information must be a valid email address or phone number.');

  const parsed = new Date(body.date);
  if (!body.date || isNaN(parsed.getTime())) errors.push((type === 'Lost' ? 'Lost' : 'Found') + ' date is required.');
  else {
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);
    if (parsed > endOfToday) errors.push('Date cannot be in the future.');
    if (parsed < new Date('2000-01-01')) errors.push('Date is not valid.');
    data.date = parsed;
  }

  if (type === 'Found') {
    if (data.finderName.length < 2 || data.finderName.length > 80) errors.push('Finder name must be 2 to 80 characters.');
  } else {
    data.finderName = '';
  }

  return { errors, data };
}

module.exports = { validateRegistration, validateItem, EMAIL_RE };
