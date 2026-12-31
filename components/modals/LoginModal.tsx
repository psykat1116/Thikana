"use client";
import { toast } from "react-hot-toast";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { FieldValues, SubmitHandler, useForm } from "react-hook-form";

import { site } from "@/constant/site";
import Heading from "@/components/Heading";
import Modal from "@/components/modals/Modal";
import SocialLogin from "@/components/modals/SocialLogin";
import Input from "@/components/inputs/Input";
import useLoginModal from "@/hook/useLoginModal";
import useRegisterModal from "@/hook/useRegisterModal";

const LoginModal = () => {
  const router = useRouter();
  const { isOpen, onClose } = useLoginModal();
  const { onOpen: onRegisterOpen } = useRegisterModal();
  const [isLoading, setIsLoading] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FieldValues>({
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSumbit: SubmitHandler<FieldValues> = async (data) => {
    setIsLoading(true);
    await signIn("credentials", {
      ...data,
      redirect: false,
    }).then((callback) => {
      if (callback?.ok) {
        toast.success("Logged in");
        router.refresh();
        onClose();
      } else if (callback?.error) {
        toast.error(callback.error);
      }
    });
    reset();
    setIsLoading(false);
  };

  const switchModal = useCallback(() => {
    onClose();
    onRegisterOpen();
  }, [onRegisterOpen, onClose]);

  const bodyContent = (
    <div className="flex flex-col gap-4">
      <Heading
        title={`Welcome back to ${site.name}`}
        subtitle="Log in to continue."
      />
      <Input
        id="email"
        label="Email"
        type="email"
        autoComplete="email"
        disabled={isLoading}
        errors={errors}
        required
        register={register}
      />
      <Input
        id="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        disabled={isLoading}
        errors={errors}
        required
        register={register}
      />
    </div>
  );

  const footerContent = (
    <SocialLogin
      question={`First time using ${site.name}?`}
      actionLabel="Create an account"
      onAction={switchModal}
    />
  );

  return (
    <Modal
      disabled={isLoading}
      isOpen={isOpen}
      title="Log in"
      actionLabel="Continue"
      onClose={onClose}
      onSubmit={handleSubmit(onSumbit)}
      body={bodyContent}
      footer={footerContent}
    />
  );
};

export default LoginModal;
