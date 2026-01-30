import { Menu, X, ChevronDown, LogOut } from "lucide-react";
import { Link } from "react-router-dom";
import { navLinks } from "./allNavLinks";

const NavLinks = ({ isDropdownOpen, toggleDropdown, dropdownRef }) => {
  return (
    <div className="flex space-x-8" ref={dropdownRef}>
      {navLinks.map(({ name, path, dropdown }) => (
        <div key={name} className="relative">
          {dropdown ? (
            // If it's a dropdown, keep the button
            <button
              onMouseEnter={() => toggleDropdown(name)}
              className="font-medium text-gray-700 hover:text-orange-300 flex items-center space-x-1"
            >
              {name}{" "}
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
              className="font-medium text-gray-700 hover:text-orange-300   flex items-center"
            >
              {name}
            </Link>
          )}
          {/* Dropdown Menu */}
          {isDropdownOpen === name && dropdown && (
            <div className="absolute left-0 mt-2 w-48 bg-white rounded-lg shadow-lg py-2 border border-gray-100">
              {dropdown.map(({ name, path }) => (
                <Link
                  key={name}
                  to={path}
                  className="block px-4 py-2 text-gray-700 hover:bg-gray-50"
                >
                  {name}
                </Link>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default NavLinks;
