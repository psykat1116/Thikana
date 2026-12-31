"use client";
import axios from "axios";
import Link from "next/link";
import { useState } from "react";
import toast from "react-hot-toast";
import { Listing } from "@/types/Listing";
import { useRouter } from "next/navigation";
import { Controller, FieldValues, useForm, useWatch } from "react-hook-form";

import { photosOf } from "@/libs/photos";
import Button from "@/components/Button";
import Heading from "@/components/Heading";
import Container from "@/components/Container";
import useCountries from "@/hook/useCountries";
import Input from "@/components/inputs/Input";
import Counter from "@/components/inputs/Counter";
import { CategorieList } from "@/constant/CategorieList";
import ImageUpload from "@/components/inputs/ImageUpload";
import AmenitiesInput from "@/components/inputs/AmenitiesInput";
import HouseRulesInput from "@/components/inputs/HouseRulesInput";
import CategoryInput from "@/components/inputs/CategoryInput";
import PricesInput from "@/components/inputs/PricesInput";
import LocationPicker from "@/components/inputs/LocationPicker";
import CountrySelect from "@/components/inputs/CountrySelect";

const COUNTERS = [
  ["guestCount", "Guests", "How many guests do you allow?"],
  ["roomCount", "Rooms", "How many rooms do you have?"],
  ["beds", "Beds", "How many beds are there?"],
  ["bathroomCount", "Bathrooms", "How many bathrooms do you have?"],
] as const;

const Section = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <section className="flex flex-col gap-5 py-8">
    <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
    {children}
  </section>
);

interface EditListingClientProps {
  listing: Listing;
  pin: number[];
}

const EditListingClient: React.FC<EditListingClientProps> = ({
  listing,
  pin,
}) => {
  const router = useRouter();
  const { getByValue } = useCountries();
  const [isLoading, setIsLoading] = useState(false);
  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<FieldValues>({
    defaultValues: {
      images: photosOf(listing),
      title: listing.title,
      description: listing.description,
      category: listing.category,
      locationValue: listing.locationValue,
      guestCount: listing.guestCount,
      roomCount: listing.roomCount,
      bathroomCount: listing.bathroomCount,
      beds: listing.beds ?? 0,
      city: listing.city ?? "",
      pin,
      neighbourhood: listing.neighbourhood ?? "",
      amenities: listing.amenities,
      checkInTime: listing.checkInTime ?? "",
      checkOutTime: listing.checkOutTime ?? "",
      petsAllowed: String(listing.petsAllowed ?? ""),
      smokingAllowed: String(listing.smokingAllowed ?? ""),
      partiesAllowed: String(listing.partiesAllowed ?? ""),
      price: listing.price,
      weekendPrice: listing.weekendPrice ?? "",
      cleaningFee: listing.cleaningFee ?? "",
      fees: listing.fees.map((fee) => ({
        ...fee,
        perNight: String(fee.perNight),
      })),
      discounts: listing.discounts,
    },
  });

  const locationValue = useWatch({ control, name: "locationValue" });

  const onSubmit = async (data: FieldValues) => {
    setIsLoading(true);
    try {
      await axios.patch(`/api/listing/${listing.id}`, data);
      toast.success("Listing updated");
      router.push("/properties");
      router.refresh();
    } catch (error: any) {
      toast.error(error.response?.data?.error ?? error.message);
      setIsLoading(false);
    }
  };

  return (
    <Container>
      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="mx-auto max-w-[720px] pt-10"
      >
        <Heading as="h1" title="Edit listing" subtitle={listing.title} />
        <div className="divide-y divide-line">
          <Section title="Photos">
            <Controller
              name="images"
              control={control}
              render={({ field }) => (
                <ImageUpload value={field.value} onChange={field.onChange} />
              )}
            />
          </Section>
          <Section title="Title and description">
            <Input
              id="title"
              label="Title"
              disabled={isLoading}
              register={register}
              errors={errors}
              required
            />
            <Input
              id="description"
              label="Description"
              multiline
              disabled={isLoading}
              register={register}
              errors={errors}
              required
            />
          </Section>
          <Section title="Prices">
            <PricesInput
              control={control}
              register={register}
              errors={errors}
              disabled={isLoading}
            />
            <p className="text-sm text-muted">
              Bookings that are already made keep their price.
            </p>
          </Section>
          <Section title="Basics">
            {COUNTERS.map(([name, title, subtitle]) => (
              <Controller
                key={name}
                name={name}
                control={control}
                render={({ field }) => (
                  <Counter
                    title={title}
                    subtitle={subtitle}
                    min={name === "beds" ? 0 : 1}
                    emptyLabel="–"
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            ))}
          </Section>
          <Section title="Amenities">
            <Controller
              name="amenities"
              control={control}
              render={({ field }) => (
                <AmenitiesInput value={field.value} onChange={field.onChange} />
              )}
            />
          </Section>
          <Section title="House rules">
            <HouseRulesInput register={register} disabled={isLoading} />
          </Section>
          <Section title="Location">
            <Controller
              name="locationValue"
              control={control}
              render={({ field }) => (
                <CountrySelect
                  value={getByValue(field.value)}
                  onChange={(country) => {
                    field.onChange(country?.value ?? "");
                    // A pin in the old country would be wrong
                    if (country?.value !== field.value) setValue("pin", []);
                  }}
                />
              )}
            />
            <Input
              id="city"
              label="City or area (optional)"
              disabled={isLoading}
              register={register}
              errors={errors}
            />
            <Controller
              name="pin"
              control={control}
              render={({ field }) => (
                <LocationPicker
                  key={locationValue}
                  country={getByValue(locationValue)?.latlng}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
            <Input
              id="neighbourhood"
              label="About the neighbourhood (optional)"
              multiline
              disabled={isLoading}
              register={register}
              errors={errors}
            />
          </Section>
          <Section title="Category">
            <Controller
              name="category"
              control={control}
              render={({ field }) => (
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                  {CategorieList.map(({ label, icon }) => (
                    <CategoryInput
                      key={label}
                      label={label}
                      icon={icon}
                      selected={field.value === label}
                      onClick={field.onChange}
                    />
                  ))}
                </div>
              )}
            />
          </Section>
        </div>
        <div className="flex items-center justify-between gap-6 border-t border-line py-6">
          <Link href="/properties" className="font-medium underline">
            Cancel
          </Link>
          <div className="w-48">
            <Button type="submit" label="Save changes" disabled={isLoading} />
          </div>
        </div>
      </form>
    </Container>
  );
};

export default EditListingClient;
