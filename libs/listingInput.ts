import countries from "world-countries";

import { InputError, optional, text } from "@/libs/input";
import { MAX_PHOTOS, PHOTO_HOST } from "@/libs/photos";
import { MAX_NIGHTS } from "@/libs/pricing";
import { MAX_DISCOUNTS, MAX_FEE_NAME, MAX_FEES } from "@/constant/prices";
import { HOURS } from "@/constant/houseRules";
import { AmenityList } from "@/constant/amenities";
import { CategorieList } from "@/constant/CategorieList";

const MAX_PRICE = 1000000;
const MAX_FEE = 100000;
const MAX_DISCOUNT = 90; // Percent

const whole = (value: unknown, label: string, max: number, min = 1) => {
  // The price arrives as text, because it comes from an input
  const number =
    typeof value === "string" && value.trim() ? Number(value) : value;
  if (
    typeof number !== "number" ||
    !Number.isInteger(number) ||
    number < min ||
    number > max
  ) {
    throw new InputError(
      `${label} must be a whole number from ${min} to ${max.toLocaleString("en-IN")}`
    );
  }
  return number;
};

const hour = (value: unknown) => {
  if (!HOURS.includes(value as string)) {
    throw new InputError("Please choose a valid check-in and checkout time");
  }
  return value as string;
};

const yesOrNo = (value: unknown) => {
  if (value === true || value === "true") return true;
  if (value === false || value === "false") return false;
  throw new InputError("One of the house rules is not valid");
};

const parseAmenities = (value: unknown) => {
  if (value === undefined) return undefined;
  const known = (item: unknown) =>
    AmenityList.some(({ label }) => label === item);
  if (!Array.isArray(value) || !value.every(known)) {
    throw new InputError("One of the amenities is not valid");
  }
  return [...new Set<string>(value)];
};

// Rows a host added but left empty are skipped
const rows = (value: unknown, label: string, max: number, keys: string[]) => {
  if (!Array.isArray(value)) throw new InputError(`${label} are not valid`);
  const filled = value.filter((row) => keys.some((key) => row?.[key]));
  if (filled.length > max) {
    throw new InputError(`You can add up to ${max} ${label.toLowerCase()}`);
  }
  return filled;
};

const parseFees = (value: unknown) => {
  if (value === undefined) return undefined;
  const fees = rows(value, "Fees", MAX_FEES, ["name", "amount"]).map((row) => {
    const name = text(row.name, "Fee name", MAX_FEE_NAME);
    // Razorpay refuses orders with emoji in them
    if (/[\u{10000}-\u{10ffff}]/u.test(name)) {
      throw new InputError("Fee names can't have emoji");
    }
    return {
      name,
      amount: whole(row.amount, `The amount of “${name}”`, MAX_FEE),
      perNight: row.perNight === true || row.perNight === "true",
    };
  });
  const names = fees.map(({ name }) => name.toLowerCase());
  if (new Set(names).size < names.length) {
    throw new InputError("Two fees have the same name");
  }
  return fees;
};

const parseDiscounts = (value: unknown) => {
  if (value === undefined) return undefined;
  const discounts = rows(value, "Discounts", MAX_DISCOUNTS, [
    "nights",
    "percent",
  ]).map((row) => ({
    nights: whole(row.nights, "Nights for a discount", MAX_NIGHTS, 2),
    percent: whole(row.percent, "Discount in %", MAX_DISCOUNT),
  }));
  if (new Set(discounts.map(({ nights }) => nights)).size < discounts.length) {
    throw new InputError("Two discounts start at the same number of nights");
  }
  return discounts.sort((a, b) => a.nights - b.nights);
};

const parsePin = (value: unknown) => {
  if (value === undefined) return undefined;
  if (value === null) return [];
  const isPin =
    Array.isArray(value) &&
    (value.length === 0 ||
      (value.length === 2 &&
        value.every((number) => Number.isFinite(number)) &&
        Math.abs(value[0]) <= 90 &&
        Math.abs(value[1]) <= 180));
  if (!isPin) throw new InputError("The map pin is not valid");
  // Six decimals is about 10 cm
  return value.map((number: number) => Number(number.toFixed(6)));
};

// Checks what a host sent for a new or edited listing. Photos the listing
// already has are always accepted.
export const parseListing = (body: any, currentPhotos: string[] = []) => {
  const { category, locationValue, images } = body ?? {};

  if (!CategorieList.some(({ label }) => label === category)) {
    throw new InputError("Please choose a category");
  }
  if (!countries.some(({ cca2 }) => cca2 === locationValue)) {
    throw new InputError("Please choose a country");
  }
  if (!Array.isArray(images) || images.length === 0) {
    throw new InputError("Please add at least one photo");
  }
  if (images.length > MAX_PHOTOS) {
    throw new InputError(`You can add up to ${MAX_PHOTOS} photos`);
  }
  const allowed = (url: unknown) =>
    typeof url === "string" &&
    (url.startsWith(PHOTO_HOST) || currentPhotos.includes(url));
  if (!images.every(allowed)) {
    throw new InputError("One of the photos is not valid");
  }
  const photos: string[] = [...new Set<string>(images)];

  return {
    title: text(body.title, "Title", 100),
    description: text(body.description, "Description", 3000),
    category: category as string,
    locationValue: locationValue as string,
    images: photos,
    imageSrc: photos[0],
    guestCount: whole(body.guestCount, "Guests", 50),
    roomCount: whole(body.roomCount, "Rooms", 50),
    bathroomCount: whole(body.bathroomCount, "Bathrooms", 50),
    price: whole(body.price, "Price", MAX_PRICE),
    weekendPrice: optional(body.weekendPrice, (value) =>
      whole(value, "Weekend price", MAX_PRICE)
    ),
    cleaningFee: optional(body.cleaningFee, (value) =>
      whole(value, "Cleaning fee", MAX_PRICE)
    ),
    fees: parseFees(body.fees),
    discounts: parseDiscounts(body.discounts),
    city: optional(body.city, (value) => text(value, "City", 80)),
    pin: parsePin(body.pin),
    neighbourhood: optional(body.neighbourhood, (value) =>
      text(value, "Neighbourhood", 1500)
    ),
    beds: optional(body.beds, (value) => whole(value, "Beds", 50)),
    amenities: parseAmenities(body.amenities),
    checkInTime: optional(body.checkInTime, hour),
    checkOutTime: optional(body.checkOutTime, hour),
    petsAllowed: optional(body.petsAllowed, yesOrNo),
    smokingAllowed: optional(body.smokingAllowed, yesOrNo),
    partiesAllowed: optional(body.partiesAllowed, yesOrNo),
  };
};
