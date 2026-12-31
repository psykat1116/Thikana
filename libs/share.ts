import type { Metadata } from "next";

import { site } from "@/constant/site";
import { PHOTO_HOST } from "@/libs/photos";

// The size every app expects for the picture in a link preview
const SIZE = { width: 1200, height: 630 };
const MAX_DESCRIPTION = 200;

// Uploaded photos can be several megabytes, and apps like WhatsApp skip pictures
// that large. Cloudinary makes a small one in the right shape.
export const previewPhoto = (photo: string) =>
  photo.startsWith(PHOTO_HOST) && photo.includes("/image/upload/")
    ? {
        url: photo.replace(
          "/image/upload/",
          `/image/upload/c_fill,g_auto,w_${SIZE.width},h_${SIZE.height},q_auto,f_jpg/`
        ),
        ...SIZE,
      }
    : { url: photo };

const shorten = (text: string) => {
  const line = text.replace(/\s+/g, " ").trim();
  return line.length > MAX_DESCRIPTION
    ? `${line.slice(0, MAX_DESCRIPTION - 1).trimEnd()}…`
    : line;
};

interface Preview {
  title: string;
  description: string;
  path: string;
  photo?: string; // Without one, the picture of the site is used
}

// What other apps show when someone shares a link to this page
export const previewOf = ({
  title,
  description,
  path,
  photo,
}: Preview): Metadata => {
  const text = {
    title: `${site.name} | ${title}`,
    description: shorten(description),
  };
  return {
    ...text,
    openGraph: {
      ...text,
      type: "website",
      url: `${site.url}${path}`,
      siteName: site.name,
      locale: "en_IN",
      images: [
        photo
          ? { ...previewPhoto(photo), alt: title }
          : { url: "/OpenGraph.png", ...SIZE, alt: site.name },
      ],
    },
  };
};
