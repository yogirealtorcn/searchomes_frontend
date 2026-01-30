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
  return (
    <section className="mt-28  py-12">
      <div className="container mx-auto px-4">
        <BlogHeader />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-8">
          {blogData.map((blog, index) => (
            <BlogCard key={index} {...blog} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default BlogSection;
