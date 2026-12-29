import React, { useState, useEffect, useRef } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import logo from "../../assets/searchomes-logo-small.svg";
import PropTypes from "prop-types";
import NavLinks from "./NavLinks";
import { navLinks } from "./allNavLinks";
import { useAuth } from "../../context/AuthContext";

const Navbar = () => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const dropdownRef = useRef(null);
  const toggleRef = useRef(null);
  const location = useLocation();
  const { hasAccess, user } = useAuth();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(null);
      }
    };

    if (isDropdownOpen !== null) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isDropdownOpen]);

  const toggleMobileMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);

  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsDropdownOpen(null);
  }, [location.key]);

  useEffect(() => {
    if (!isMobileMenuOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      setIsMobileMenuOpen(false);
      toggleRef.current?.focus();
    };
    const desktop = window.matchMedia("(min-width: 1024px)");
    const onDesktop = (event) => {
      if (event.matches) setIsMobileMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    desktop.addEventListener("change", onDesktop);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      desktop.removeEventListener("change", onDesktop);
    };
  }, [isMobileMenuOpen]);

  return (
    <nav aria-label="Main" className="relative z-30 pt-[env(safe-area-inset-top)]">
      <div className="site-header-inner px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between ">
          <Link to="/" className="flex items-center space-x-3">
            <img
              src={logo}
              alt="Searchomes home"
              className="h-auto w-[64px] shrink-0 object-contain sm:w-[72px]"
            />
            <span aria-hidden="true" className="site-wordmark hidden text-xl font-bold tracking-tight text-[#142333]">
              Searchomes
            </span>
          </Link>

          <div className="hidden lg:flex items-center space-x-8">
            <NavLinks
              isDropdownOpen={isDropdownOpen}
              setDropdown={setIsDropdownOpen}
              dropdownRef={dropdownRef}
            />

            {hasAccess ? (
              <span
                className="cursor-default text-sm text-gray-600"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                }}
              >
                {user?.name || user?.email}
              </span>
            ) : null}
          </div>

          <button
            ref={toggleRef}
            type="button"
            aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-navigation"
            onClick={toggleMobileMenu}
            className="-mr-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[#142333] transition-colors hover:bg-gray-100 lg:hidden"
          >
            {isMobileMenuOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <Menu className="w-6 h-6" />
            )}
          </button>
        </div>
      </div>

      {isMobileMenuOpen && (
        <div
          id="mobile-navigation"
          className="max-h-[calc(100dvh-5.5rem)] overflow-y-auto overscroll-contain border-y border-[#e4e9ef] bg-white pb-[env(safe-area-inset-bottom)] shadow-sm lg:hidden"
        >
          <div className="px-4 py-3 sm:px-6">
            <MobileNavLinks
              setMobileMenuOpen={setIsMobileMenuOpen}
              hasAccess={hasAccess}
              user={user}
            />
          </div>
        </div>
      )}
    </nav>
  );
};

const mobileLinkClass = ({ isActive } = {}) =>
  `flex min-h-11 items-center rounded-lg px-3 text-base font-medium transition-colors hover:bg-blue-50 hover:text-[#24558F] ${
    isActive ? "bg-blue-50 text-[#24558F]" : "text-gray-700"
  }`;

const MobileNavLinks = ({ setMobileMenuOpen, hasAccess, user }) => {
  const primary = navLinks.filter((link) => !link.dropdown);
  const deals = navLinks.filter((link) => link.dropdown);
  const close = () => setMobileMenuOpen(false);
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-1">
        {primary.map(({ name, path }) => (
          <li key={name}>
            {/^https?:/.test(path) ? (
              <Link to={path} className={mobileLinkClass()} onClick={close}>
                {name}
              </Link>
            ) : (
              <NavLink to={path} className={mobileLinkClass} onClick={close}>
                {name}
              </NavLink>
            )}
          </li>
        ))}
      </ul>
      {deals.map(({ name, dropdown }) => (
        <div key={name} role="group" aria-labelledby="mobile-deals-label" className="border-t border-[#e4e9ef] pt-3">
          <p id="mobile-deals-label" className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-[#697586]">
            {name}
          </p>
          <ul className="flex flex-col gap-1">
            {dropdown.map((item) => (
              <li key={item.name}>
                <NavLink to={item.path} className={mobileLinkClass} onClick={close}>
                  {item.name}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}

      {hasAccess ? (
        <div className="border-t border-[#e4e9ef] px-3 pt-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#697586]">Account</p>
          <p
            className="mt-1 cursor-default break-words text-sm text-gray-600 [overflow-wrap:anywhere]"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
            }}
          >
            {user?.name || user?.email}
          </p>
        </div>
      ) : null}
    </div>
  );
};

Navbar.propTypes = {
  setMobileMenuOpen: PropTypes.func,
};

export default Navbar;
