"use client";
import { AmenityGroups } from "@/constant/amenities";
import ChipSelect from "@/components/inputs/ChipSelect";

interface AmenitiesInputProps {
  value: string[];
  onChange: (value: string[]) => void;
}

const AmenitiesInput: React.FC<AmenitiesInputProps> = ({ value, onChange }) => (
  <div className="flex flex-col gap-6">
    {AmenityGroups.map(({ title, items }) => (
      <ChipSelect
        key={title}
        title={title}
        items={items}
        value={value}
        onChange={onChange}
      />
    ))}
  </div>
);

export default AmenitiesInput;
