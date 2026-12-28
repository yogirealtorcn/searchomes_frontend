import { ChevronDown } from "lucide-react";
import { Link } from "react-router-dom";
import { navLinks } from "./allNavLinks";

const NavLinks = ({ isDropdownOpen, setDropdown, dropdownRef }) => {
  return (
    <div className="flex space-x-8" ref={dropdownRef}>
      {navLinks.map(({ name, path, dropdown }) => (
        <div
          key={name}
          className="relative"
          onMouseEnter={dropdown ? () => setDropdown(name) : undefined}
          onMouseLeave={dropdown ? () => setDropdown(null) : undefined}
          onKeyDown={(event) => {
            if (event.key === "Escape") setDropdown(null);
          }}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setDropdown(null);
          }}
        >
          {dropdown ? (
            // If it's a dropdown, keep the button
            <button
              aria-expanded={isDropdownOpen === name}
              onClick={() => setDropdown(name)}
              className="flex items-center gap-1 font-medium text-gray-700 hover:text-[#24558F]"
            >
              {name}
              <ChevronDown
                className={`w-4 h-4 transition-transform ${
                  isDropdownOpen === name ? "rotate-180" : ""
                }`}
              />
            </button>
          ) : (
            // If it's a normal link, wrap it in <Link>
            <Link
              to={path}
              className="font-medium text-gray-700 hover:text-[#24558F]   flex items-center"
            >
              {name}
            </Link>
          )}
          {/* Dropdown Menu */}
          {isDropdownOpen === name && dropdown && (
            <div className="absolute top-full -left-4 w-48 pt-2">
              <div className="rounded-xl bg-white p-1 shadow-lg ring-1 ring-gray-200">
                {dropdown.map(({ name, path }) => (
                  <Link
                    key={name}
                    to={path}
                    onClick={() => setDropdown(null)}
                    className="block rounded-lg px-3 py-2.5 text-gray-700 hover:bg-blue-50 hover:text-[#24558F]"
                  >
                    {name}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default NavLinks;
