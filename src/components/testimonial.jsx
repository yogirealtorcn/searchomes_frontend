import React from "react";
import { Star } from "lucide-react";
import { testimonials } from "../assets/testimonialdata";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/pagination";
import { Pagination } from "swiper/modules";

const TestimonialCard = ({ testimonial }) => {
  return (
    <div className="bg-gray-50 p-4 sm:p-6 rounded-xl border shadow-sm hover:shadow-md transition-all h-full">
      <div className="flex items-center mb-3 sm:mb-4">
        <img
          src={testimonial.image}
          alt={testimonial.name}
          className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover mr-3 sm:mr-4"
        />
        <div>
          <h3 className="text-sm sm:text-base font-semibold text-gray-900">{testimonial.name}</h3>
          <p className="text-xs sm:text-sm text-gray-600">{testimonial.location}</p>
        </div>
      </div>
      <div className="flex mb-3 sm:mb-4">
        {[...Array(5)].map((_, i) => (
          <Star
            key={i}
            className={`w-4 h-4 ${i < testimonial.rating ? "text-yellow-400 fill-current" : "text-gray-300"}`}
          />
        ))}
      </div>
      <p className="text-sm sm:text-base text-gray-600 italic">{testimonial.text}</p>
    </div>
  );
};

const Testimonials = () => {
  return (
    <section className="py-12 sm:py-20 bg-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10 sm:mb-16">
          <h2 className="text-lg sm:text-4xl font-bold text-gray-900 mb-2 sm:mb-4">
            What Our Clients Say
          </h2>
          <p className="text-sm sm:text-xl text-gray-600">Real stories from real homeowners</p>
        </div>

        {/* Mobile: Swiper */}
        <div className="block lg:hidden">
          <Swiper
            slidesPerView={1}
            spaceBetween={20}
            pagination={{ clickable: true }}
            modules={[Pagination]}
          >
            {testimonials.map((testimonial) => (
              <SwiperSlide key={testimonial.id}>
                <TestimonialCard testimonial={testimonial} />
              </SwiperSlide>
            ))}
          </Swiper>
        </div>

        {/* Desktop: Grid layout */}
        <div className="hidden lg:grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          {testimonials.map((testimonial) => (
            <TestimonialCard key={testimonial.id} testimonial={testimonial} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
