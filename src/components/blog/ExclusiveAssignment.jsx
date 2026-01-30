import React from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/pagination";
import { Pagination } from "swiper/modules";
import { Calendar, ArrowRight, Clock, Share2 } from "lucide-react";
import { motion } from "framer-motion";
import { ExclusiveProjects } from "../../assets/data/ExclusiveProjects.js";

const BlogCard = ({ post }) => {
  const handleShare = async (e) => {
    e.stopPropagation(); // Stop the card click from triggering
    try {
      if (navigator.share) {
        await navigator.share({
          title: post.title,
          text: post.excerpt,
          url: post.link,
        });
      } else {
        await navigator.clipboard.writeText(post.link);
        alert("Link copied to clipboard!");
      }
    } catch (error) {
      console.error("Error sharing:", error);
    }
  };

  const handleCardClick = () => {
    window.open(post.link, "_blank", "noopener,noreferrer");
  };

  const handleButtonClick = (e) => {
    e.stopPropagation(); // Stop the card click from triggering
    window.open(post.link, "_blank", "noopener,noreferrer");
  };

  const estimatedReadTime = Math.ceil(post.excerpt.split(" ").length / 200);

  return (
    <motion.div
      className="group bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-lg transition-all duration-300 cursor-pointer"
      whileHover={{ y: -5 }}
      onClick={handleCardClick}
    >
      <div className="relative overflow-hidden">
        <img
          src={post.image}
          alt={post.title}
          className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/30 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
      </div>

      <div className="md:p-6 p-2">
        {/* <div className="flex items-center justify-between text-gray-500 text-sm mb-3">
          <div className="flex items-center md:text-xl text-[10px]">
            <Calendar className="w-4 h-4 mr-2 md:text-xl text-[10px]" />
            {post.date}
          </div>
          <div className="flex items-center md:text-xl text-[10px]">
            <Clock className="w-4 h-4 mr-2" />
            {estimatedReadTime} min read
          </div>
        </div> */}

        <h3 className="md:text-xl text-[10px] font-semibold text-gray-900 mb-2 line-clamp-2 group-hover:text-orange-300 transition-colors">
          {post.title}
        </h3>
        <p className="text-gray-600 mb-4 md:text-xl text-[10px] line-clamp-3">
          {post.excerpt}
        </p>

        <div className="flex items-center justify-between">
          <button
            onClick={handleButtonClick}
            className="inline-flex md:text-xl text-[10px] items-center text-orange-300 hover:text-orange-300 font-medium transition-colors"
          >
            Read More
            <ArrowRight className="w-4 h-4 ml-2" />
          </button>

          <button
            onClick={handleShare}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors"
            aria-label="Share article"
          >
            <Share2 className="w-4 h-4 text-gray-500" />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

const ExclusiveAssignment = () => {
  return (
    <section className="py-20 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="md:text-4xl text-sm font-bold text-gray-900 mb-4">
            EXCLUSIVE PRECONSTRUCTION PROJECTS
          </h2>
        </motion.div>

        <Swiper
          modules={[Pagination]}
          spaceBetween={20}
          pagination={{ clickable: true }}
          loop={true}
          breakpoints={{
            0: {
              slidesPerView: 2, // ✅ 2 cards in mobile view
            },
            768: {
              slidesPerView: 2, // Tablet
            },
            1024: {
              slidesPerView: 3, // ✅ 3 cards in desktop view
            },
          }}
        >
          {ExclusiveProjects.map((post) => (
            <SwiperSlide key={post.id}>
              <BlogCard post={post} />
            </SwiperSlide>
          ))}
        </Swiper>

        {/* <div className="hidden md:grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {ExclusiveProjects.map((post) => (
            <BlogCard key={post.id} post={post} />
          ))}
        </div> */}
      </div>
    </section>
  );
};

export default ExclusiveAssignment;
