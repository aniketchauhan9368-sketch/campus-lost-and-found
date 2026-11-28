// A small error class so controllers can say: throw new AppError(404, 'Not found')
class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
module.exports = AppError;
