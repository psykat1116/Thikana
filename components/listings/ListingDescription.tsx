"use client";
import { useState } from "react";

const LONG = 400;

const ListingDescription = ({ text }: { text: string }) => {
  const isLong = text.length > LONG || text.split("\n").length > 6;
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <p
        className={`whitespace-pre-line break-words leading-7 ${
          isLong && !isOpen ? "line-clamp-6" : ""
        }`}
      >
        {text}
      </p>
      {isLong && (
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          className="mt-2 min-h-11 font-semibold underline"
        >
          {isOpen ? "Show less" : "Show more"}
        </button>
      )}
    </>
  );
};

export default ListingDescription;
