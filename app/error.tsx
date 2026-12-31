"use client";
import { useEffect } from "react";
import Empty from "@/components/Empty";

interface ErrorProps {
  error: Error;
}

const Error: React.FC<ErrorProps> = ({ error }) => {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return <Empty title="Something went wrong" subtitle="Please refresh the page to try again." />;
};

export default Error;
