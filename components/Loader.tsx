import Container from "@/components/Container";
import { gridClass } from "@/components/listings/ListingGrid";

const Loader = () => {
  return (
    <Container className="pt-10">
      <div role="status">
        <span className="sr-only">Loading</span>
        <div className="mb-5 h-7 w-44 rounded-lg shimmer" />
        <div className={gridClass}>
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i}>
              <div className="aspect-square rounded-card shimmer" />
              <div className="mt-3 h-4 w-3/4 rounded-full shimmer" />
              <div className="mt-2 h-4 w-1/2 rounded-full shimmer" />
            </div>
          ))}
        </div>
      </div>
    </Container>
  );
};

export default Loader;
