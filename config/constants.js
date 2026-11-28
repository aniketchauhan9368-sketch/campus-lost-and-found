// Values shared by the whole backend.
module.exports = {
  CATEGORIES: [
    'Electronics', 'ID Cards', 'Books and Notes', 'Bags', 'Clothing',
    'Accessories', 'Water Bottles', 'Keys', 'Other'
  ],
  STATUSES: ['Lost', 'Found', 'Potential Match', 'Claimed', 'Resolved'],
  MATCH_THRESHOLD: 40,          // minimum score (out of 100) to suggest a match
  MAX_IMAGE_SIZE: 3 * 1024 * 1024 // 3 MB
};
