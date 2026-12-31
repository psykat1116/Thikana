// The Thikana logo: the dot of the "i" is a map pin. It scales with the font
// size, so set the size and text color on the parent.
export const PIN =
  "M16 2C9.9 2 5 6.9 5 13c0 7.5 8.2 14.4 10.3 16.6a1 1 0 0 0 1.4 0C18.8 27.4 27 20.5 27 13 27 6.9 22.1 2 16 2zm0 6.8a4.2 4.2 0 1 1 0 8.4 4.2 4.2 0 0 1 0-8.4z";

const Wordmark = () => (
  <span
    aria-hidden
    className="inline-block select-none whitespace-nowrap font-semibold leading-none tracking-[-0.045em]"
  >
    Th
    <span className="relative">
      ı
      <svg
        viewBox="4 1 24 30"
        className="absolute left-1/2 top-[0.02em] h-[0.34em] w-[0.3em] -translate-x-1/2 fill-brand-strong"
      >
        <path d={PIN} />
      </svg>
    </span>
    kana
  </span>
);

export default Wordmark;
