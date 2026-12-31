"use client";
import axios from "axios";
import { useState } from "react";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";

import Button from "@/components/Button";
import Avatar from "@/components/Avatar";
import { CoHostInvite } from "@/types/User";
import { MAX_CO_HOSTS } from "@/constant/profile";

interface CoHostsProps {
  invited: CoHostInvite[];
  received: CoHostInvite[];
}

const CoHosts: React.FC<CoHostsProps> = ({ invited, received }) => {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const run = async (request: () => Promise<unknown>, message: string) => {
    setIsLoading(true);
    try {
      await request();
      toast.success(message);
      router.refresh();
      return true;
    } catch (error: any) {
      toast.error(error.response?.data?.error ?? error.message);
      return false;
    } finally {
      setIsLoading(false);
    }
  };
  const remove = (id: string, message: string) =>
    run(() => axios.delete(`/api/cohosts/${id}`), message);

  const row = (
    { id, label, image }: CoHostInvite,
    note: string,
    actions: React.ReactNode
  ) => (
    <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
      <Avatar src={image} name={label} size={44} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{label}</span>
        <span className="text-sm text-muted">{note}</span>
      </span>
      <span className="flex gap-2">{actions}</span>
    </li>
  );
  const action = (label: string, onClick: () => void, outline = true) => (
    <span className="w-24">
      <Button
        small
        outline={outline}
        label={label}
        disabled={isLoading}
        onClick={onClick}
      />
    </span>
  );

  return (
    <section className="border-t border-line pt-8">
      <h2 className="text-[22px] font-semibold tracking-tight">Co-hosts</h2>
      <p className="mt-1 text-muted">
        People who help you host. Guests see them next to you on all your
        places. They can’t change your listings or bookings.
      </p>

      {received.length > 0 && (
        <ul className="mt-4 divide-y divide-line">
          {received.map((invite) =>
            invite.accepted
              ? row(
                  invite,
                  "You are their co-host",
                  action("Leave", () =>
                    remove(invite.id, "You are no longer a co-host")
                  )
                )
              : row(
                  invite,
                  "Invites you to be their co-host. Your name and photo will be shown on their places.",
                  <>
                    {action("Decline", () =>
                      remove(invite.id, "Invitation declined")
                    )}
                    {action(
                      "Accept",
                      () =>
                        run(
                          () => axios.patch(`/api/cohosts/${invite.id}`),
                          "You are now a co-host"
                        ),
                      false
                    )}
                  </>
                )
          )}
        </ul>
      )}

      {invited.length > 0 && (
        <ul className="mt-4 divide-y divide-line">
          {invited.map((invite) =>
            row(
              invite,
              invite.accepted ? "Your co-host" : "Waiting for an answer",
              action("Remove", () => remove(invite.id, "Co-host removed"))
            )
          )}
        </ul>
      )}

      {invited.length < MAX_CO_HOSTS && (
        <form
          className="mt-5"
          onSubmit={async (event) => {
            event.preventDefault();
            const sent = await run(
              () => axios.post("/api/cohosts", { email }),
              "Invitation created"
            );
            if (sent) setEmail("");
          }}
        >
          <label htmlFor="cohost-email" className="font-medium">
            Invite a co-host
          </label>
          <div className="mt-2 flex gap-3">
            <input
              id="cohost-email"
              type="email"
              required
              value={email}
              disabled={isLoading}
              placeholder="Email of their account"
              onChange={(event) => setEmail(event.target.value)}
              className="h-12 min-w-0 flex-1 rounded-xl border border-neutral-400 px-4 outline-hidden transition placeholder:text-muted focus:border-ink focus:ring-1 focus:ring-ink"
            />
            <div className="w-28">
              <Button type="submit" outline label="Invite" disabled={isLoading} />
            </div>
          </div>
          <p className="mt-2 text-sm text-muted">
            We don’t send an email, so tell them to open their Profile page and
            accept.
          </p>
        </form>
      )}
    </section>
  );
};

export default CoHosts;
