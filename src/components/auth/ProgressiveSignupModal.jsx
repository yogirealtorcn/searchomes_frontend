import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { setPendingSearchPath } from "../../utils/pendingSearch";
import { useDialog } from "../../hooks/useDialog";

// Ignore the second half of a double click after a step changes.
const STEP_CHANGE_GUARD_MS = 700;

const REQUIRED_MESSAGES = {
  email: "Email is required",
  phone: "Phone is required",
  name: "Name is required",
};

/** The first detail we have not saved yet, so no step can be skipped. */
const firstMissingStep = (user) =>
  ["email", "phone", "name"].find((key) => !String(user?.[key] || "").trim()) ||
  "email";

const ProgressiveSignupModal = () => {
  const { signupOpen, closeSignup, user, submitProgressive, hasAccess } = useAuth();
  const step = firstMissingStep(user);
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);
  const stepShownAt = useRef(0);

  useEffect(() => {
    if (!signupOpen) return;
    setValue("");
    setError("");
    stepShownAt.current = Date.now();
  }, [signupOpen, step]);

  useEffect(() => {
    if (signupOpen && hasAccess) {
      closeSignup();
    }
  }, [signupOpen, hasAccess, closeSignup]);

  const dismiss = () => {
    setPendingSearchPath("");
    closeSignup();
  };
  const open = Boolean(signupOpen && !hasAccess);
  const dialogRef = useDialog(open, dismiss);

  useEffect(() => {
    if (!open) return;
    dialogRef.current?.querySelector("[data-autofocus]")?.focus({ preventScroll: true });
  }, [open, step, dialogRef]);

  if (!signupOpen || hasAccess) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting.current) return;

    const currentValue = value.trim();
    if (!currentValue) {
      if (Date.now() - stepShownAt.current < STEP_CHANGE_GUARD_MS) return;
      setError(REQUIRED_MESSAGES[step]);
      return;
    }

    setError("");
    submitting.current = true;
    setSaving(true);
    try {
      // Saving updates `user`, which moves the form to the next missing detail.
      // Once all three are saved, submitProgressive leaves or reloads the page.
      await submitProgressive({ [step]: currentValue });
    } catch (err) {
      setError(
        err?.response?.data?.message || err.message || "Something went wrong"
      );
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  };

  const completedCount = [user?.email, user?.phone, user?.name].filter((item) =>
    String(item || "").trim()
  ).length;
  const missingCount = 3 - completedCount;

  const title =
    step === "email"
      ? "Unlock listing details"
      : step === "phone"
        ? "Continue signup"
        : "Almost done";

  const subtitle =
    step === "email"
      ? "Enter your email to unlock price and street address for this property."
      : step === "phone"
        ? missingCount > 1
          ? "Add your phone, then your name — both are still needed."
          : "Next, add your phone number."
        : "Add your name to reveal prices and street addresses.";

  const shownEmail = user?.email;
  const shownPhone = user?.phone;
  const shownName = user?.name;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="signup-title"
        aria-describedby="signup-subtitle"
        tabIndex={-1}
        className="relative max-h-full w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl bg-white p-5 shadow-xl sm:p-6"
      >
        <button
          type="button"
          onClick={dismiss}
          className="site-icon-button absolute right-2 top-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
          aria-label="Close"
        >
          <X size={20} />
        </button>

        <h2 id="signup-title" className="pr-10 text-xl font-semibold text-gray-900">{title}</h2>
        <p id="signup-subtitle" className="mt-2 text-sm text-gray-500">{subtitle}</p>


        <div className="mt-4 flex gap-2" role="img" aria-label={`${completedCount} of 3 details saved`}>
          {["email", "phone", "name"].map((key, index) => (
            <div
              key={key}
              className={`h-1.5 flex-1 rounded-full ${
                index < completedCount ? "bg-[#87BCFF]" : "bg-gray-200"
              }`}
            />
          ))}
        </div>

        {(shownEmail || shownPhone || shownName) && (
          <div className="mt-4 space-y-1 break-words rounded-lg bg-gray-50 p-3 text-sm text-gray-600 [overflow-wrap:anywhere]">
            {shownEmail ? (
              <p>
                <span className="font-medium text-gray-800">Email:</span>{" "}
                {shownEmail}
              </p>
            ) : null}
            {shownPhone ? (
              <p>
                <span className="font-medium text-gray-800">Phone:</span>{" "}
                {shownPhone}
              </p>
            ) : null}
            {shownName ? (
              <p>
                <span className="font-medium text-gray-800">Name:</span>{" "}
                {shownName}
              </p>
            ) : null}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          {step === "email" && (
            <div>
              <label htmlFor="signup-field" className="mb-1 block text-sm font-medium text-gray-700">
                Email
              </label>
              <input
                type="text"
                inputMode="email"
                autoComplete="email"
                id="signup-field"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                required
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "signup-error" : undefined}
                className="min-h-11 w-full text-base rounded-lg border border-gray-200 px-3 py-2 focus:border-[#87BCFF] focus:outline-none focus:ring-2 focus:ring-[#D6E8FF]"
                placeholder="you@example.com"
                data-autofocus
              />
            </div>
          )}

          {step === "phone" && (
            <div>
              <label htmlFor="signup-field" className="mb-1 block text-sm font-medium text-gray-700">
                Phone
              </label>
              <input
                type="tel"
                autoComplete="tel"
                id="signup-field"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                required
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "signup-error" : undefined}
                className="min-h-11 w-full text-base rounded-lg border border-gray-200 px-3 py-2 focus:border-[#87BCFF] focus:outline-none focus:ring-2 focus:ring-[#D6E8FF]"
                placeholder="(555) 000-0000"
                data-autofocus
              />
            </div>
          )}

          {step === "name" && (
            <div>
              <label htmlFor="signup-field" className="mb-1 block text-sm font-medium text-gray-700">
                Full name
              </label>
              <input
                type="text"
                autoComplete="name"
                id="signup-field"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                required
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "signup-error" : undefined}
                className="min-h-11 w-full text-base rounded-lg border border-gray-200 px-3 py-2 focus:border-[#87BCFF] focus:outline-none focus:ring-2 focus:ring-[#D6E8FF]"
                placeholder="Jane Doe"
                data-autofocus
              />
            </div>
          )}

          {error ? <p id="signup-error" role="alert" className="!mt-2 text-sm text-red-600">{error}</p> : null}

          <button
            type="submit"
            disabled={saving}
            aria-busy={saving}
            className="min-h-11 w-full rounded-lg bg-[#87BCFF] px-4 py-2.5 font-medium text-black transition hover:bg-[#7FB1F0] disabled:opacity-60"
          >
            {saving ? "Saving..." : step === "name" ? "Save" : "Continue"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ProgressiveSignupModal;
