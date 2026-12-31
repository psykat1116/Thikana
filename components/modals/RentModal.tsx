"use client";
import axios from "axios";
import toast from "react-hot-toast";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FieldValues, SubmitHandler, useForm } from "react-hook-form";

import Heading from "@/components/Heading";
import Input from "@/components/inputs/Input";
import Modal from "@/components/modals/Modal";
import useRentModal from "@/hook/useRentModal";
import Counter from "@/components/inputs/Counter";
import { CategorieList } from "@/constant/CategorieList";
import ImageUpload from "@/components/inputs/ImageUpload";
import AmenitiesInput from "@/components/inputs/AmenitiesInput";
import HouseRulesInput from "@/components/inputs/HouseRulesInput";
import CategoryInput from "@/components/inputs/CategoryInput";
import PricesInput from "@/components/inputs/PricesInput";
import LocationPicker from "@/components/inputs/LocationPicker";
import CountrySelect from "@/components/inputs/CountrySelect";

enum STEPS {
  CATEGORY = 0,
  LOCATION = 1,
  INFO = 2,
  AMENITIES = 3,
  IMAGES = 4,
  DESCRIPTION = 5,
  RULES = 6,
  PRICE = 7,
}

const RentModal = () => {
  const router = useRouter();
  const { isOpen, onClose } = useRentModal();
  const [step, setStep] = useState(STEPS.CATEGORY);
  const [isForward, setIsForward] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
    reset,
  } = useForm<FieldValues>({
    defaultValues: {
      category: "",
      location: null,
      guestCount: 1,
      roomCount: 1,
      bathroomCount: 1,
      beds: 1,
      city: "",
      pin: [],
      neighbourhood: "",
      amenities: [],
      checkInTime: "",
      checkOutTime: "",
      petsAllowed: "",
      smokingAllowed: "",
      partiesAllowed: "",
      images: [],
      price: "",
      weekendPrice: "",
      cleaningFee: "",
      fees: [],
      discounts: [],
      title: "",
      description: "",
    },
  });

  const category = watch("category");
  const location = watch("location");
  const guestCount = watch("guestCount");
  const roomCount = watch("roomCount");
  const bathroomCount = watch("bathroomCount");
  const beds = watch("beds");
  const pin = watch("pin");
  const amenities = watch("amenities");
  const images = watch("images");

  let missing = "";
  if (step === STEPS.CATEGORY && !category) missing = "Pick a category first";
  if (step === STEPS.LOCATION && !location) missing = "Pick a country first";
  if (step === STEPS.IMAGES && !images.length) missing = "Add at least one photo";

  const setCustomeValue = (name: string, value: any) => {
    setValue(name, value, {
      shouldValidate: true,
      shouldDirty: true,
      shouldTouch: true,
    });
  };

  const onBack = () => {
    setIsForward(false);
    setStep((value) => value - 1);
  };

  const onNext = () => {
    setIsForward(true);
    setStep((value) => value + 1);
  };

  const onSubmit: SubmitHandler<FieldValues> = async (data) => {
    if (missing) {
      toast.error(missing, { id: "missing" });
      return;
    }
    if (step !== STEPS.PRICE) {
      onNext();
      return;
    }
    setIsLoading(true);
    axios
      .post("/api/listing", { ...data, locationValue: data.location?.value })
      .then(() => {
        toast.success("Listing created");
        router.refresh();
        reset();
        setStep(STEPS.CATEGORY);
        onClose();
      })
      .catch((error) => toast.error(error.response?.data?.error ?? error.message))
      .finally(() => setIsLoading(false));
  };

  const actionLabel = useMemo(() => {
    if (step === STEPS.PRICE) {
      return "Create";
    }
    return "Next";
  }, [step]);

  const secondaryActionLabel = useMemo(() => {
    if (step === STEPS.CATEGORY) {
      return undefined;
    }
    return "Back";
  }, [step]);

  let bodyContent = (
    <div className="flex flex-col gap-8">
      <Heading
        title="Which of these best describes your place?"
        subtitle="Pick a category"
      />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {CategorieList.map((item) => {
          return (
            <div key={item.label} className="col-span-1">
              <CategoryInput
                onClick={(category) => setCustomeValue("category", category)}
                selected={category === item.label}
                label={item.label}
                icon={item.icon}
              />
            </div>
          );
        })}
      </div>
    </div>
  );

  if (step === STEPS.LOCATION) {
    bodyContent = (
      <div className="flex flex-col gap-8">
        <Heading
          title="Where's your place located?"
          subtitle="Help guests find your place."
        />
        <CountrySelect
          value={location}
          onChange={(value) => {
            setCustomeValue("location", value);
            // A pin in the old country would be wrong
            if (value?.value !== location?.value) setCustomeValue("pin", []);
          }}
        />
        <Input
          id="city"
          label="City or area (optional)"
          disabled={isLoading}
          register={register}
          errors={errors}
        />
        {location && (
          <LocationPicker
            key={location.value}
            country={location.latlng}
            value={pin}
            onChange={(value) => setCustomeValue("pin", value)}
          />
        )}
      </div>
    );
  }

  if (step === STEPS.INFO) {
    bodyContent = (
      <div className="flex flex-col gap-8">
        <Heading
          title="Share some basics about your place"
          subtitle="How much space do you have?"
        />
        <Counter
          title="Guests"
          subtitle="How many guests do you allow?"
          value={guestCount}
          onChange={(value) => setCustomeValue("guestCount", value)}
        />
        <hr />
        <Counter
          title="Rooms"
          subtitle="How many rooms do you have?"
          value={roomCount}
          onChange={(value) => setCustomeValue("roomCount", value)}
        />
        <hr />
        <Counter
          title="Beds"
          subtitle="How many beds are there?"
          value={beds}
          onChange={(value) => setCustomeValue("beds", value)}
        />
        <hr />
        <Counter
          title="Bathrooms"
          subtitle="How many bathrooms do you have?"
          value={bathroomCount}
          onChange={(value) => setCustomeValue("bathroomCount", value)}
        />
      </div>
    );
  }

  if (step === STEPS.AMENITIES) {
    bodyContent = (
      <div className="flex flex-col gap-8">
        <Heading
          title="What does your place offer?"
          subtitle="Choose everything guests can use. You can change this later."
        />
        <AmenitiesInput
          value={amenities}
          onChange={(value) => setCustomeValue("amenities", value)}
        />
      </div>
    );
  }

  if (step === STEPS.RULES) {
    bodyContent = (
      <div className="flex flex-col gap-8">
        <Heading
          title="What are your house rules?"
          subtitle="All optional, but guests like to know."
        />
        <HouseRulesInput register={register} disabled={isLoading} />
      </div>
    );
  }

  if (step === STEPS.IMAGES) {
    bodyContent = (
      <div className="flex flex-col gap-8">
        <Heading
          title="Add photos of your place"
          subtitle="Up to 10. The first one is the cover."
        />
        <ImageUpload
          onChange={(value) => setCustomeValue("images", value)}
          value={images}
        />
      </div>
    );
  }

  if (step === STEPS.DESCRIPTION) {
    bodyContent = (
      <div className="flex flex-col gap-8">
        <Heading
          title="How would you describe your place?"
          subtitle="Short and sweet works best."
        />
        <Input
          id="title"
          label="Title"
          disabled={isLoading}
          register={register}
          errors={errors}
          required
        />
        <hr />
        <Input
          id="description"
          label="Description"
          multiline
          disabled={isLoading}
          register={register}
          errors={errors}
          required
        />
        <hr />
        <Input
          id="neighbourhood"
          label="About the neighbourhood (optional)"
          multiline
          disabled={isLoading}
          register={register}
          errors={errors}
        />
      </div>
    );
  }

  if (step === STEPS.PRICE) {
    bodyContent = (
      <div className="flex flex-col gap-8">
        <Heading
          title="How much do you want to charge?"
          subtitle="Only the price per night is needed. You can change everything later."
        />
        <PricesInput
          control={control}
          register={register}
          errors={errors}
          disabled={isLoading}
        />
      </div>
    );
  }

  return (
    <Modal
      isOpen={isOpen}
      title="Create a listing"
      onClose={onClose}
      onSubmit={handleSubmit(onSubmit)}
      progress={(step + 1) / (STEPS.PRICE + 1)}
      disabled={isLoading}
      actionLabel={actionLabel}
      secondaryLabel={secondaryActionLabel}
      secondaryAction={step === STEPS.CATEGORY ? undefined : onBack}
      body={
        <div
          key={step}
          className={`animate-step ${isForward ? "" : "[--from:-24px]"}`}
        >
          {bodyContent}
        </div>
      }
    />
  );
};

export default RentModal;
