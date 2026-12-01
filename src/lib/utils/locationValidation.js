export const LOCATION_SELECTION_ERROR =
  "Please select a valid location from the Google Maps suggestions.";

/**
 * Returns true when coordinates contain finite latitude and longitude values within valid bounds.
 */
export function hasValidCoordinates(coordinates) {
  if (!coordinates || typeof coordinates !== "object") return false;
  const { lat, lng } = coordinates;
  if (
    lat === null ||
    lat === undefined ||
    lat === "" ||
    lng === null ||
    lng === undefined ||
    lng === ""
  ) {
    return false;
  }

  const numLat = typeof lat === "number" ? lat : Number(lat);
  const numLng = typeof lng === "number" ? lng : Number(lng);

  return (
    Number.isFinite(numLat) &&
    Number.isFinite(numLng) &&
    numLat >= -90 &&
    numLat <= 90 &&
    numLng >= -180 &&
    numLng <= 180
  );
}

/**
 * Returns true when the current address string corresponds to a resolved Google Places selection.
 */
export function isValidSelectedLocation(address, coordinates) {
  if (typeof address !== "string" || !address.trim()) {
    return false;
  }

  if (!hasValidCoordinates(coordinates)) {
    return false;
  }

  if (coordinates.selectedAddress || coordinates.address) {
    return (
      address === coordinates.selectedAddress ||
      address === coordinates.address
    );
  }

  return true;
}

/**
 * Validates that a lounge location was selected from Google Places suggestions.
 * In edit mode, an unchanged non-empty initialAddress remains valid without re-selecting.
 * Empty values return undefined so required-field rules remain handled by Yup schemas.
 */
export function getLoungeLocationSelectionError({
  value,
  coordinates,
  initialAddress = "",
}) {
  if (typeof value !== "string" || !value.trim()) {
    return undefined;
  }

  if (initialAddress && value === initialAddress) {
    return undefined;
  }

  if (!isValidSelectedLocation(value, coordinates)) {
    return LOCATION_SELECTION_ERROR;
  }

  return undefined;
}
