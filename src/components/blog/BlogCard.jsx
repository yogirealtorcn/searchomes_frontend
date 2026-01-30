const BlogCard = ({ image, category, title, readTime }) => {
  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      <img src={image} alt={title} className="w-full h-48 object-cover" />

      <div className="p-4">
        <span className="text-xs text-orange-300 font-semibold bg-gray-100 px-2 py-1 rounded-md">
          {category}
        </span>

        <h3 className="text-lg font-medium text-gray-900 mt-2">{title}</h3>

        <p className="text-gray-500 text-sm mt-2">{readTime}</p>
      </div>
    </div>
  );
};

export default BlogCard;
