"use client";
import axios from "axios";
import { useState } from "react";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { Controller, FieldValues, useForm, useWatch } from "react-hook-form";

import { CoHostProfile, Host } from "@/types/User";
import Button from "@/components/Button";
import Heading from "@/components/Heading";
import HostCard from "@/components/HostCard";
import { HostStats } from "@/types/Listing";
import Container from "@/components/Container";
import Input from "@/components/inputs/Input";
import ChipSelect from "@/components/inputs/ChipSelect";
import ProfilePhoto from "@/components/inputs/ProfilePhoto";
import {
  Languages,
  MAX_ABOUT,
  MAX_FACT,
  ProfileFacts,
} from "@/constant/profile";

const languageItems = Languages.map((label) => ({ label }));

// Text fields can't hold null
const toForm = (profile: Host): FieldValues => ({
  image: profile.image,
  name: profile.name ?? "",
  about: profile.about ?? "",
  languages: profile.languages,
  ...Object.fromEntries(
    ProfileFacts.map(({ name }) => [name, profile[name] ?? ""])
  ),
});

interface ProfileClientProps {
  profile: Host;
  stats: HostStats;
  coHosts: CoHostProfile[];
  children: React.ReactNode; // More sections below the form
}

const ProfileClient: React.FC<ProfileClientProps> = ({
  profile,
  stats,
  coHosts,
  children,
}) => {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const {
    register,
    control,
    reset,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<FieldValues>({ defaultValues: toForm(profile) });
  const values = useWatch({ control });

  const onSubmit = async (data: FieldValues) => {
    setIsLoading(true);
    try {
      const { data: saved } = await axios.patch("/api/profile", data);
      reset(toForm(saved));
      toast.success("Profile updated");
      // The top bar shows the name and photo too
      router.refresh();
    } catch (error: any) {
      toast.error(error.response?.data?.error ?? error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container>
      <div className="mx-auto grid max-w-[1120px] gap-x-16 gap-y-10 pt-10 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0">
          <form
            noValidate
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col gap-8"
          >
            <Heading
              as="h1"
              title="Your profile"
              subtitle="Tell guests who they are staying with. Everything except your name is optional."
            />
            <Controller
              name="image"
              control={control}
              render={({ field }) => (
                <ProfilePhoto
                  name={values.name}
                  value={field.value}
                  disabled={isLoading}
                  onChange={field.onChange}
                />
              )}
            />
            <div className="flex flex-col gap-5">
              <Input
                id="name"
                label="Name"
                autoComplete="name"
                maxLength={MAX_FACT}
                disabled={isLoading}
                register={register}
                errors={errors}
                required
              />
              <div>
                <Input
                  id="about"
                  label="About you"
                  multiline
                  maxLength={MAX_ABOUT}
                  disabled={isLoading}
                  register={register}
                  errors={errors}
                />
                <p className="mt-1.5 text-right text-sm tabular-nums text-muted">
                  {values.about.length}/{MAX_ABOUT}
                </p>
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              {ProfileFacts.map(({ name, label }) => (
                <Input
                  key={name}
                  id={name}
                  label={label}
                  maxLength={MAX_FACT}
                  disabled={isLoading}
                  register={register}
                  errors={errors}
                />
              ))}
            </div>
            <Controller
              name="languages"
              control={control}
              render={({ field }) => (
                <ChipSelect
                  title="Languages I speak"
                  items={languageItems}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
            <div className="flex justify-end border-t border-line py-6">
              <div className="w-48">
                <Button
                  type="submit"
                  label={isLoading ? "Saving…" : "Save changes"}
                  disabled={isLoading || !isDirty}
                />
              </div>
            </div>
          </form>
          {children}
        </div>
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <h2 className="font-semibold">How guests see you</h2>
          <p className="mb-4 mt-1 text-sm text-muted">
            Anyone can see this on the places you host.
          </p>
          <HostCard
            host={{ ...profile, ...values } as Host}
            stats={stats}
            coHosts={coHosts}
          />
        </aside>
      </div>
    </Container>
  );
};

export default ProfileClient;
