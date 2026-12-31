import { formatPrice } from "@/libs/format";

interface PriceLinesProps {
  lines: [string, number][];
  total: number;
}

const PriceLines: React.FC<PriceLinesProps> = ({ lines, total }) => (
  <>
    <ul className="flex flex-col gap-2">
      {lines.map(([label, amount], index) => (
        <li
          // A host can name a fee anything, so names may repeat
          key={index}
          className={`flex justify-between gap-4 ${
            amount < 0 ? "text-green-700" : ""
          }`}
        >
          <span className="min-w-0 break-words">{label}</span>
          <span className="tabular-nums">{formatPrice(amount)}</span>
        </li>
      ))}
    </ul>
    <p className="mt-4 flex justify-between border-t border-line pt-4 font-semibold">
      <span>Total</span>
      <span className="tabular-nums">{formatPrice(total)}</span>
    </p>
  </>
);

export default PriceLines;
