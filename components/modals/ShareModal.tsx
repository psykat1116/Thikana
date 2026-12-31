"use client";
import Image from "next/image";
import { useState } from "react";
import toast from "react-hot-toast";
import { IconType } from "react-icons";
import { FaFacebook, FaTelegram, FaWhatsapp, FaXTwitter } from "react-icons/fa6";
import {
  FiArrowLeft,
  FiCheck,
  FiCode,
  FiCopy,
  FiMail,
  FiMessageSquare,
  FiMoreHorizontal,
} from "react-icons/fi";

import { site } from "@/constant/site";
import { copyText } from "@/libs/copy";
import Button from "@/components/Button";
import Rating from "@/components/Rating";
import Modal from "@/components/modals/Modal";
import { RatingSummary } from "@/types/Listing";

interface ShareModalProps {
  listingId: string;
  title: string;
  photo: string;
  details: string; // For example "Goa, India · 2 rooms"
  rating?: RatingSummary;
  onClose: () => void;
}

const option =
  "flex min-h-14 w-full items-center gap-4 rounded-xl border border-line px-4 text-left font-medium transition duration-200 hover:border-ink hover:bg-surface active:scale-[0.98]";

const ShareModal: React.FC<ShareModalProps> = ({
  listingId,
  title,
  photo,
  details,
  rating,
  onClose,
}) => {
  const [isEmbedding, setIsEmbedding] = useState(false);
  const [copied, setCopied] = useState("");

  const { origin } = window.location;
  const url = `${origin}/listing/${listingId}`;
  const text = `${title} on ${site.name}`;
  const q = encodeURIComponent;
  const safeTitle = title.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  const embedUrl = `${origin}/embed/${listingId}`;
  const code = `<iframe src="${embedUrl}" title="${safeTitle}" width="400" height="440" style="border:0;max-width:100%" loading="lazy"></iframe>`;

  const copy = async (what: string, value: string) => {
    try {
      await copyText(value);
      setCopied(what);
      setTimeout(() => setCopied(""), 2000);
    } catch {
      toast.error("Could not copy. Select the text and copy it yourself.");
    }
  };

  const more = async () => {
    try {
      await navigator.share({ title: text, url });
    } catch (error: any) {
      // Closing the device's share sheet also rejects; that isn't a failure
      if (error?.name !== "AbortError") toast.error("Could not share the link");
    }
  };

  const links: [string, IconType, string][] = [
    ["Email", FiMail, `mailto:?subject=${q(text)}&body=${q(url)}`],
    ["Messages", FiMessageSquare, `sms:?&body=${q(`${text}: ${url}`)}`],
    ["WhatsApp", FaWhatsapp, `https://wa.me/?text=${q(`${text}: ${url}`)}`],
    ["Facebook", FaFacebook, `https://www.facebook.com/sharer/sharer.php?u=${q(url)}`],
    ["X", FaXTwitter, `https://x.com/intent/post?text=${q(text)}&url=${q(url)}`],
    ["Telegram", FaTelegram, `https://t.me/share/url?url=${q(url)}&text=${q(text)}`],
  ];

  const options = (
    <div key="options" className="animate-step">
      <div className="flex items-center gap-4">
        <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-neutral-200">
          <Image src={photo} alt="" fill sizes="64px" className="object-cover" />
        </div>
        <div className="min-w-0">
          <p className="truncate font-semibold">{title}</p>
          <p className="flex gap-2 text-sm text-muted">
            <span className="truncate">{details}</span>
            <Rating rating={rating} />
          </p>
        </div>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          className={option}
          onClick={() => copy("link", url)}
        >
          {copied === "link" ? (
            <FiCheck size={22} className="animate-pop text-green-700" aria-hidden />
          ) : (
            <FiCopy size={22} aria-hidden />
          )}
          <span aria-live="polite">
            {copied === "link" ? "Link copied" : "Copy link"}
          </span>
        </button>
        {links.map(([label, Icon, href]) => (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={option}
          >
            <Icon size={22} aria-hidden />
            {label}
          </a>
        ))}
        <button
          type="button"
          className={option}
          onClick={() => setIsEmbedding(true)}
        >
          <FiCode size={22} aria-hidden />
          Embed
        </button>
        {"share" in navigator && (
          <button
            type="button"
            className={`${option} sm:col-span-2`}
            onClick={more}
          >
            <FiMoreHorizontal size={22} aria-hidden />
            More options
          </button>
        )}
      </div>
    </div>
  );

  const embed = (
    <div key="embed" className="animate-step">
      <button
        type="button"
        onClick={() => setIsEmbedding(false)}
        className="-mt-2 mb-2 flex min-h-11 items-center gap-2 text-sm font-semibold underline"
      >
        <FiArrowLeft aria-hidden /> All options
      </button>
      <p className="mb-4 text-muted">
        Paste this code into your website or blog to show this place.
      </p>
      <iframe
        src={embedUrl}
        title={`Preview of ${title}`}
        className="mx-auto h-[440px] w-full max-w-[400px]"
      />
      <label htmlFor="embed-code" className="mb-2 mt-4 block font-medium">
        Code
      </label>
      <textarea
        id="embed-code"
        readOnly
        rows={4}
        value={code}
        onFocus={(e) => e.currentTarget.select()}
        className="mb-4 w-full resize-none break-all rounded-xl border border-neutral-400 bg-surface p-3 font-mono text-sm outline-hidden focus:border-ink focus:ring-1 focus:ring-ink"
      />
      <Button
        label={copied === "code" ? "Copied" : "Copy code"}
        onClick={() => copy("code", code)}
      />
    </div>
  );

  return (
    <Modal
      isOpen
      title={isEmbedding ? "Embed this place" : "Share this place"}
      onClose={onClose}
      body={isEmbedding ? embed : options}
    />
  );
};

export default ShareModal;
