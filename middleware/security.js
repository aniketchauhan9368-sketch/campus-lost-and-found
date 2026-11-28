// Basic security helpers (no extra packages needed).

// Adds safe HTTP headers.
function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
      "font-src https://fonts.gstatic.com; img-src 'self' data: blob:; frame-ancestors 'none'"
  );
  next();
}

// Rejects state-changing requests that come from a different website (basic CSRF protection).
function sameOrigin(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  if (origin) {
    try {
      if (new URL(origin).host !== req.get('host')) {
        return res.status(403).json({ message: 'Request blocked: it came from a different website.' });
      }
    } catch (e) {
      return res.status(403).json({ message: 'Request blocked.' });
    }
  }
  next();
}

// Very small in-memory limiter, used on login and register to slow down password guessing.
function rateLimit({ windowMs, max, message }) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip;
    const entry = hits.get(key) || { count: 0, reset: now + windowMs };
    if (now > entry.reset) {
      entry.count = 0;
      entry.reset = now + windowMs;
    }
    entry.count += 1;
    hits.set(key, entry);
    if (entry.count > max) return res.status(429).json({ message });
    next();
  };
}

module.exports = { securityHeaders, sameOrigin, rateLimit };
