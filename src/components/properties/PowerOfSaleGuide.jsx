import mapleLeaf from "../../assets/canadian-flag.svg";
import porch from "../../assets/estate-landing/testimonial-house.webp";

const questions = [
  {
    title: "How does the price compare?",
    text: "A power of sale doesn’t guarantee a discount. Compare recent sales of similar homes nearby and factor in the cost of repairs.",
  },
  {
    title: "Can I inspect the home?",
    text: "The lender may know little about the home’s condition. Ask about inspection access and whether you can include an inspection condition in your offer.",
  },
  {
    title: "What’s included in the sale?",
    text: "Check the offer and any attached schedules for appliances, fixtures and exclusions. Ask a real estate lawyer to review unfamiliar terms.",
  },
];

export default function PowerOfSaleGuide() {
  return (
    <section aria-labelledby="power-of-sale-guide">
      <div className="estate-container py-12 text-center">
        <div className="mb-4 flex items-center justify-center gap-4" aria-hidden="true">
          <span className="h-px w-20 bg-[#2864a5]" />
          <img src={mapleLeaf} alt="" className="h-8 w-8 md:h-10 md:w-10" />
          <span className="h-px w-20 bg-[#2864a5]" />
        </div>
        <h2 id="power-of-sale-guide" className="estate-heading">What is a power of sale?</h2>
        <p className="estate-copy">
          In Ontario, a lender can sell a home to recover unpaid mortgage debt
          if the borrower defaults and the required notice period has passed.
        </p>
        <p className="mx-auto mt-4 max-w-[65ch] text-balance text-base leading-relaxed text-slate-600 md:text-xl">
          Searchomes also groups bank-owned homes here. Your agent can confirm
          who is selling and which terms apply to the property.
        </p>
      </div>
      <img
        src={porch}
        alt="A tree-lined path leading to the front porch of a brick home"
        loading="lazy"
        className="aspect-[3/2] w-full object-cover object-center md:aspect-[3/1]"
      />
      <div className="estate-container pt-12 pb-8 md:py-12 lg:py-16">
        <h2 className="estate-heading text-center">Before you make an offer</h2>
        <div className="mt-6 grid gap-6 md:mt-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-slate-200">
          {questions.map(({ title, text }, index) => (
            <div key={title} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 md:block md:px-[3vw] md:first:pl-0 md:last:pr-0">
              <span aria-hidden="true" className="row-span-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#eaf3fd] text-sm font-semibold text-[#2864a5] md:inline md:h-auto md:w-auto md:rounded-none md:bg-transparent md:text-base">0{index + 1}</span>
              <h3 className="text-lg font-bold tracking-tight md:mt-2 md:text-xl lg:text-2xl">{title}</h3>
              <p className="mt-1 text-base leading-relaxed text-slate-600 md:mt-3 lg:text-lg">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
