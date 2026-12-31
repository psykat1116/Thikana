"use client";
import axios from "axios";
import { useState } from "react";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";

import Button from "@/components/Button";
import { MAX_COMMENT } from "@/libs/reviews";
import { PublicReview } from "@/types/Listing";

interface ReviewReplyProps {
  review: PublicReview;
  isHost: boolean;
}

const ReviewReply: React.FC<ReviewReplyProps> = ({ review, isHost }) => {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [text, setText] = useState(review.reply ?? "");

  const save = async () => {
    setIsLoading(true);
    try {
      await axios.put(`/api/reviews/${review.id}/reply`, { reply: text });
      toast.success(text.trim() ? "Reply saved" : "Reply removed");
      setIsEditing(false);
      router.refresh();
    } catch (error: any) {
      toast.error(error.response?.data?.error ?? error.message);
    } finally {
      setIsLoading(false);
    }
  };

  if (isEditing) {
    return (
      <div className="mt-4 flex flex-col gap-3">
        <textarea
          rows={3}
          value={text}
          autoFocus
          maxLength={MAX_COMMENT}
          aria-label="Your reply"
          placeholder="Everyone can see your reply"
          onChange={(event) => setText(event.target.value)}
          className="w-full rounded-xl border border-neutral-400 p-3 outline-hidden transition focus:border-ink focus:ring-1 focus:ring-ink"
        />
        <div className="flex max-w-64 gap-3">
          <Button small label="Save reply" disabled={isLoading} onClick={save} />
          <Button
            small
            outline
            label="Cancel"
            disabled={isLoading}
            onClick={() => {
              setText(review.reply ?? "");
              setIsEditing(false);
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <>
      {review.reply && (
        <div className="mt-4 border-l-2 border-line pl-4">
          <h4 className="text-sm font-semibold">Reply from the host</h4>
          <p className="mt-1 whitespace-pre-line break-words">{review.reply}</p>
        </div>
      )}
      {isHost && (
        <button
          type="button"
          onClick={() => setIsEditing(true)}
          className="mt-1 min-h-11 text-sm font-semibold underline"
        >
          {review.reply ? "Edit reply" : "Reply"}
        </button>
      )}
    </>
  );
};

export default ReviewReply;
