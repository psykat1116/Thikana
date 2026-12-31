"use client";
import axios from "axios";
import { toast } from "react-hot-toast";
import { useCallback, useState } from "react";
import { FieldValues, SubmitHandler, useForm } from "react-hook-form";

import { site } from "@/constant/site";
import Heading from "@/components/Heading";
import Modal from "@/components/modals/Modal";
import SocialLogin from "@/components/modals/SocialLogin";
import Input from "@/components/inputs/Input";
import useLoginModal from "@/hook/useLoginModal";
import useRegisterModal from "@/hook/useRegisterModal";

const RegisterModal = () => {
  const { isOpen, onClose } = useRegisterModal();
  const { onOpen: onLoginOpen } = useLoginModal();
  const [isLoading, setIsLoading] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FieldValues>({
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  const onSumbit: SubmitHandler<FieldValues> = async (data) => {
    setIsLoading(true);
    try {
      await axios.post("/api/register", data);
      toast.success("Account created. Please log in.");
      onClose();
      onLoginOpen();
    } catch (error: any) {
      toast.error(error.response?.data?.error ?? error.message);
    }
    setIsLoading(false);
  };

  const switchModal = useCallback(() => {
    onClose();
    onLoginOpen();
  }, [onLoginOpen, onClose]);

  const bodyContent = (
    <div className="flex flex-col gap-4">
      <Heading title={`Welcome to ${site.name}`} subtitle="Create your account to book and host." />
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
        id="name"
        label="Name"
        autoComplete="name"
        disabled={isLoading}
        errors={errors}
        required
        register={register}
      />
      <Input
        id="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        disabled={isLoading}
        errors={errors}
        required
        register={register}
      />
    </div>
  );

  const footerContent = (
    <SocialLogin
      question="Already have an account?"
      actionLabel="Log in"
      onAction={switchModal}
    />
  );

  return (
    <Modal
      disabled={isLoading}
      isOpen={isOpen}
      title="Sign up"
      actionLabel="Continue"
      onClose={onClose}
      onSubmit={handleSubmit(onSumbit)}
      body={bodyContent}
      footer={footerContent}
    />
  );
};

export default RegisterModal;
