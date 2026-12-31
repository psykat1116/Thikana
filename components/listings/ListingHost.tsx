import Link from "next/link";

import { CoHostProfile, Host } from "@/types/User";
import HostCard from "@/components/HostCard";
import { HostStats } from "@/types/Listing";

interface ListingHostProps {
  host: Host;
  stats: HostStats;
  coHosts: CoHostProfile[];
  isOwner: boolean;
}

const ListingHost: React.FC<ListingHostProps> = ({
  host,
  stats,
  coHosts,
  isOwner,
}) => (
  <section className="border-t border-line py-8">
    <div className="mb-6 flex items-center justify-between gap-4">
      <h2 className="text-[22px] font-semibold tracking-tight">
        Meet your host
      </h2>
      {isOwner && (
        <Link href="/profile" className="font-medium underline">
          Edit your profile
        </Link>
      )}
    </div>
    <HostCard host={host} stats={stats} coHosts={coHosts} />
  </section>
);

export default ListingHost;
