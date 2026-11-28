const fs = require('fs');

function notFoundApi(req, res) {
  res.status(404).json({ message: 'API route not found.' });
}

// Last stop for every error. Sends a friendly JSON message to the browser.
function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  // delete a half-uploaded file if the request failed
  if (req.file && req.file.path) fs.unlink(req.file.path, () => {});

  let status = err.status || 500;
  let message = err.message || 'Something went wrong.';

  if (err.name === 'CastError') { status = 400; message = 'Invalid ID.'; }
  else if (err.name === 'ValidationError') { status = 400; message = Object.values(err.errors).map((e) => e.message).join(' '); }
  else if (err.code === 11000) { status = 409; message = 'This record already exists.'; }
  else if (err.type === 'entity.parse.failed') { status = 400; message = 'Invalid request data.'; }

  if (status >= 500) {
    console.error(err);
    message = 'Something went wrong on the server. Please try again.';
  }
  res.status(status).json({ message });
}

module.exports = { notFoundApi, errorHandler };
