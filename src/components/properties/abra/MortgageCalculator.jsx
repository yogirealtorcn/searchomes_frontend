import { useState } from "react";

const MortgageCalculator = () => {
  const [homePrice, setHomePrice] = useState("");
  const [downPayment, setDownPayment] = useState("");
  const [term, setTerm] = useState(25);
  const [rate, setRate] = useState("");
  const [propertyTax, setPropertyTax] = useState("");
  const [maintenanceCost, setMaintenanceCost] = useState("");
  const [rentalIncome, setRentalIncome] = useState("");

  // Helper function to handle empty input values
  const handleInputChange = (setter) => (e) => {
    const value = e.target.value;
    setter(value === "" ? "" : Number(value));
  };

  const loanAmount = homePrice && downPayment ? homePrice - downPayment : 0;
  const monthlyInterestRate = rate ? rate / 100 / 12 : 0;
  const numPayments = term * 12;

  const mortgagePayment =
    loanAmount > 0 && monthlyInterestRate > 0
      ? (
          (loanAmount * monthlyInterestRate) /
          (1 - Math.pow(1 + monthlyInterestRate, -numPayments))
        ).toFixed(2)
      : "0.00";

  const monthlyPayment =
    parseFloat(mortgagePayment) +
    (propertyTax ? propertyTax : 0) +
    (maintenanceCost ? maintenanceCost : 0);

  const cashFlow =
    rentalIncome !== "" ? (rentalIncome - monthlyPayment).toFixed(2) : "0.00";

  return (
    <div className="p-4 md:p-6 max-w-md mx-auto bg-white shadow-lg rounded-lg space-y-5 text-gray-800">
      <h2 className="text-xl md:text-2xl font-bold text-center">
        Mortgage Calculator
      </h2>

      {/* Home Price & Down Payment */}
      <div className="space-y-4">
        <div className="space-y-1">
          <label className="text-sm">Home Price ($)</label>
          <input
            type="number"
            value={homePrice}
            onChange={handleInputChange(setHomePrice)}
            className="w-full p-3 border rounded text-sm"
            placeholder="Enter home price"
          />
        </div>
        <div className="space-y-1">
          <label className="text-sm">Down Payment ($)</label>
          <input
            type="number"
            value={downPayment}
            onChange={handleInputChange(setDownPayment)}
            className="w-full p-3 border rounded text-sm"
            placeholder="Enter down payment"
          />
        </div>
      </div>

      {/* Term & Interest Rate */}
      <div className="space-y-4">
        <div className="space-y-1">
          <label className="text-sm">Term (Years)</label>
          <select
            value={term}
            onChange={(e) => setTerm(Number(e.target.value))}
            className="w-full p-3 border rounded text-sm"
          >
            {[10, 15, 20, 25, 30].map((y) => (
              <option key={y} value={y}>
                {y} years
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-sm">Rate (%)</label>
          <input
            type="number"
            value={rate}
            onChange={handleInputChange(setRate)}
            className="w-full p-3 border rounded text-sm"
            placeholder="Enter rate"
          />
        </div>
      </div>

      {/* Mortgage Payment */}
      <div className="pt-2">
        <h3 className="text-base md:text-lg font-semibold">
          Mortgage Payment: <span className="text-gray-900">${mortgagePayment}</span>
        </h3>
      </div>

      {/* Cash Flow Analysis */}
      <h2 className="text-lg md:text-xl font-bold text-center">
        Cash Flow Analysis
      </h2>

      <div className="space-y-4">
        <div className="space-y-1">
          <label className="text-sm">Property Tax (Monthly $)</label>
          <input
            type="number"
            value={propertyTax}
            onChange={handleInputChange(setPropertyTax)}
            className="w-full p-3 border rounded text-sm"
            placeholder="Enter tax"
          />
        </div>
        <div className="space-y-1">
          <label className="text-sm">Maintenance Cost ($)</label>
          <input
            type="number"
            value={maintenanceCost}
            onChange={handleInputChange(setMaintenanceCost)}
            className="w-full p-3 border rounded text-sm"
            placeholder="Enter cost"
          />
        </div>
        <div className="space-y-1">
          <label className="text-sm">Rental Income ($)</label>
          <input
            type="number"
            value={rentalIncome}
            onChange={handleInputChange(setRentalIncome)}
            className="w-full p-3 border rounded text-sm"
            placeholder="Enter income"
          />
        </div>
      </div>

      {/* Summary */}
      <div className="pt-2 space-y-1">
        <h3 className="text-base md:text-lg font-semibold">
          Monthly Payment: <span className="text-gray-900">${monthlyPayment.toFixed(2)}</span>
        </h3>
        <h3
          className={`text-base md:text-lg font-semibold ${
            cashFlow < 0 ? "text-red-500" : "text-green-500"
          }`}
        >
          Cash Flow: ${cashFlow}
        </h3>
      </div>
    </div>
  );
};

export default MortgageCalculator;
