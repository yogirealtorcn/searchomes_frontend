import React from "react";
import { useNavigate } from "react-router-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/pagination";
import { Pagination } from "swiper/modules";
import TorontoImage from "../../assets/torontoimg.JPG";

const cities = [
  {
    name: "Toronto, ON",
    image: TorontoImage,
    links: [
      "Semi Detached Homes in Toronto",
      "Detached Homes in Toronto",
      "Townhomes in Toronto",
      "Condos in Toronto",
    ],
  },

  {
    name: "Mississauga, ON",
    image:
      "https://trreb-image.ampre.ca/8rD_fUUtQa2dMNbgC79NW5lFum7BJJjzgUjE2zsYGaY/rs:fit/wm:.5:so:0:50:.4/wmsh:10/wmt:PHNwYW4gZm9yZWdyb3VuZD0nd2hpdGUnIGZvbnQ9JzY4Jz5LSU5HU1dBWSBSRUFMIEVTVEFURSwgQnJva2VyYWdlPC9zcGFuPg/cb:20250420205726/L3RycmViL2xpc3RpbmdzLzQwLzg0LzE3LzQzL3AvNDE5ZTI1ZjMtZmU4ZS00YTU0LTgyZmQtMzczNTE5ZTg0NWViLmpwZw.jpg",
    links: [
      "Semi Detached Homes in Mississauga",
      "Detached Homes in Mississauga",
      "Townhomes in Mississauga",
      "Condos in Mississauga",
    ],
  },
 
  {
    name: "Brampton, ON",
    image: "https://trreb-image.ampre.ca/AHJtL3s-A34V-OYnJRFj_wqOjPYMmSO3Z_3LiezSPMg/rs:fit/wm:.5:so:0:50:.4/wmsh:10/wmt:PHNwYW4gZm9yZWdyb3VuZD0nd2hpdGUnIGZvbnQ9JzY4Jz5SRS9NQVggV0VTVCBSRUFMVFkgSU5DLiwgQnJva2VyYWdlPC9zcGFuPg/L3RycmViL2xpc3RpbmdzLzQwLzU0Lzc1LzAzL3AvZTk2ZWI2ZTQtOGRmYi00NjUwLTkxMzEtMWRhZGMxMmUxNmViLmpwZw.jpg",
    links: [
      "Semi Detached Homes in Brampton",
      "Detached Homes in Brampton",
      "Townhomes in Brampton",
      "Condos in Brampton",
    ],
  },
  {
    name: "Oakville, ON",
    image: "https://trreb-image.ampre.ca/mtAEbgw-L-zu89_BDU7veR2Tj78EudA3BsaNAqeiB08/rs:fit/wm:.5:so:0:50:.4/wmsh:10/wmt:PHNwYW4gZm9yZWdyb3VuZD0nd2hpdGUnIGZvbnQ9JzY4Jz5SRS9NQVggRVNDQVJQTUVOVCBSRUFMVFkgSU5DLiwgQnJva2VyYWdlPC9zcGFuPg/L3RycmViL2xpc3RpbmdzLzQxLzAyLzkyLzI1L3AvODYzZDI5NzYtMzQyNy00ZjQyLWJkM2UtMDliYjczZjVhNzY2LmpwZw.jpg",
    links: [
      "Semi Detached Homes in Oakville",
      "Detached Homes in Oakville",
      "Townhomes in Oakville",
      "Condos in Oakville",
    ],
  },
  {
    name: "Milton, ON",
    image: "https://trreb-image.ampre.ca/kHysEWnCZtMn7S1oKiks90Sr-X2XUvFd57elJi-UkzU/rs:fit/wm:.5:so:0:50:.4/wmsh:10/wmt:PHNwYW4gZm9yZWdyb3VuZD0nd2hpdGUnIGZvbnQ9JzY4Jz5DRU5UVVJZIDIxIEhFUklUQUdFIEdST1VQIExURC4sIEJyb2tlcmFnZTwvc3Bhbj4/cb:20250419190346/L3RycmViL2xpc3RpbmdzLzQxLzAyLzIxLzc4L3AvOGNlZmU5Y2QtMDc4YS00YmZkLWE0OGMtYmY0MmI3ZWMyMmJlLmpwZw.jpg",
    links: [
      "Semi Detached Homes in Milton",
      "Detached Homes in Milton",
      "Townhomes in Milton",
      "Condos in Milton",
    ],
  },
  {
    name: "Orangeville, ON",
    image: "https://trreb-image.ampre.ca/pkXfDekGrCFp5x7p6Gv8lvXyqyt2oICh8QSca1JNIVI/rs:fit/wm:.5:so:0:50:.4/wmsh:10/wmt:PHNwYW4gZm9yZWdyb3VuZD0nd2hpdGUnIGZvbnQ9JzY4Jz5ST1lBTCBMRVBBR0UgUkNSIFJFQUxUWSwgQnJva2VyYWdlPC9zcGFuPg/L3RycmViL2xpc3RpbmdzLzMzLzI3LzI4LzEyL3AvM2FlMDU4ZWItMzBlOC00NWI1LThiYTAtZGI3Nzg0NjZkYjA0LmpwZw.jpg",
    links: [
      "Semi Detached Homes in Orangeville",
      "Detached Homes in Orangeville",
      "Townhomes in Orangeville",
      "Condos in Orangeville",
    ],
  },
  {
    name: "Kitchener, ON",
    image: "https://trreb-image.ampre.ca/uon_nZAfUmu0zh50LulxLrCqB8weiyP8CX8cibWwmq8/rs:fit/wm:.5:so:0:50:.4/wmsh:10/wmt:PHNwYW4gZm9yZWdyb3VuZD0nd2hpdGUnIGZvbnQ9JzY4Jz5IUkcgUkVBTFRZIExJTUlURUQsIEJyb2tlcmFnZTwvc3Bhbj4/cb:20241209161743/L3RycmViL2xpc3RpbmdzLzMyLzc3LzAyLzczL3AvYjVlMWU2NTUtNzg3ZC00MGFiLWI2M2YtZjdkZmU4ZjA1NGJlLmpwZw.jpg",
    links: [
      "Semi Detached Homes in Kitchener",
      "Detached Homes in Kitchener",
      "Townhomes in Kitchener",
      "Condos in Kitchener",
    ],
  },
  {
    name: "London, ON",
    image: "https://trreb-image.ampre.ca/-MUxD8H-aFHR7fUcoVydgO1kBR_3u1owqteyWFsN7HE/rs:fit/wm:.5:so:0:50:.4/wmsh:10/wmt:PHNwYW4gZm9yZWdyb3VuZD0nd2hpdGUnIGZvbnQ9JzY4Jz5SRS9NQVggQ0VOVFJFIENJVFkgUkVBTFRZIElOQy4sIEJyb2tlcmFnZTwvc3Bhbj4/L3RycmViL2xpc3RpbmdzLzQwLzcyLzYzLzg0L3AvMjRhMTlhODEtNmU2MC00ODk2LTkwZTQtODIzYzQ2YmZjNzNhLmpwZw.jpg",
    links: [
      "Semi Detached Homes in London",
      "Detached Homes in London",
      "Townhomes in London",
      "Condos in London",
    ],
  },
];


