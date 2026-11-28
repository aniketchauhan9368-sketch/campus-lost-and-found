// Smart matching: compares one LOST report with one FOUND report and returns a
// score from 0 to 100 plus a list of human-readable reasons.
//
//   Category similarity  25 points
//   Name similarity      25 points
//   Keyword similarity   20 points   (words from the descriptions)
//   Location similarity  15 points
//   Date proximity       15 points
//
// This is a simple suggestion system. It never guarantees a match.

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'of', 'in', 'on', 'at', 'to', 'for', 'with', 'near', 'by', 'from',
  'is', 'was', 'it', 'its', 'my', 'me', 'i', 'this', 'that', 'has', 'have', 'had', 'found', 'lost',
  'there', 'some', 'very', 'been', 'are', 'be', 'into', 'inside', 'outside', 'around', 'left',
  'college', 'campus', 'please', 'contact', 'item', 'one'
]);

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w))
    .map((w) => (w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w)); // very simple plural handling
}

function sameWord(a, b) {
  if (a === b) return true;
  // allow "bottle" ~ "bottles", "calc" ~ "calculator" (shared prefix of 4+ letters)
  const short = a.length <= b.length ? a : b;
  const long = a.length <= b.length ? b : a;
  return short.length >= 4 && long.startsWith(short);
}

// Returns the shared words and a 0-1 overlap ratio.
function overlap(listA, listB) {
  const a = [...new Set(listA)];
  const b = [...new Set(listB)];
  if (!a.length || !b.length) return { ratio: 0, shared: [] };
  const shared = a.filter((x) => b.some((y) => sameWord(x, y)));
  const ratio = shared.length / Math.min(a.length, b.length);
  return { ratio: Math.min(1, ratio), shared };
}

function scorePair(lost, found) {
  let total = 0;
  const reasons = [];

  // 1. Category (25)
  if (lost.category === found.category) {
    total += 25;
    reasons.push('Same category: ' + lost.category);
  } else if (lost.category === 'Other' || found.category === 'Other') {
    total += 5;
  }

  // 2. Name (25)
  const name = overlap(tokenize(lost.itemName), tokenize(found.itemName));
  if (name.shared.length) {
    total += Math.round(name.ratio * 25);
    reasons.push('Similar item name (' + name.shared.join(', ') + ')');
  }

  // 3. Description keywords (20) - names are included so "black" in a name still counts
  const kwLost = tokenize(lost.description + ' ' + lost.itemName);
  const kwFound = tokenize(found.description + ' ' + found.itemName);
  const kw = overlap(kwLost, kwFound);
  if (kw.shared.length) {
    total += Math.round(Math.min(1, kw.ratio * 1.5) * 20);
    reasons.push('Common keywords: ' + kw.shared.slice(0, 5).join(', '));
  }

  // 4. Location (15)
  const loc = overlap(tokenize(lost.location), tokenize(found.location));
  if (loc.shared.length) {
    total += Math.round(loc.ratio * 15);
    reasons.push('Similar location (' + loc.shared.join(', ') + ')');
  }

  // 5. Date proximity (15) - an item is normally found on or after the day it was lost
  const dayMs = 24 * 60 * 60 * 1000;
  const diff = Math.round((new Date(found.date) - new Date(lost.date)) / dayMs); // days
  const gap = Math.abs(diff);
  let datePoints = 15 * Math.max(0, 1 - gap / 14);
  if (diff < -1) datePoints *= 0.4; // found long BEFORE it was lost is less likely
  datePoints = Math.round(datePoints);
  if (datePoints > 0) {
    total += datePoints;
    reasons.push(gap === 0 ? 'Reported on the same date' : 'Dates are ' + gap + ' day(s) apart');
  }

  return { score: Math.min(100, total), reasons };
}

module.exports = { scorePair, tokenize };
