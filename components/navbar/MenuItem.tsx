"use client";
import { IconType } from "react-icons";

interface MenuItemProps {
  onClick: () => void;
  label: string;
  icon: IconType;
}

const MenuItem: React.FC<MenuItemProps> = ({ onClick, label, icon: Icon }) => {
  return (
    <button
      type="button"
      className="flex min-h-11 w-full items-center gap-3 px-4 text-left transition hover:bg-surface"
      onClick={onClick}
    >
      <Icon size={18} aria-hidden />
      <span className="truncate">{label}</span>
    </button>
  );
};

export default MenuItem;
