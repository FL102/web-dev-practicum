export class ApiError extends Error {
  constructor(status, message, fields) {
    super(message)
    this.status = status
    this.fields = fields
  }

  static badRequest(message, fields) {
    return new ApiError(400, message, fields)
  }

  static notFound(message) {
    return new ApiError(404, message)
  }

  static conflict(message) {
    return new ApiError(409, message)
  }
}
