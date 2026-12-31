"use client";
import { CldUploadWidget } from "next-cloudinary";

import Avatar from "@/components/Avatar";
import { UPLOAD_PRESET } from "@/libs/photos";

interface ProfilePhotoProps {
  name: string;
  value: string | null;
  disabled?: boolean;
  onChange: (value: string | null) => void;
}

const button =
  "min-h-11 rounded-xl border border-line px-4 text-sm font-medium transition hover:border-ink hover:bg-surface disabled:opacity-50";

const ProfilePhoto: React.FC<ProfilePhotoProps> = ({
  name,
  value,
  disabled,
  onChange,
}) => (
  <div className="flex items-center gap-5">
    <Avatar src={value} name={name} size={88} />
    <div className="flex flex-wrap gap-2">
      <CldUploadWidget
        uploadPreset={UPLOAD_PRESET}
        options={{ multiple: false, maxFiles: 1, resourceType: "image" }}
        onSuccess={(result: any) => {
          if (result?.info?.secure_url) onChange(result.info.secure_url);
        }}
      >
        {({ open }) => (
          <button
            type="button"
            disabled={disabled}
            onClick={() => open?.()}
            className={button}
          >
            {value ? "Change photo" : "Add photo"}
          </button>
        )}
      </CldUploadWidget>
      {value && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange(null)}
          className={button}
        >
          Remove
        </button>
      )}
    </div>
  </div>
);

export default ProfilePhoto;
