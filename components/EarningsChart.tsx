"use client";
import { useState } from "react";

import { formatPrice, plural } from "@/libs/format";
import type { Dashboard } from "@/actions/getDashboard";

const TICKS = 4;

const monthName = (month: string, style: "short" | "long") =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-IN", {
    month: style,
    ...(style === "long" ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });

// 1, 2 or 5 followed by zeros, so the lines sit at round amounts
const niceStep = (max: number) => {
  const raw = Math.max(max, 1) / TICKS;
  const power = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((n) => n * power).find((step) => step >= raw)!;
};

const short = (amount: number) => {
  if (amount >= 100000) return `₹${Number((amount / 100000).toFixed(1))}L`;
  if (amount >= 1000) return `₹${Number((amount / 1000).toFixed(1))}k`;
  return `₹${amount}`;
};

const EarningsChart = ({ months }: { months: Dashboard["months"] }) => {
  const [active, setActive] = useState<number | null>(null);
  const [isTable, setIsTable] = useState(false);
  const max = Math.max(...months.map(({ earned }) => earned));
  const step = niceStep(max);
  const top = Math.max(step, Math.ceil(max / step) * step);
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);

  return (
    <section className="flex flex-col rounded-card border border-line p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-semibold">Earnings per month</h2>
          <p className="text-sm text-muted">Stays that started in each month</p>
        </div>
        <button
          type="button"
          onClick={() => setIsTable(!isTable)}
          className="min-h-11 shrink-0 text-sm font-semibold underline"
        >
          {isTable ? "Show chart" : "Show table"}
        </button>
      </div>
      {isTable ? (
        <table className="mt-4 w-full text-left text-sm">
          <thead className="text-muted">
            <tr>
              <th className="py-2 font-medium">Month</th>
              <th className="py-2 text-right font-medium">Stays</th>
              <th className="py-2 text-right font-medium">Earned</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line tabular-nums">
            {months.map(({ month, stays, earned }) => (
              <tr key={month}>
                <td className="py-2">{monthName(month, "long")}</td>
                <td className="py-2 text-right">{stays}</td>
                <td className="py-2 text-right">{formatPrice(earned)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="relative mt-8 min-h-64 flex-1 pb-7 pl-12">
          <div className="absolute inset-0 bottom-7 left-12">
            {ticks.map((tick) => (
              <div
                key={tick}
                aria-hidden
                className={`absolute inset-x-0 border-t ${
                  tick ? "border-neutral-100" : "border-neutral-300"
                }`}
                style={{ bottom: `${(tick / top) * 100}%` }}
              >
                <span className="absolute -left-12 w-10 -translate-y-1/2 text-right text-xs tabular-nums text-muted">
                  {short(tick)}
                </span>
              </div>
            ))}
            <ul
              className="absolute inset-0 flex"
              onMouseLeave={() => setActive(null)}
            >
              {months.map(({ month, earned, stays }, index) => (
                <li key={month} className="relative h-full flex-1">
                  {/* The whole column reacts, not just the bar */}
                  <button
                    type="button"
                    aria-label={`${monthName(month, "long")}: ${formatPrice(
                      earned
                    )} from ${plural(stays, "stay")}`}
                    onMouseEnter={() => setActive(index)}
                    onFocus={() => setActive(index)}
                    onBlur={() => setActive(null)}
                    onClick={() => setActive(index)}
                    className="flex h-full w-full cursor-default items-end justify-center rounded-sm"
                  >
                    <span
                      className={`w-3/5 max-w-6 origin-bottom animate-grow rounded-t-[4px] bg-brand-strong transition-opacity ${
                        active !== null && active !== index ? "opacity-40" : ""
                      }`}
                      style={{ height: `${(earned / top) * 100}%` }}
                    />
                  </button>
                  <span
                    aria-hidden
                    className={`absolute inset-x-0 top-full pt-2 text-center text-xs text-muted ${
                      // Every second month on phones, so the names don't collide
                      index % 2 === 0 ? "max-sm:hidden" : ""
                    }`}
                  >
                    {monthName(month, "short")}
                  </span>
                </li>
              ))}
            </ul>
            {active !== null && (
              <div
                aria-hidden
                className={`pointer-events-none absolute z-1 whitespace-nowrap rounded-xl bg-white px-3 py-2 text-sm shadow-panel ${
                  active < 2
                    ? ""
                    : active > months.length - 3
                      ? "-translate-x-full"
                      : "-translate-x-1/2"
                }`}
                style={{
                  left: `${((active + (active < 2 ? 0 : active > months.length - 3 ? 1 : 0.5)) / months.length) * 100}%`,
                  bottom: `calc(${(months[active].earned / top) * 100}% + 8px)`,
                }}
              >
                <span className="block font-semibold tabular-nums">
                  {formatPrice(months[active].earned)}
                </span>
                <span className="text-muted">
                  {monthName(months[active].month, "long")} ·{" "}
                  {plural(months[active].stays, "stay")}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default EarningsChart;
