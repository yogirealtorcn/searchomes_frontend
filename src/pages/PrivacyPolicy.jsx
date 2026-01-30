import React from "react"
import { useNavigate } from "react-router";


const PrivacyPolicy = () => {
    const navigate = useNavigate();

    const homeRedirect = () => {
        navigate("/")

    }
  return (
    <div className="max-w-5xl mx-auto md:mt-6 p-8 bg-white rounded-lg font-[Inter,sans-serif]">
      <div className="flex items-center mb-4">
        <h1 className="md:text-4xl text-xl font-bold">Privacy Policy</h1>
      </div>
      <h2 className="text-2xl mb-3">Introduction:</h2>
      <p className="text-gray-700 mb-4">
        Searchomes Inc., and our affiliates and subsidiaries (<b>“Searchomes”, “us”, “we”, or “our”</b>) respect your privacy and are committed to protecting it by complying with this policy (this <b>“Policy”</b>).
      </p>
      <p className="text-gray-700 mb-2">This Policy describes:</p>
      <ul className="list-disc list-inside text-gray-700 space-y-2">
        <li>
          How we collect, use, disclose, and protect the personal information of our customers and Website, Facebook, Instagram, Twitter etc. users (<b>“you”</b> or <b>“your”</b>);
        </li>
        <li>
          Describes the types of personal information we may collect from you or that you may provide when you visit the Website, Facebook, Instagram, Twitter etc. at <b>www.Searchomes.com</b> (our “Website, Facebook, Instagram, Twitter etc..”) or our mobile applications (including, Searchomes) (our <b>“Mobile Apps”</b>);
        </li>
        <li>
          Describes the types of personal information we may collect from you or that you may provide when you use any of the services that we provide through our assignment platform offered through our Website, Facebook, Instagram, Twitter etc. or our Mobile Apps, or as we otherwise make available to you (our <b>“Assignment Platform”</b>);
        </li>
        <li>
          Our practices for collecting, using, maintaining, protecting, and disclosing any of your personal information which we collect, use or disclose. <br />Privacy laws in Canada generally define “personal information” as any information about an identifiable individual, which includes information that can be used on its own or with other information to identify, contact, or locate a single person. Personal information does not include business contact information, including your name, title, or business contact information.
        </li>
        <li>
          Through our Website, Facebook, Instagram, Twitter etc.., Mobile Apps or Assignment Platform; and
        </li>
        <li>
          In email, text, and other electronic messages between you and our Website, Facebook, Instagram, Twitter etc.., Mobile Apps or Assignment Platform (or to any Searchomes email addresses posted on our Website, Facebook, Instagram, Twitter etc.., Mobile Apps or Assignment Platform); and
        </li>
        <li>
          Through the use of any services offered through our Assignment Platform.
        </li>
        <li>
          Our Website, Facebook, Instagram, Twitter etc., Mobile Apps or Assignment Platform may include links to third-party Website, Facebook, Instagram, Twitter etc.., plug-ins, services, social networks, or applications. Clicking on those links or enabling those connections may allow the third party to collect or share data about you. If you follow a link to a third-party Website, Facebook, Instagram, Twitter etc. or engage a third-party plugin, please note that these third parties have their own privacy policies and we do not accept any responsibility or liability for these policies. We do not control these third-party Website, Facebook, Instagram, Twitter etc., and we encourage you to read the privacy policy of every Website, Facebook, Instagram, Twitter etc. you visit. Please read this Policy carefully to understand our policies and practices for collecting, processing, storing and disclosing your information. If you do not agree with our policies and practices, your choice is not to use our Website, Facebook, Instagram, Twitter etc.
        </li>
      </ul>
      <p className="text-gray-700 mt-6">
        <strong>Last updated:</strong> 02/03/2024
      </p>
      <button onClick={homeRedirect} className="mt-4 px-4 py-2 bg-[#FFBB9B] text-white rounded-lg transition-all">
        Home
      </button>
    </div>
  );
};

export default PrivacyPolicy;