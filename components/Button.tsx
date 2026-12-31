import { IconType } from "react-icons";

interface ButtonProps {
  label: string;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  type?: "button" | "submit";
  disabled?: boolean;
  outline?: boolean;
  small?: boolean;
  icon?: IconType;
}

// For links that look like a button
export const buttonClass = ({
  outline,
  small,
}: Pick<ButtonProps, "outline" | "small">) =>
  `relative flex w-full items-center justify-center rounded-xl text-center transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${
    outline
      ? "border border-line bg-white text-ink hover:border-ink hover:bg-surface"
      : "bg-brand-strong text-white hover:bg-brand-dark"
  } ${
    small
      ? "min-h-11 px-3 text-sm font-medium"
      : "min-h-12 px-5 text-base font-semibold"
  }`;

const Button: React.FC<ButtonProps> = ({
  label,
  onClick,
  type = "button",
  outline,
  small,
  disabled,
  icon: Icon,
}) => {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={buttonClass({ outline, small })}
    >
      {Icon && (
        <Icon
          className="absolute left-4 top-1/2 -translate-y-1/2"
          size={20}
          aria-hidden
        />
      )}
      {label}
    </button>
  );
};

export default Button;
