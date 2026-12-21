class RequestError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
  }
}

module.exports = { RequestError };
