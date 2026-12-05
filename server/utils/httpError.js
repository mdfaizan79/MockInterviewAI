/**
 * Create an Error that carries an HTTP status code so controllers can rely
 * on the global error handler instead of repeating response boilerplate.
 */
export const httpError = (message, status = 400, extra = {}) =>
  Object.assign(new Error(message), { status, ...extra })
