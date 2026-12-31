interface HeadingProps {
  title: string;
  subtitle?: string;
  center?: boolean;
  as?: "h1" | "h2";
}

const Heading: React.FC<HeadingProps> = ({
  title,
  subtitle,
  center,
  as: Tag = "h2",
}) => {
  return (
    <div className={center ? "text-center" : "text-start"}>
      <Tag
        className={`font-semibold tracking-tight ${
          Tag === "h1" ? "text-3xl" : "text-[22px] leading-7"
        }`}
      >
        {title}
      </Tag>
      {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
    </div>
  );
};

export default Heading;
