"use client";
import { signIn } from "next-auth/react";
import { FcGoogle } from "react-icons/fc";
import { AiFillGithub } from "react-icons/ai";

import Button from "@/components/Button";

interface SocialLoginProps {
  question: string;
  actionLabel: string;
  onAction: () => void;
}

const SocialLogin: React.FC<SocialLoginProps> = ({
  question,
  actionLabel,
  onAction,
}) => (
  <div className="flex flex-col gap-4">
    <div className="flex items-center gap-4 text-xs text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
      or
    </div>
    <Button
      outline
      icon={FcGoogle}
      label="Continue with Google"
      onClick={() => signIn("google")}
    />
    <Button
      outline
      icon={AiFillGithub}
      label="Continue with GitHub"
      onClick={() => signIn("github")}
    />
    <p className="text-center text-sm text-muted">
      {question}{" "}
      <button
        type="button"
        onClick={onAction}
        className="min-h-11 font-semibold text-ink underline"
      >
        {actionLabel}
      </button>
    </p>
  </div>
);

export default SocialLogin;
