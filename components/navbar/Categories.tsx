"use client";
import CategoryBox from "@/components/CategoryBox";
import Filters from "@/components/navbar/Filters";
import { CategorieList } from "@/constant/CategorieList";

const Categories = () => {
  return (
    <div className="flex items-center gap-4 md:gap-8">
      <nav
        aria-label="Categories"
        className="no-scrollbar -ml-6 flex min-w-0 flex-1 gap-8 overflow-x-auto pl-6 md:ml-0 md:pl-0 2xl:justify-between"
      >
        {CategorieList.map((item) => (
          <CategoryBox key={item.label} label={item.label} icon={item.icon} />
        ))}
      </nav>
      <Filters />
    </div>
  );
};

export default Categories;
