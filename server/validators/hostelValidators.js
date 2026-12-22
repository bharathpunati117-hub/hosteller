import AppError from '../utils/AppError.js'

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

const requiredString = (value, label, maximum) => {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new AppError(`${label} is required`, 400)
  }

  const result = value.trim()
  if (result.length > maximum) {
    throw new AppError(`${label} must be ${maximum} characters or fewer`, 400)
  }

  return result
}

const parseNumber = (value, label, { minimum = 0, integer = false } = {}) => {
  if (value === undefined || value === null || value === '') {
    throw new AppError(`${label} is required`, 400)
  }

  const result = Number(value)
  if (!Number.isFinite(result) || result < minimum || (integer && !Number.isInteger(result))) {
    throw new AppError(`${label} is invalid`, 400)
  }

  return result
}

const validateHttpUrl = (value, label) => {
  const rawUrl = requiredString(value, label, 2000)

  try {
    const url = new URL(rawUrl)
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
      throw new Error('Unsupported URL')
    }
  } catch {
    throw new AppError(`${label} must be a valid HTTP or HTTPS URL`, 400)
  }

  return rawUrl
}

export const validateHostelInput = (body) => {
  if (!isObject(body)) {
    throw new AppError('A JSON request body is required', 400)
  }

  const hostelName = requiredString(body.hostelName, 'Hostel name', 150)
  const description = requiredString(body.description, 'Description', 2000)
  const city = requiredString(body.city, 'City', 100)
  const address = requiredString(body.address, 'Address', 500)
  const locationUrl =
    body.locationUrl === undefined || body.locationUrl === ''
      ? ''
      : validateHttpUrl(body.locationUrl, 'Location URL')
  const hostelType = requiredString(body.hostelType, 'Hostel type', 20)
  const hostelTypes = ['BOYS', 'GIRLS', 'CO_ED']

  if (!hostelTypes.includes(hostelType)) {
    throw new AppError('Hostel type must be BOYS, GIRLS, or CO_ED', 400)
  }

  const monthlyRent = parseNumber(body.monthlyRent, 'Monthly rent', { minimum: 1 })
  const availableBeds = parseNumber(body.availableBeds, 'Available beds', {
    minimum: 0,
    integer: true,
  })

  if (!Array.isArray(body.roomTypes) || body.roomTypes.length === 0 || body.roomTypes.length > 10) {
    throw new AppError('Provide between 1 and 10 room types', 400)
  }

  const roomTypes = body.roomTypes.map((room) => {
    if (!isObject(room)) {
      throw new AppError('Each room type must be an object', 400)
    }

    return {
      name: requiredString(room.name, 'Room type name', 50),
      rent: parseNumber(room.rent, 'Room type rent', { minimum: 1 }),
    }
  })

  const amenities = body.amenities === undefined ? [] : body.amenities
  if (
    !Array.isArray(amenities) ||
    amenities.length > 30 ||
    amenities.some((amenity) => typeof amenity !== 'string' || amenity.trim().length === 0)
  ) {
    throw new AppError('Amenities must be a list of up to 30 non-empty strings', 400)
  }

  const images = body.images === undefined ? [] : body.images
  if (!Array.isArray(images) || images.length > 10) {
    throw new AppError('Provide no more than 10 image URLs', 400)
  }

  const normalizedImages = images.map((image) => validateHttpUrl(image, 'Image URL'))
  if (new Set(normalizedImages).size !== normalizedImages.length) {
    throw new AppError('Image URLs must not be duplicated', 400)
  }

  const contactNumber = requiredString(body.contactNumber, 'Contact number', 20)
  if (contactNumber.replace(/\D/g, '').length < 7) {
    throw new AppError('Please enter a valid contact number', 400)
  }

  if (body.foodAvailable !== undefined && typeof body.foodAvailable !== 'boolean') {
    throw new AppError('Food availability must be true or false', 400)
  }

  return {
    hostelName,
    description,
    city,
    address,
    locationUrl,
    hostelType,
    monthlyRent,
    roomTypes,
    availableBeds,
    amenities: [...new Set(amenities.map((amenity) => amenity.trim()))],
    foodAvailable: body.foodAvailable ?? false,
    contactNumber,
    images: normalizedImages,
  }
}
