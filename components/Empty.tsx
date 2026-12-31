"use client";
import { useRouter } from "next/navigation";

import Heading from "@/components/Heading";
import Button from "@/components/Button";
import useLoginModal from "@/hook/useLoginModal";

interface EmptyProps {
  title?: string;
  subtitle?: string;
  action?: "reset" | "explore" | "login";
}

const labels = {
  reset: "Remove all filters",
  explore: "Start exploring",
  login: "Log in",
};

const Empty: React.FC<EmptyProps> = ({
  title = "No exact matches",
  subtitle = "Try changing or removing some of your filters.",
  action,
}) => {
  const router = useRouter();
  const { onOpen } = useLoginModal();
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center px-6">
      <Heading center title={title} subtitle={subtitle} />
      {action && (
        <div className="mt-6 w-52">
          <Button
            onClick={() => (action === "login" ? onOpen() : router.push("/"))}
            outline={action === "reset"}
            label={labels[action]}
          />
        </div>
      )}
    </div>
  );
};

export default Empty;
