// Show exactly what MLS sent: 0 stays 0, and a missing value is "N/A". Never guess a count.
const firstNumber = (...values) => {
  for (const value of values) {
    if (value == null || value === "") continue;
    const number = Number(value);
    if (Number.isFinite(number)) return number;
  }
  return "N/A";
};

const optionalNumber = (value) => {
  if (value == null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

// Match MLS cards: basement bedrooms stay separate, so 4 above + 3 below is "4 + 3".
export const listingBedrooms = (property = {}) => {
  const above = optionalNumber(property.BedroomsAboveGrade);
  const below = optionalNumber(property.BedroomsBelowGrade);
  if (above != null && below != null && below !== 0) return `${above} + ${below}`;
  if (above != null) return above;
  return firstNumber(property.BedroomsTotal, property.Bedrooms, property.bedrooms);
};

export const listingBathrooms = (property = {}) =>
  firstNumber(
    property.BathroomsTotalInteger,
    property.BathroomsTotal,
    property.Bathrooms,
    property.bathrooms
  );
