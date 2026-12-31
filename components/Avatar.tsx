"use client";
import Image from "next/image";

interface AvatarProps {
  src: string | null | undefined;
  name?: string | null;
  size?: number;
}

const Avatar: React.FC<AvatarProps> = ({ src, name, size = 32 }) => {
  if (!src && name) {
    return (
      <span
        aria-hidden
        className="flex shrink-0 items-center justify-center rounded-full bg-ink font-semibold text-white"
        style={{ width: size, height: size, fontSize: size * 0.42 }}
      >
        {name.charAt(0).toUpperCase()}
      </span>
    );
  }
  return (
    <Image
      src={src || "/placeholder.jpg"}
      alt=""
      className="shrink-0 rounded-full bg-neutral-200 object-cover"
      style={{ width: size, height: size }}
      height={size}
      width={size}
    />
  );
};

export default Avatar;
