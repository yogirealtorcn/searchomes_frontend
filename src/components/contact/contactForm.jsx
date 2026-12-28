import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../../context/AuthContext";

const emptyForm = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
};

const splitName = (name) => {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return {
    firstName: parts[0] || "",
    lastName: parts.slice(1).join(" "),
  };
};

const ContactForm = ({ property = null, compact = false }) => {
  const { user, submitProgressive } = useAuth();
  const [formData, setFormData] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const id = useId();
  const formRef = useRef(null);

  useEffect(() => {
    const names = splitName(user?.name);
    setFormData((prev) => ({
      firstName: prev.firstName || names.firstName,
      lastName: prev.lastName || names.lastName,
      email: prev.email || user?.email || "",
      phone: prev.phone || user?.phone || "",
    }));
  }, [user]);

  const creds = useMemo(() => {
    const firstName = formData.firstName.trim();
    const lastName = formData.lastName.trim();
    const email = formData.email.trim();
    const phone = formData.phone.trim();
    return {
      firstName,
      lastName,
      name: [firstName, lastName].filter(Boolean).join(" "),
      email,
      phone,
    };
  }, [formData]);

  const validate = () => {
    const nextErrors = {};
    if (!creds.firstName) nextErrors.firstName = "First name is required";
    if (!creds.lastName) nextErrors.lastName = "Last name is required";
    if (!creds.email) nextErrors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(creds.email)) {
      nextErrors.email = "Enter a valid email address";
    }
    if (!creds.phone) nextErrors.phone = "Phone is required";
    else if (creds.phone.replace(/\D/g, "").length < 7) {
      nextErrors.phone = "Enter a valid phone number";
    }
    setErrors(nextErrors);
    const firstInvalid = Object.keys(nextErrors)[0];
    if (firstInvalid) {
      const field = formRef.current?.elements.namedItem(firstInvalid);
      field?.focus({ preventScroll: true });
      field?.scrollIntoView({ block: "center" });
    }
    return !firstInvalid;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
    setSubmitError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    if (!validate()) return;

    setSaving(true);
    try {
      await submitProgressive(
        {
          email: creds.email,
          phone: creds.phone,
          name: creds.name,
        },
        property
      );
      setSubmitted(true);
    } catch (err) {
      setSubmitError(
        err?.response?.data?.message || err.message || "Unable to save your details"
      );
    } finally {
      setSaving(false);
    }
  };

  const renderField = ({ name, label, type = "text", placeholder, autoComplete, inputMode }) => {
    const fieldId = `${id}-${name}`;
    const error = errors[name];
    return (
      <div className="min-w-0">
        <label htmlFor={fieldId} className="mb-1 block text-sm font-medium text-[#142333]">
          {label} <span className="text-red-600" aria-hidden="true">*</span>
        </label>
        <input
          id={fieldId}
          type={type}
          name={name}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode={inputMode}
          autoCapitalize={type === "email" ? "none" : undefined}
          spellCheck={type === "email" ? false : undefined}
          value={formData[name]}
          onChange={handleChange}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${fieldId}-error` : undefined}
          className={`min-h-11 w-full min-w-0 rounded-lg border bg-white px-3 py-2 text-base text-[#142333] ${
            error ? "border-red-500" : "border-[#cfd8e3]"
          }`}
        />
        {error ? (
          <p id={`${fieldId}-error`} className="mt-1 text-sm text-red-600">
            {error}
          </p>
        ) : null}
      </div>
    );
  };

  const Heading = compact ? "h2" : "h1";
  const checkboxClass = "h-5 w-5 shrink-0 accent-[#2864a5]";

  return (
    <div
      className={`flex flex-col items-center font-[Inter,sans-serif] p-0 ${
        compact ? "" : "pt-6 pb-12 md:min-h-screen md:justify-center md:py-0"
      }`}
    >
      <div className={`bg-white rounded-lg w-full ${compact ? "p-0" : "max-w-md p-0 md:p-8"}`}>
        <Heading className="text-2xl font-semibold text-[#142333] text-start mb-2">
          Looking to Buy a New Home ?
        </Heading>
        <p className="text-start text-gray-600 mb-5">
          Get access to exclusive details
        </p>

        {submitted ? (
          <p role="status" className="text-sm text-[#24558F] bg-[#F0F6FF] border border-[#D6E8FF] rounded-lg px-3 py-2">
            Thanks — we received your details.
          </p>
        ) : (
          <form ref={formRef} onSubmit={handleSubmit} noValidate>
            <div className="mb-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 min-[480px]:gap-2">
                {renderField({ name: "firstName", label: "First Name", placeholder: "John", autoComplete: "given-name" })}
                {renderField({ name: "lastName", label: "Last Name", placeholder: "Williams", autoComplete: "family-name" })}
              </div>
              {renderField({
                name: "email",
                label: "Email Address",
                type: "email",
                placeholder: "John.williams@gmail.com",
                autoComplete: "email",
                inputMode: "email",
              })}
              {renderField({
                name: "phone",
                label: "Phone No",
                type: "tel",
                placeholder: "3767837738",
                autoComplete: "tel",
                inputMode: "tel",
              })}
            </div>

            <div className="mb-3">
              <label className="flex min-h-11 cursor-pointer items-center gap-3">
                <input type="checkbox" className={checkboxClass} />
                <span>I'm a Realtor</span>
              </label>
              <label className="flex min-h-11 cursor-pointer items-center gap-3">
                <input type="checkbox" className={checkboxClass} />
                <span>I'm working with Realtor</span>
              </label>
              <p className="text-sm text-gray-600 mt-1">
                Please confirm the checkbox as we do not represent the clients
                having their designated realtors. We also do not co-operate with
                the realtors.
              </p>
            </div>

            <label className="mb-4 flex min-h-11 cursor-pointer items-start gap-3 py-2">
              <input type="checkbox" className={`${checkboxClass} mt-0.5`} />
              <span className="text-sm leading-6">
                By clicking, you are confirming that you have read, understood and
                agree with our{" "}
                <Link
                  to="/term-and-condition"
                  onClick={(event) => event.stopPropagation()}
                  className="text-[#24558F] underline"
                >
                  terms & condition
                </Link>{" "}
                and{" "}
                <Link
                  to="/privacy-policy"
                  onClick={(event) => event.stopPropagation()}
                  className="text-[#24558F] underline"
                >
                  privacy policy
                </Link>
                .
              </span>
            </label>

            {submitError ? (
              <p role="alert" className="text-sm text-red-600 mb-3">{submitError}</p>
            ) : null}

            <button
              type="submit"
              disabled={saving}
              aria-busy={saving}
              className="min-h-12 w-full rounded-lg bg-[#87BCFF] px-4 py-2 font-semibold text-[#142333] hover:bg-[#7FB1F0] disabled:opacity-60"
            >
              {saving ? "Saving..." : "Register"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ContactForm;
