export const gridClass =
  "grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-7";

const ListingGrid = ({ children }: { children: React.ReactNode }) => (
  <div className={`${gridClass} stagger`}>{children}</div>
);

export default ListingGrid;
