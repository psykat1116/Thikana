import Container from "@/components/Container";

// The shape of a listing page, so nothing jumps when the real one arrives
const Loading = () => (
  <Container className="md:pt-6">
    <div role="status" className="mx-auto max-w-[1120px]">
      <span className="sr-only">Loading</span>
      <div className="shimmer mb-4 hidden h-8 w-80 rounded-lg md:block" />
      <div className="shimmer -mx-6 h-[45vh] md:mx-0 md:h-[min(60vh,560px)] md:rounded-card" />
      <div className="mt-8 grid gap-20 md:grid-cols-[1fr_minmax(320px,372px)]">
        <div className="flex flex-col gap-4">
          <div className="shimmer h-7 w-2/3 rounded-lg" />
          <div className="shimmer h-5 w-1/2 rounded-lg" />
          <div className="shimmer mt-6 h-5 w-full rounded-lg" />
          <div className="shimmer h-5 w-full rounded-lg" />
          <div className="shimmer h-5 w-3/4 rounded-lg" />
        </div>
        <div className="shimmer hidden h-56 rounded-card md:block" />
      </div>
    </div>
  </Container>
);

export default Loading;
