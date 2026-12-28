// Show exactly what MLS sent: 0 stays 0, and a missing value is "N/A". Never guess a count.
const firstNumber = (...values) => {
  for (const value of values) {
    if (value == null || value === "") continue;
    const number = Number(value);
    if (Number.isFinite(number)) return number;
  }
  return "N/A";
};

export const listingBedrooms = (property = {}) =>
  firstNumber(property.BedroomsTotal, property.Bedrooms, property.bedrooms);

export const listingBathrooms = (property = {}) =>
  firstNumber(
    property.BathroomsTotalInteger,
    property.BathroomsTotal,
    property.Bathrooms,
    property.bathrooms
  );
