import { Listing } from "@/types/Listing";

export const MAX_PHOTOS = 10;

// Where uploaded photos live, and the Cloudinary preset that accepts them
export const PHOTO_HOST = "https://res.cloudinary.com/";
export const UPLOAD_PRESET = "hsvq9glb";

// Listings made before several photos were possible only have a cover
export const photosOf = (listing: Pick<Listing, "images" | "imageSrc">) =>
  listing.images?.length ? listing.images : [listing.imageSrc];
