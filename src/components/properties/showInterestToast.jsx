import { toast } from "react-toastify";
import InterestToast from "./InterestToast";

const interestToastId = (listingKey, tone) =>
  `property-interest-${tone}-${listingKey}`;

const showInterestToast = ({ listingKey, tone, title, body, autoClose }) => {
  toast(
    ({ closeToast }) => (
      <InterestToast
        title={title}
        body={body}
        tone={tone}
        closeToast={closeToast}
      />
    ),
    {
      toastId: interestToastId(listingKey, tone),
      position: "bottom-right",
      autoClose,
      type: tone === "error" ? "error" : "success",
      hideProgressBar: false,
      closeOnClick: false,
      pauseOnHover: true,
      pauseOnFocusLoss: true,
      draggable: false,
      closeButton: false,
      icon: false,
      className: "interest-toastify",
    }
  );
};

export default showInterestToast;
