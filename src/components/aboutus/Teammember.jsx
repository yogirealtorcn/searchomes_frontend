import React from 'react';
import { Linkedin, Twitter, Instagram } from 'lucide-react';
import { teamMembers } from '../../assets/data/teammemberdata';

const TeamMember = ({ name, position, bio, image, social }) => {
  return (
    <div className="bg-white p-4 md:p-6 rounded-xl shadow-sm hover:shadow-md transition-all h-full w-full max-w-sm mx-auto">
      <div className="flex flex-col items-center">
        <img
          src={image}
          alt={name}
          className="w-24 h-24 md:w-32 md:h-32 rounded-full mb-3 md:mb-4 object-cover object-top"
        />
        <h3 className="text-lg md:text-xl font-semibold text-center mb-1">{name}</h3>
        <p className="text-blue-600 text-sm text-center mb-2 md:mb-3">{position}</p>
        <p className="text-gray-600 text-base leading-relaxed text-center">{bio}</p>
        <div className="mt-2 flex justify-center gap-1 empty:hidden">
          {[
            ["linkedin", "LinkedIn", Linkedin],
            ["twitter", "Twitter", Twitter],
            ["instagram", "Instagram", Instagram],
          ]
            .filter(([key]) => social?.[key] && social[key] !== "#")
            .map(([key, label, Icon]) => (
              <a
                key={key}
                href={social[key]}
                aria-label={`${name} on ${label}`}
                className="site-icon-button text-gray-500 hover:text-blue-600 transition-colors"
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
              </a>
            ))}
        </div>
      </div>
    </div>
  );
};

export default TeamMember;