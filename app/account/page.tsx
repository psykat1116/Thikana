import Empty from "@/components/Empty";
import getCurrentUser from "@/actions/getCurrentUser";
import AccountClient from "@/components/AccountClient";
import getLoginMethods from "@/actions/getLoginMethods";

const Page = async () => {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return (
      <Empty
        title="Log in to see your account"
        subtitle="You need an account for this page."
        action="login"
      />
    );
  }
  const { providers, hasPassword } = await getLoginMethods(currentUser.id);
  return (
    <AccountClient
      email={currentUser.email}
      providers={providers}
      hasPassword={hasPassword}
    />
  );
};

export default Page;