const ResaleHomesSection = () => {
  const navigate = useNavigate();
  const handleRedirect = (cityName) => {
    const formattedCityName = cityName.split(",")[0];
    navigate(`/show/all?location=${formattedCityName}`);
  };

  return (
    <div className="bg-white py-16 px-4">
      <h2 className="md:text-5xl text-xl md:font-bold font-semibold text-center mb-4">
        Resale Homes for sale in Ontario
      </h2>
      <p className="text-center text-gray-500 mb-12">
         Check out affordable homes
      </p>

      {/* Desktop Grid View */}
      <div className="w-full sm:flex hidden px-4 md:px-28">
  <Swiper
    spaceBetween={10}
    pagination={{ clickable: true }}
    modules={[Pagination]}
    className="w-full"
    breakpoints={{
      640: {
        slidesPerView: 2,
      },
      768: {
        slidesPerView: 3,
      },
      1024: {
        slidesPerView: 5,
      },
    }}
  >
    {cities.map(({ name, image, links }) => (
      <SwiperSlide key={name} className="max-w-[180px]">
        <div
          className="bg-white shadow-lg rounded-lg overflow-hidden hover:shadow-2xl transition-shadow duration-300 cursor-pointer"
          onClick={() => handleRedirect(name)}
        >
          <img
            src={image}
            alt={name}
            className="w-full h-36 object-cover"
          />
          <div className="p-2">
            <h3 className="text-sm font-semibold">{name}</h3>
            <ul className="mt-1">
              {links.map((link, index) => (
                <li
                  key={index}
                  className="text-gray-500 text-[8px] hover:text-[#397DCD] transition-colors"
                >
                  {link}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </SwiperSlide>
    ))}
  </Swiper>
</div>

      {/* Mobile Slider View */}
      <div className="sm:hidden">
        <Swiper
          spaceBetween={10} // Kam space rakha cards ke beech
          slidesPerView={2} // Ab ek baar me 2 cards dikhne chahiye
          pagination={{ clickable: true }}
          modules={[Pagination]}
          className="w-full"
        >
          {cities.map(({ name, image, links }) => (
            <SwiperSlide key={name} className="max-w-[150px]">
              {" "}
              {/* Width limit kiya */}
              <div
                className="bg-white shadow-lg rounded-lg overflow-hidden hover:shadow-2xl transition-shadow duration-300 cursor-pointer"
                onClick={() => handleRedirect(name)}
              >
                <img
                  src={image}
                  alt={name}
                  className="w-full h-36 object-cover" // Height bhi adjust ki
                />
                <div className="p-2">
                  {" "}
                  {/* Padding kam kiya */}
                  <h3 className="text-sm font-semibold">{name}</h3>
                  <ul className="mt-1">
                    {links.map((link, index) => (
                      <li
                        key={index}
                        className="text-gray-500 text-[8px] hover:text-[#397DCD] transition-colors"
                      >
                        {link}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </div>
  );
};

export default ResaleHomesSection;
