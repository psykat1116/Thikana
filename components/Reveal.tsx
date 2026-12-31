"use client";
import { useEffect, useRef } from "react";

interface RevealProps {
  children: React.ReactNode;
  className?: string;
}

// Lets a section rise into view the first time it is scrolled to. The server
// sends it visible, and only what is still below the screen gets hidden, so
// nothing flashes and nothing stays hidden without JavaScript.
const Reveal: React.FC<RevealProps> = ({ children, className }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (
      !element ||
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      element.getBoundingClientRect().top < window.innerHeight
    ) {
      return;
    }
    element.style.opacity = "0";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        element.style.opacity = "";
        element.animate(
          [
            { opacity: 0, transform: "translateY(28px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 700, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
      },
      { rootMargin: "0px 0px -60px" }
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      element.style.opacity = "";
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
};

export default Reveal;
