import { useState } from "react";
import BlogHeader from "./BlogHeader";
import BlogCard from "./BlogCard";

const blogData = [
  {
    image: "https://picsum.photos/400/300?random=1",
    category: "News",
    title: "Building a Brighter Future: Searchomes Commitment to...",
    readTime: "4 min read",
  },
  {
    image: "https://picsum.photos/400/300?random=2",
    category: "News",
    title: "Upcoming Seminar: How to unlock $250,000 interest-free...",
    readTime: "2 min read",
  },
  {
    image: "https://picsum.photos/400/300?random=3",
    category: "News",
    title: "Discover New Investment Opportunities in Tulum, Mexico...",
    readTime: "2 min read",
  },
  {
    image: "https://picsum.photos/400/300?random=4",
    category: "News",
    title: "Ontario Building Code 2025: Ontario to allow builders to build...",
    readTime: "2 min read",
  },
];

const BlogSection = () => {
  const [category, setCategory] = useState("");
  const visible = category ? blogData.filter((blog) => blog.category === category) : blogData;
  return (
    <section className="py-6 sm:mt-28 sm:py-12">
      <div className="container mx-auto px-4 sm:px-6">
        <BlogHeader selected={category} onSelect={setCategory} />
        {visible.length === 0 ? (
          <div role="status" className="mx-auto mt-6 max-w-md rounded-xl border border-[#e4e9ef] bg-[#F7F8FA] p-6 text-center">
            <p className="font-semibold text-[#142333]">No articles in {category} yet</p>
            <button type="button" onClick={() => setCategory("")} className="site-button-secondary mt-4">
              Show all articles
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mt-6 sm:mt-8">
            {visible.map((blog) => (
              <BlogCard key={blog.title} {...blog} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default BlogSection;
