import { Metadata } from "next";

import { site } from "@/constant/site";
import Empty from "@/components/Empty";
import getDashboard from "@/actions/getDashboard";
import getCurrentUser from "@/actions/getCurrentUser";
import DashboardClient from "@/components/DashboardClient";

export const metadata: Metadata = { title: `${site.name} | Dashboard` };

const Page = async () => {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return (
      <Empty
        title="Log in to see your dashboard"
        subtitle="You need an account for this page."
        action="login"
      />
    );
  }
  const data = await getDashboard(currentUser.id);
  if (data.places.length === 0) {
    return (
      <Empty
        title="Nothing to show yet"
        subtitle="Choose “Become a host” to list your first place."
      />
    );
  }
  return <DashboardClient data={data} />;
};

export default Page;
