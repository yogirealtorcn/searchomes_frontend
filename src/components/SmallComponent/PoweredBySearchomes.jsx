import PropTypes from "prop-types";

const PoweredBySearchomes = ({ className = "" }) => (
  <p className={`text-sm leading-5 text-gray-500 sm:text-base sm:leading-6 ${className}`}>
    Powered by <span className="font-semibold text-[#2864a5]">Searchomes</span>
  </p>
);

PoweredBySearchomes.propTypes = {
  className: PropTypes.string,
};

export default PoweredBySearchomes;
