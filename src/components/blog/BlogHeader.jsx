const BlogHeader = () => {
  return (
    <header className="text-center py-8">
      <h1 className="text-4xl font-bold text-gray-900">
        The Searchomes Insights
      </h1>
      <p className="text-gray-600 mt-2">
        Explore our latest blog posts and stay updated on the latest real estate
      </p>

      <nav className="mt-4 flex justify-center gap-4 text-gray-600  text-sm font-medium">
        {[
          "News",
          "Insights",
          "Thorold",
          "Innisfil",
          "Grimsby",
          "Mississauga",
          "Calgary",
        ].map((item) => (
          <span
            key={item}
            className="cursor-pointer hover:underline hover:text-orange-300"
          >
            {item}
          </span>
        ))}
      </nav>
    </header>
  );
};

export default BlogHeader;
