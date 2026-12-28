import PropTypes from "prop-types";
import { Check, X } from "lucide-react";

const InterestToast = ({ title, body, tone = "success", closeToast }) => {
  const isError = tone === "error";

  return (
    <div
      className="interest-toast"
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
    >
      <span
        className={`interest-toast-icon ${isError ? "is-error" : "is-success"}`}
        aria-hidden="true"
      >
        {isError ? (
          <X className="h-3.5 w-3.5" strokeWidth={2.5} />
        ) : (
          <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
        )}
      </span>
      <div className="interest-toast-copy">
        <p className="interest-toast-title">{title}</p>
        <p className="interest-toast-body">{body}</p>
      </div>
      <button
        type="button"
        className="interest-toast-dismiss"
        onClick={closeToast}
        aria-label="Dismiss notification"
      >
        <X className="h-4 w-4" strokeWidth={2} />
      </button>
    </div>
  );
};

InterestToast.propTypes = {
  title: PropTypes.string.isRequired,
  body: PropTypes.string.isRequired,
  tone: PropTypes.oneOf(["success", "error"]),
  closeToast: PropTypes.func,
};

export default InterestToast;
