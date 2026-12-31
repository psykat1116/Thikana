interface ContainerProps {
  children: React.ReactNode;
  className?: string;
}

const Container: React.FC<ContainerProps> = ({ children, className = "" }) => {
  return (
    <div
      className={`mx-auto w-full max-w-[1920px] px-6 md:px-10 xl:px-12 ${className}`}
    >
      {children}
    </div>
  );
};

export default Container;
