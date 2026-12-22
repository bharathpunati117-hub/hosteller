import AppError from './AppError.js'

export const parsePositiveInteger = (value, fallback, maximum) => {
  if (value === undefined) {
    return fallback
  }

  if (!/^\d+$/.test(String(value)) || Number(value) < 1) {
    throw new AppError('Pagination values must be positive integers', 400)
  }

  return Math.min(Number(value), maximum)
}

export const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
