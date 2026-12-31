import { Metadata } from "next";

import { site } from "@/constant/site";
import Empty from "@/components/Empty";
import CoHosts from "@/components/CoHosts";
import getCoHosts, { getMyCoHosting } from "@/actions/getCoHosts";
import getHostStats from "@/actions/getHostStats";
import ProfileClient from "@/components/ProfileClient";
import getCurrentUser from "@/actions/getCurrentUser";

export const metadata: Metadata = { title: `${site.name} | Your profile` };

const Page = async () => {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return (
      <Empty
        title="Log in to edit your profile"
        subtitle="You need an account for this page."
        action="login"
      />
    );
  }
  const [stats, coHosting, coHosts] = await Promise.all([
    getHostStats(currentUser.id),
    getMyCoHosting(currentUser.id),
    getCoHosts(currentUser.id),
  ]);
  return (
    <ProfileClient profile={currentUser} stats={stats} coHosts={coHosts}>
      <CoHosts {...coHosting} />
    </ProfileClient>
  );
};

export default Page;
