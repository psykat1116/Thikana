import { format } from "date-fns";
import { FiStar } from "react-icons/fi";
import { TbAward, TbShieldCheck, TbShieldCheckFilled } from "react-icons/tb";

import { site } from "@/constant/site";
import Avatar from "@/components/Avatar";
import { plural } from "@/libs/format";
import { HostStats } from "@/types/Listing";
import { ProfileFacts } from "@/constant/profile";
import { CoHostProfile, Host } from "@/types/User";
import { formatRating, isTopRated } from "@/libs/reviews";

interface HostCardProps {
  host: Host;
  stats: HostStats;
  coHosts: CoHostProfile[];
}

const Block = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <div>
    <h3 className="text-lg font-semibold">{title}</h3>
    <div className="mt-3">{children}</div>
  </div>
);

// Adapts to the space it gets, not to the screen: two columns on a listing, and
// one below the other in the preview on the profile page
const HostCard: React.FC<HostCardProps> = ({ host, stats, coHosts }) => {
  const { rating, listings, monthsHosting } = stats;
  const firstName = host.name?.trim().split(" ")[0] || "Your host";
  const topRated = isTopRated(rating);
  const years = Math.floor(monthsHosting / 12);

  // [number, what it counts]
  const numbers: [React.ReactNode, string][] = [];
  if (rating) {
    numbers.push(
      [rating.count, rating.count === 1 ? "Review" : "Reviews"],
      [
        <>
          {formatRating(rating.average)}
          <FiStar size={16} className="fill-current" aria-hidden />
        </>,
        "Rating",
      ]
    );
  } else if (listings) {
    numbers.push([listings, listings === 1 ? "Place" : "Places"]);
  }
  if (years) numbers.push([years, years === 1 ? "Year hosting" : "Years hosting"]);
  else if (monthsHosting) {
    numbers.push([
      monthsHosting,
      monthsHosting === 1 ? "Month hosting" : "Months hosting",
    ]);
  }

  // Only what the host filled in
  const facts = ProfileFacts.filter(({ name }) => host[name]);

  return (
    <div className="@container">
      <div className="grid gap-x-16 gap-y-10 @3xl:grid-cols-[minmax(0,396px)_minmax(0,1fr)]">
        <div>
          <div className="flex items-center gap-4 rounded-[28px] bg-white p-6 shadow-pill">
            <div className="flex min-w-0 flex-1 flex-col items-center text-center">
              <div className="relative">
                <Avatar src={host.image} name={host.name} size={96} />
                {topRated && (
                  <span className="absolute -right-1 bottom-0 flex size-8 items-center justify-center rounded-full bg-brand-strong text-white">
                    <TbShieldCheckFilled size={18} aria-hidden />
                  </span>
                )}
              </div>
              <p className="mt-2 max-w-full break-words text-[28px] font-semibold leading-tight tracking-tight">
                {firstName}
              </p>
              <p className="mt-1 flex items-center gap-1 text-sm text-muted">
                {topRated && <TbAward size={16} aria-hidden />}
                {topRated ? "Top-rated host" : "Host"}
              </p>
            </div>
            {numbers.length > 0 && (
              <dl className="w-28 shrink-0 divide-y divide-line">
                {numbers.map(([value, label]) => (
                  <div
                    key={label}
                    className="flex flex-col-reverse py-3 first:pt-0 last:pb-0"
                  >
                    <dt className="text-xs font-medium">{label}</dt>
                    <dd className="flex items-center gap-1 text-[22px] font-semibold leading-7 tabular-nums">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          {facts.length > 0 && (
            <ul className="mt-8 flex flex-col gap-4">
              {facts.map(({ name, label, icon: Icon }) => (
                <li key={name} className="flex gap-3">
                  <Icon size={24} strokeWidth={1.5} className="shrink-0" aria-hidden />
                  <span className="min-w-0 break-words">
                    {label}: {host[name]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex flex-col gap-8 @3xl:pt-1">
          {topRated && (
            <Block title={`${firstName} is a top-rated host`}>
              <p>
                Top-rated hosts have at least 10 reviews and an average of 4.5
                stars or more.
              </p>
            </Block>
          )}
          {host.about && (
            <Block title={`About ${firstName}`}>
              <p className="max-w-[65ch] whitespace-pre-line break-words">
                {host.about}
              </p>
            </Block>
          )}
          {coHosts.length > 0 && (
            <Block title={coHosts.length === 1 ? "Co-host" : "Co-hosts"}>
              <ul className="flex flex-wrap gap-x-8 gap-y-3">
                {coHosts.map(({ id, name, image }) => (
                  <li key={id} className="flex min-w-0 items-center gap-3">
                    <Avatar src={image} name={name} size={40} />
                    <span className="min-w-0 break-words">
                      {name?.trim().split(" ")[0]}
                    </span>
                  </li>
                ))}
              </ul>
            </Block>
          )}
          <Block title="Host details">
            <ul className="flex flex-col gap-1">
              {host.languages.length > 0 && (
                <li>Speaks {host.languages.join(", ")}</li>
              )}
              {listings > 0 && <li>Hosts {plural(listings, "place")}</li>}
              <li suppressHydrationWarning>
                Joined in {format(new Date(host.createdAt), "MMMM yyyy")}
              </li>
            </ul>
          </Block>
          <p className="flex items-center gap-3 border-t border-line pt-6 text-xs text-muted">
            <TbShieldCheck
              size={24}
              strokeWidth={1.5}
              className="shrink-0 text-brand-strong"
              aria-hidden
            />
            To help protect your payment, always book and pay through{" "}
            {site.name}.
          </p>
        </div>
      </div>
    </div>
  );
};

export default HostCard;
