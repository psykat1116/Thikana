"use client";
import Image from "next/image";
import toast from "react-hot-toast";
import { useEffect, useRef } from "react";
import { FiTrash2 } from "react-icons/fi";
import { TbPhotoPlus } from "react-icons/tb";
import { CldUploadWidget } from "next-cloudinary";

import { MAX_PHOTOS, UPLOAD_PRESET } from "@/libs/photos";

declare global {
  var cloudinary: any;
}

interface ImageUploadProps {
  onChange: (value: string[]) => void;
  value: string[];
}

const chip =
  "min-h-9 rounded-lg bg-white px-2.5 text-xs font-medium shadow-float transition hover:bg-surface";

const ImageUpload: React.FC<ImageUploadProps> = ({ onChange, value }) => {
  // The widget keeps the callback it was created with and reports each file
  // separately, so the newest list has to be read from a ref
  const latest = useRef({ value, onChange });
  useEffect(() => {
    latest.current = { value, onChange };
  }, [value, onChange]);

  const handleUpload = (result: any) => {
    const url = result?.info?.secure_url;
    const { value, onChange } = latest.current;
    if (!url || value.includes(url)) return;
    if (value.length >= MAX_PHOTOS) {
      toast.error(`You can add up to ${MAX_PHOTOS} photos`, { id: "photos" });
      return;
    }
    latest.current.value = [...value, url];
    onChange(latest.current.value);
  };

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {value.map((photo, index) => (
        <div
          key={photo}
          className={`relative overflow-hidden rounded-2xl bg-neutral-200 ${
            index === 0 ? "col-span-full aspect-video" : "aspect-square"
          }`}
        >
          <Image
            alt={index === 0 ? "Cover photo" : `Photo ${index + 1}`}
            src={photo}
            fill
            sizes="(min-width: 640px) 520px, 100vw"
            className="object-cover"
          />
          {index === 0 ? (
            <span className="absolute left-3 top-3 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold shadow-float">
              Cover photo
            </span>
          ) : (
            <button
              type="button"
              aria-label={`Make photo ${index + 1} the cover`}
              onClick={() =>
                onChange([photo, ...value.filter((item) => item !== photo)])
              }
              className={`${chip} absolute bottom-2 left-2`}
            >
              Make cover
            </button>
          )}
          <button
            type="button"
            aria-label={`Remove photo ${index + 1}`}
            onClick={() => onChange(value.filter((item) => item !== photo))}
            className={`${chip} absolute right-2 top-2`}
          >
            <FiTrash2 size={16} />
          </button>
        </div>
      ))}
      {/* Stays mounted when the list is full: removing it would cut off an open widget */}
      <CldUploadWidget
        onSuccess={handleUpload}
        uploadPreset={UPLOAD_PRESET}
        options={{
          multiple: true,
          maxFiles: MAX_PHOTOS,
          resourceType: "image",
        }}
      >
        {({ open }) => (
          <button
            type="button"
            disabled={value.length >= MAX_PHOTOS}
            onClick={() => open?.()}
            className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-neutral-300 p-4 text-muted transition hover:border-ink hover:text-ink disabled:hidden ${
              value.length ? "aspect-square" : "col-span-full aspect-video"
            }`}
          >
            <TbPhotoPlus size={value.length ? 32 : 50} aria-hidden />
            <span className="font-semibold">
              {value.length ? "Add more" : "Add photos"}
            </span>
            <span className="text-sm">
              {value.length}/{MAX_PHOTOS}
            </span>
          </button>
        )}
      </CldUploadWidget>
    </div>
  );
};

export default ImageUpload;
