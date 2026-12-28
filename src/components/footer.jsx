import React, { useState } from "react";
import { Twitter, Facebook, Instagram, Github, X } from "lucide-react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import axios from "axios";
import logo from "../assets/home-regular-241.png";
import { useDialog } from "../hooks/useDialog";

const linkClass =
  "flex min-h-11 w-full items-center justify-start break-words px-0 text-left text-[15px] leading-snug text-[#142333] lg:text-base lg:leading-6 lg:text-black transition-all duration-200 hover:text-blue-600 focus:text-blue-600 lg:min-h-0";

// FooterColumn component
const FooterColumn = ({ title, children, className = "" }) => {
  return (
    <div className={`min-w-0 ${className}`}>
      {title ? (
        <p className="text-xs font-semibold tracking-widest text-gray-500 uppercase lg:text-sm lg:text-gray-400">
          {title}
        </p>
      ) : null}
      {children}
    </div>
  );
};

// FooterLink component
const FooterLink = ({ href, children }) => {
  return (
    <a href={href} className={linkClass}>
      {children}
    </a>
  );
};

// SocialLinks component
const socialLinks = [
  { icon: Twitter, href: "#", label: "Twitter" },
  { icon: Facebook, href: "#", label: "Facebook" },
  { icon: Instagram, href: "#", label: "Instagram" },
  { icon: Github, href: "#", label: "GitHub" },
].filter(({ href }) => href && href !== "#");

const SocialLinks = () => {
  if (!socialLinks.length) return null;
  return (
    <ul className="flex items-center gap-2 pt-3">
      {socialLinks.map(({ icon: Icon, href, label }) => (
        <li key={label}>
          <a
            href={href}
            title={label}
            aria-label={label}
            className="flex h-11 w-11 items-center justify-center text-white transition-all duration-200 bg-gray-800 rounded-full hover:bg-[#397DCD] focus:bg-[#397DCD]"
          >
            <Icon className="w-4 h-4" />
          </a>
        </li>
      ))}
    </ul>
  );
};

// Newsletter component
const Newsletter = () => {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const response = await axios.post("http://localhost:4000/news/newsdata", {
        email,
      });
      if (response.status === 200) {
        toast.success("You have successfully subscribed to our newsletter!");
        setEmail("");
      } else {
        setError("Failed to subscribe. Please try again.");
        toast.error("Failed to subscribe. Please try again.");
      }
    } catch (error) {
      console.error("Error subscribing to newsletter:", error);
      setError("Failed to subscribe. Please try again.");
      toast.error("Failed to subscribe. Please try again.");
    }
  };

  return (
    <div className="footer-newsletter col-span-2 min-w-0 lg:col-span-2 lg:pl-8">
      <p className="text-xs font-semibold tracking-widest text-gray-500 uppercase lg:text-sm lg:text-gray-400">
        Subscribe to newsletter
      </p>
      <form onSubmit={handleSubmit} className="mt-3 lg:mt-6">
        <div>
          <label htmlFor="newsletter-email" className="sr-only">
            Email
          </label>
          <input
            type="email"
            name="email"
            id="newsletter-email"
            autoComplete="email"
            inputMode="email"
            placeholder="Enter your email"
            value={email}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "newsletter-error" : undefined}
            onInvalid={() => setError("Enter a valid email address.")}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError("");
            }}
            className="block min-h-11 w-full min-w-0 px-4 py-3 text-base text-black placeholder-gray-500 transition-all duration-200 bg-white border border-gray-200 rounded-md focus:outline-none focus:border-[#87BCFF] caret-[#397DCD] lg:p-4"
          />
          {error ? (
            <p id="newsletter-error" role="alert" className="mt-2 text-sm text-red-600">
              {error}
            </p>
          ) : null}
        </div>
        <button
          type="submit"
          className="mt-3 inline-flex min-h-11 w-full items-center justify-center px-6 py-3 font-semibold text-black transition-all duration-200 bg-[#87BCFF] rounded-md hover:bg-[#7FB1F0] focus:bg-[#7FB1F0] lg:w-auto lg:py-4"
        >
          Subscribe
        </button>
      </form>
      <ToastContainer />
    </div>
  );
};

