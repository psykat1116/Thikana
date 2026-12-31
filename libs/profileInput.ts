import { PHOTO_HOST } from "@/libs/photos";
import { InputError, optional, text } from "@/libs/input";
import {
  Languages,
  MAX_ABOUT,
  MAX_FACT,
  ProfileFacts,
} from "@/constant/profile";

type FactName = (typeof ProfileFacts)[number]["name"];

const parseLanguages = (value: unknown) => {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || !value.every((item) => Languages.includes(item))) {
    throw new InputError("One of the languages is not valid");
  }
  return [...new Set<string>(value)];
};

// Checks what someone sent for their profile. The photo they already have is
// always accepted: it may come from Google or GitHub.
export const parseProfile = (body: any, currentImage: string | null) => {
  const facts = Object.fromEntries(
    ProfileFacts.map(({ name, label }) => [
      name,
      optional(body?.[name], (value) => text(value, label, MAX_FACT)),
    ])
  ) as Record<FactName, string | null | undefined>;

  return {
    ...facts,
    name: text(body?.name, "Name", MAX_FACT),
    about: optional(body?.about, (value) => text(value, "About you", MAX_ABOUT)),
    languages: parseLanguages(body?.languages),
    image: optional(body?.image, (value) => {
      if (
        typeof value !== "string" ||
        (!value.startsWith(PHOTO_HOST) && value !== currentImage)
      ) {
        throw new InputError("The photo is not valid");
      }
      return value;
    }),
  };
};
