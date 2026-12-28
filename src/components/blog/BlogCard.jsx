const BlogCard = ({ image, category, title, readTime }) => {
  return (
    <article className="min-w-0 bg-white rounded-lg shadow-md overflow-hidden">
      <img src={image} alt="" loading="lazy" className="w-full aspect-[16/10] sm:aspect-auto sm:h-48 bg-gray-100 object-cover" />

      <div className="p-4">
        <span className="text-xs text-[#397DCD] font-semibold bg-gray-100 px-2 py-1 rounded-md">
          {category}
        </span>

        <h2 className="break-words text-lg font-medium leading-snug text-gray-900 mt-2">{title}</h2>

        <p className="text-gray-500 text-sm mt-2">{readTime}</p>
      </div>
    </article>
  );
};

export default BlogCard;
