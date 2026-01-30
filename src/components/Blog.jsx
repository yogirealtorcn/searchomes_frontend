import React from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/pagination";
import { Pagination } from "swiper/modules";
import { Calendar, ArrowRight, Clock, Share2 } from "lucide-react";
import { motion } from "framer-motion";
import { blogPosts } from "../assets/blogdata";

const BlogCard = ({ post }) => {
  const handleShare = async (e) => {
    e.stopPropagation();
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

  const handleReadMore = () => {
    window.open(post.link, "_blank", "noopener,noreferrer");
  };

  const estimatedReadTime = Math.ceil(post.excerpt.split(" ").length / 200);

  return (
    <motion.div
      className="group bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-lg transition-all duration-300"
      whileHover={{ y: -5 }}
    >
      <div className="relative overflow-hidden">
        <img
          src={post.image}
          alt={post.title}
          className="w-full h-32 md:h-48 object-cover transition-transform duration-300 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/30 opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>

      <div className="p-3 md:p-6">
        <div className="flex items-center justify-between text-gray-500 text-[10px] md:text-sm mb-2">
          {/* <div className="flex items-center">
            <Calendar className="w-3 h-3 md:w-4 md:h-4 mr-1" />
            {post.date}
          </div> */}
          {/* <div className="flex items-center">
            <Clock className="w-3 h-3 md:w-4 md:h-4 mr-1" />
            {estimatedReadTime} min read
          </div> */}
        </div>

        <h3 className="text-xs md:text-xl font-semibold text-gray-900 mb-1 md:mb-2 line-clamp-2 group-hover:text-orange-300 transition-colors">
          {post.title}
        </h3>
        <p className="text-[10px] md:text-base text-gray-600 mb-3 md:mb-4 line-clamp-3">
          {post.excerpt}
        </p>

        <div className="flex items-center justify-between">
          <button
            onClick={handleReadMore}
            className="inline-flex items-center text-orange-300 hover:text-orange-300 font-medium transition-colors text-xs md:text-base"
          >
            Read More
            <ArrowRight className="w-3 h-3 md:w-4 md:h-4 ml-2" />
          </button>

          <button
            onClick={handleShare}
            className="p-1 md:p-2 rounded-full hover:bg-gray-100 transition-colors"
            aria-label="Share article"
          >
            <Share2 className="w-4 h-4 text-gray-500" />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

const Blog = () => {
  return (
    <section className="py-16 md:py-20 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12 md:mb-16"
        >
          <h2 className="text-xl md:text-4xl font-bold text-gray-900 mb-4">
            Latest Insights
          </h2>
          <p className="text-sm md:text-xl text-gray-600 max-w-2xl mx-auto">
            Expert advice and tips for your real estate journey
          </p>
        </motion.div>

        {/* Desktop Grid View */}
        <div className="hidden md:grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {blogPosts.map((post) => (
            <BlogCard key={post.id} post={post} />
          ))}
        </div>

        {/* Mobile Swiper View */}
        <div className="md:hidden">
          <Swiper
            modules={[Pagination]}
            spaceBetween={10}
            slidesPerView={2}
            pagination={{ clickable: true }}
            loop={true}
          >
            {blogPosts.map((post) => (
              <SwiperSlide key={post.id}>
                <BlogCard post={post} />
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </div>
    </section>
  );
};

export default Blog;