const companyLinks = [
  { name: "Home", href: "/" },
  { name: "Properties", href: "/sale/all" },
  { name: "About Us", href: "/about" },
  // Remove "Contact Us" from here; we'll handle it separately
];

const helpLinks = [
  { name: "Customer Support", href: "/" },
  { name: "Terms & Conditions", href: "/term-and-condition" },
  { name: "Privacy Policy", href: "/privacy-policy" },
];

const Footer = () => {
  const [showContactModal, setShowContactModal] = useState(false);
  const dialogRef = useDialog(showContactModal, () => setShowContactModal(false));

  return (
    <footer className="site-footer border-t border-[#e4e9ef] pt-8 pb-[max(1.5rem,env(safe-area-inset-bottom))] lg:min-h-96 lg:border-t-0 lg:pt-24 lg:pb-10">
      <div className="site-footer-inner px-4 mx-auto sm:px-6 lg:px-8 max-w-7xl">
        <div className="footer-columns grid grid-cols-2 gap-x-6 gap-y-7 lg:grid-cols-6 lg:gap-x-12 lg:gap-y-16">
          {/* Brand Column */}
          <FooterColumn
            title=""
            className="footer-brand col-span-2 lg:col-span-2 lg:pr-8"
          >
            <div className="flex flex-col items-center gap-3 border-b border-[#e4e9ef] pb-7 text-center lg:block lg:border-b-0 lg:pb-0 lg:text-left">
              <p className="order-1 max-w-[18rem] text-balance text-sm font-medium leading-5 text-[#697586] lg:max-w-none lg:text-wrap lg:text-base lg:font-normal lg:leading-relaxed lg:text-gray-600">
                Our Trusted Preconstruction VIP Access Partner
              </p>
              <div className="footer-logo order-2 shrink-0 lg:mt-2">
                <img src={logo} alt="Preconstruction VIP access partner" />
              </div>
            </div>
            <SocialLinks />
          </FooterColumn>

          {/* Company Links */}
          <FooterColumn title="Company">
            <ul className="footer-links mt-2 lg:mt-6 lg:space-y-4">
              {companyLinks.map((link) => (
                <li key={link.name}>
                  <FooterLink href={link.href}>{link.name}</FooterLink>
                </li>
              ))}
              {/* Custom Contact Us link opens modal */}
              <li>
                <button
                  type="button"
                  onClick={() => setShowContactModal(true)}
                  className={linkClass}
                >
                  Contact Us
                </button>
              </li>
            </ul>
          </FooterColumn>

          {/* Help Links */}
          <FooterColumn title="Help">
            <ul className="footer-links mt-2 lg:mt-6 lg:space-y-4">
              {helpLinks.map((link) => (
                <li key={link.name}>
                  <FooterLink href={link.href}>{link.name}</FooterLink>
                </li>
              ))}
            </ul>
          </FooterColumn>

          {/* Newsletter */}
          <Newsletter />
        </div>

        <hr className="mt-8 mb-4 border-gray-200 lg:mt-16 lg:mb-10" />
        <p className="text-balance text-xs leading-5 text-center text-gray-600 lg:text-sm">
          COPYRIGHT © {new Date().getFullYear()} Searchomes. ALL RIGHTS RESERVED
        </p>
      </div>

      {/* Contact Modal */}
      {showContactModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setShowContactModal(false);
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="footer-contact-title"
            tabIndex={-1}
            className="relative max-h-[calc(100dvh-2rem)] w-full max-w-xs overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
          >
            <button
              type="button"
              aria-label="Close contact details"
              className="site-icon-button absolute right-1 top-1 text-gray-600 hover:text-red-400"
              onClick={() => setShowContactModal(false)}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <h3 id="footer-contact-title" className="mb-4 pr-8 text-lg font-semibold text-gray-800">
              Contact Us
            </h3>
            <div className="flex flex-col space-y-4">
              <a
                href="mailto:info@searchomes.com"
                className="flex min-h-11 items-center justify-center break-all px-4 py-2 rounded-md text-white bg-blue-600 hover:bg-blue-700 text-center"
              >
                📧 info@searchomes.com
              </a>
              <a
                href="tel:4376056300"
                className="flex min-h-11 items-center justify-center px-4 py-2 rounded-md text-white bg-green-600 hover:bg-green-700 text-center"
              >
                📞 437-605-6300
              </a>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};

export default Footer;
