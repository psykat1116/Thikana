"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { FcGoogle } from "react-icons/fc";
import { AiFillGithub } from "react-icons/ai";
import { FiCheck, FiLock } from "react-icons/fi";

import Button from "@/components/Button";
import Heading from "@/components/Heading";
import Container from "@/components/Container";

interface AccountClientProps {
  email: string | null;
  providers: string[];
  hasPassword: boolean;
}

const social = [
  { id: "google", label: "Google", icon: FcGoogle },
  { id: "github", label: "GitHub", icon: AiFillGithub },
];

const AccountClient: React.FC<AccountClientProps> = ({
  email,
  providers,
  hasPassword,
}) => {
  const [connecting, setConnecting] = useState("");

  // Signing in while already logged in attaches the provider to this account
  const connect = (id: string) => {
    setConnecting(id);
    signIn(id, { callbackUrl: "/account" });
  };

  const connected = (
    <span className="flex items-center gap-1.5 text-sm font-medium text-green-700">
      <FiCheck aria-hidden /> Connected
    </span>
  );

  return (
    <Container>
      <div className="mx-auto max-w-2xl pt-10">
        <Heading
          as="h1"
          title="Login methods"
          subtitle={`Choose how you log in${email ? ` to ${email}` : ""}.`}
        />
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {social.map(({ id, label, icon: Icon }) => (
            <li key={id} className="flex min-h-20 items-center gap-4 py-4">
              <Icon size={24} aria-hidden />
              <span className="flex-1 font-medium">{label}</span>
              {providers.includes(id) ? (
                connected
              ) : (
                <div className="w-40">
                  <Button
                    outline
                    small
                    disabled={connecting !== ""}
                    label={`Connect ${label}`}
                    onClick={() => connect(id)}
                  />
                </div>
              )}
            </li>
          ))}
          {hasPassword && (
            <li className="flex min-h-20 items-center gap-4 py-4">
              <FiLock size={24} aria-hidden />
              <span className="flex-1 font-medium">Email and password</span>
              {connected}
            </li>
          )}
        </ul>
      </div>
    </Container>
  );
};

export default AccountClient;
