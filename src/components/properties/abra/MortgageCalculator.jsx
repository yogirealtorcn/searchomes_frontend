import { useEffect, useId, useState } from "react";
import PropTypes from "prop-types";

const hasAmount = (value) => value !== "" && Number.isFinite(Number(value));

const parseListingAmount = (value) => {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? amount : null;
};

const downPaymentFor = (amount) =>
  amount == null ? "" : Math.round(amount * 0.2 * 100) / 100;

// Canadian fixed mortgages are compounded semi-annually, not monthly.
const canadianMonthlyRate = (annualRatePercent) =>
  Math.pow(1 + annualRatePercent / 100 / 2, 1 / 6) - 1;

const mortgagePaymentAmount = (loanAmount, annualRatePercent, termYears) => {
  const payments = termYears * 12;
  if (!(loanAmount > 0) || !(payments > 0) || annualRatePercent < 0) return 0;
  if (annualRatePercent === 0) return loanAmount / payments;
  const monthlyRate = canadianMonthlyRate(annualRatePercent);
  return (
    (loanAmount * monthlyRate) /
    (1 - Math.pow(1 + monthlyRate, -payments))
  );
};

const money = (value) => {
  if (value == null) return "—";
  const amount = Number(value);
  const text = Math.abs(amount).toLocaleString("en-CA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${amount < 0 ? "-" : ""}$${text}`;
};

const MortgageCalculator = ({ embedded = false, amount }) => {
  const id = useId();
  const prefillAmount = parseListingAmount(amount);
  const [homePrice, setHomePrice] = useState(prefillAmount ?? "");
  const [downPayment, setDownPayment] = useState(downPaymentFor(prefillAmount));
  const [term, setTerm] = useState(30);
  const [rate, setRate] = useState(3.95);
  const [propertyTax, setPropertyTax] = useState("");
  const [maintenanceCost, setMaintenanceCost] = useState("");
  const [rentalIncome, setRentalIncome] = useState("");

  useEffect(() => {
    const nextAmount = parseListingAmount(amount);
    if (nextAmount == null) return;
    setHomePrice(nextAmount);
    setDownPayment(downPaymentFor(nextAmount));
  }, [amount]);

  // Helper function to handle empty input values
  const handleInputChange = (setter) => (e) => {
    const value = e.target.value;
    setter(value === "" ? "" : Number(value));
  };

  const priceReady = hasAmount(homePrice);
  const downReady = hasAmount(downPayment);
  const downExceedsPrice =
    priceReady && downReady && Number(downPayment) > Number(homePrice);
  const loanAmount =
    priceReady && downReady && !downExceedsPrice
      ? Number(homePrice) - Number(downPayment)
      : 0;
  const rateReady = hasAmount(rate) && Number(rate) >= 0;

  const mortgagePayment = downExceedsPrice
    ? null
    : loanAmount > 0 && rateReady
      ? mortgagePaymentAmount(loanAmount, Number(rate), term).toFixed(2)
      : "0.00";

  const monthlyPayment =
    mortgagePayment == null
      ? null
      : parseFloat(mortgagePayment) +
        (propertyTax ? propertyTax : 0) +
        (maintenanceCost ? maintenanceCost : 0);

  const cashFlow =
    monthlyPayment == null
      ? null
      : rentalIncome !== ""
        ? (rentalIncome - monthlyPayment).toFixed(2)
        : "0.00";

  return (
    <div
      className={
        embedded
          ? "mortgage-embedded space-y-4 text-[#142333]"
          : "max-w-md mx-auto bg-white rounded-lg space-y-5 text-gray-800 md:p-6 md:shadow-lg"
      }
    >
      {embedded ? null : (
        <h2 className="text-xl md:text-2xl font-bold text-center">
          Mortgage Calculator
        </h2>
      )}

      {/* Home Price & Down Payment */}
      <div className="space-y-4">
        <div className="space-y-1">
          <label htmlFor={`${id}-homeprice`} className="block text-sm">Home Price ($)</label>
          <input
            id={`${id}-homeprice`}
            inputMode="numeric"
            type="number"
            value={homePrice}
            onChange={handleInputChange(setHomePrice)}
            className="min-h-11 w-full min-w-0 p-3 border rounded bg-white text-base"
            placeholder="Enter home price"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor={`${id}-downpayment`} className="block text-sm">Down Payment ($)</label>
          <input
            id={`${id}-downpayment`}
            inputMode="numeric"
            type="number"
            value={downPayment}
            onChange={handleInputChange(setDownPayment)}
            aria-invalid={downExceedsPrice}
            className={`min-h-11 w-full min-w-0 p-3 border rounded bg-white text-base ${
              downExceedsPrice ? "border-red-500" : ""
            }`}
            placeholder="Enter down payment"
          />
          {downExceedsPrice ? (
            <p className="text-sm text-red-600" role="alert">
              Down payment cannot be larger than the home price.
            </p>
          ) : null}
        </div>
      </div>

      {/* Term & Interest Rate */}
      <div className="space-y-4">
        <div className="space-y-1">
          <label htmlFor={`${id}-termyears`} className="block text-sm">Term (Years)</label>
          <select
            id={`${id}-termyears`}
            value={term}
            onChange={(e) => setTerm(Number(e.target.value))}
            className="min-h-11 w-full min-w-0 p-3 border rounded bg-white text-base"
          >
            {[10, 15, 20, 25, 30].map((y) => (
              <option key={y} value={y}>
                {y} years
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor={`${id}-rate`} className="block text-sm">Rate (%)</label>
          <input
            id={`${id}-rate`}
            inputMode="decimal"
            type="number"
            value={rate}
            onChange={handleInputChange(setRate)}
            className="min-h-11 w-full min-w-0 p-3 border rounded bg-white text-base"
            placeholder="Enter rate"
          />
        </div>
      </div>

      {/* Mortgage Payment */}
      {embedded ? (
        <dl className="rounded-[10px] bg-[#F7F8FA] px-3 py-3 text-sm leading-5">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[#697586]">Mortgage Payment</dt>
            <dd className="font-semibold tabular-nums">
              {money(mortgagePayment)}
            </dd>
          </div>
        </dl>
      ) : (
      <div className="pt-2">
        <h3 className="text-base md:text-lg font-semibold">
          Mortgage Payment:{" "}
          <span className="text-gray-900">
            {mortgagePayment == null ? "—" : `$${mortgagePayment}`}
          </span>
        </h3>
      </div>
      )}

      {/* Cash Flow Analysis */}
      <h2
        className={
          embedded
            ? "!mt-5 border-t border-[#eef1f4] pt-5 text-base font-semibold leading-6"
            : "text-lg md:text-xl font-bold text-center"
        }
      >
        Cash Flow Analysis
      </h2>

      <div className="space-y-4">
        <div className="space-y-1">
          <label htmlFor={`${id}-propertytaxmonthly`} className="block text-sm">Property Tax (Monthly $)</label>
          <input
            id={`${id}-propertytaxmonthly`}
            inputMode="numeric"
            type="number"
            value={propertyTax}
            onChange={handleInputChange(setPropertyTax)}
            className="min-h-11 w-full min-w-0 p-3 border rounded bg-white text-base"
            placeholder="Enter tax"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor={`${id}-maintenancecost`} className="block text-sm">Maintenance Cost ($)</label>
          <input
            id={`${id}-maintenancecost`}
            inputMode="numeric"
            type="number"
            value={maintenanceCost}
            onChange={handleInputChange(setMaintenanceCost)}
            className="min-h-11 w-full min-w-0 p-3 border rounded bg-white text-base"
            placeholder="Enter cost"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor={`${id}-rentalincome`} className="block text-sm">Rental Income ($)</label>
          <input
            id={`${id}-rentalincome`}
            inputMode="numeric"
            type="number"
            value={rentalIncome}
            onChange={handleInputChange(setRentalIncome)}
            className="min-h-11 w-full min-w-0 p-3 border rounded bg-white text-base"
            placeholder="Enter income"
          />
        </div>
      </div>

      {/* Summary */}
      {embedded ? (
        <dl className="space-y-2 rounded-[10px] bg-[#F7F8FA] px-3 py-3 text-sm leading-5">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[#697586]">Monthly Payment</dt>
            <dd className="font-semibold tabular-nums">
              {money(monthlyPayment)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[#697586]">Cash Flow</dt>
            <dd
              className={`font-semibold tabular-nums ${
                cashFlow != null && cashFlow < 0 ? "text-red-600" : "text-green-700"
              }`}
            >
              {money(cashFlow)}
            </dd>
          </div>
        </dl>
      ) : (
      <div className="pt-2 space-y-1">
        <h3 className="text-base md:text-lg font-semibold">
          Monthly Payment:{" "}
          <span className="text-gray-900">
            {monthlyPayment == null ? "—" : `$${monthlyPayment.toFixed(2)}`}
          </span>
        </h3>
        <h3
          className={`text-base md:text-lg font-semibold ${
            cashFlow != null && cashFlow < 0 ? "text-red-500" : "text-green-500"
          }`}
        >
          Cash Flow: {cashFlow == null ? "—" : `$${cashFlow}`}
        </h3>
      </div>
      )}
    </div>
  );
};

MortgageCalculator.propTypes = {
  embedded: PropTypes.bool,
  amount: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
};

export default MortgageCalculator;
