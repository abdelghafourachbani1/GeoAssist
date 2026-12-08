export function isValidGeoPoint(point) {
  if (!point || typeof point !== 'object') {
    return false;
  }

  if (point.type !== 'Point') {
    return false;
  }

  if (!Array.isArray(point.coordinates) || point.coordinates.length !== 2) {
    return false;
  }

  const [lng, lat] = point.coordinates;

  if (typeof lng !== 'number' || typeof lat !== 'number') {
    return false;
  }

  if (!Number.isFinite(lng) || !Number.isFinite(lat)) {
    return false;
  }

  if (lng < -180 || lng > 180) {
    return false;
  }

  if (lat < -90 || lat > 90) {
    return false;
  }

  return true;
}

export function validateGeoPointOrThrow(point, fieldName = 'localisation') {
  if (!isValidGeoPoint(point)) {
    const err = new Error(
      `${fieldName} must be a valid GeoJSON Point with [longitude, latitude] in [-180, 180] and [-90, 90]`
    );
    err.name = 'ValidationError';
    err.errors = { [fieldName]: { message: err.message } };
    throw err;
  }
}