import React from "react";

const randomImages = [
  "https://randomuser.me/api/portraits/women/44.jpg",
  "https://randomuser.me/api/portraits/men/32.jpg",
  "https://randomuser.me/api/portraits/family/1.jpg",
  "https://randomuser.me/api/portraits/men/77.jpg",
  "https://randomuser.me/api/portraits/women/68.jpg",
];

const StoriesSection = () => {
  return (
    <section className="bg-gray-100 py-10 px-5">
      <h2 className="text-3xl font-bold text-center mb-4">
        FROM Searchomes TO HOME SWEET HOME
      </h2>
      <p className="text-center text-lg text-gray-600">
        Stories of <span className="text-green-500">Dreams</span>,
        <span className="text-green-500"> Journeys</span>, and
        <span className="text-green-500"> New Beginnings</span>.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 mt-8">
        {randomImages.map((image, index) => (
          <div key={index} className="overflow-hidden rounded-lg shadow-md">
            <img
              src={image}
              alt={`Story ${index + 1}`}
              className="w-full h-56 object-cover"
            />
          </div>
        ))}
      </div>
    </section>
  );
};

export default StoriesSection;
