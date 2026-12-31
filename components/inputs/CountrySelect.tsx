"use client";
import Image from "next/image";
import Select from "react-select";

import useCountries from "@/hook/useCountries";
import { CountrySelectValue } from "@/types/Country";

interface CountrySelectProps {
  value?: CountrySelectValue | null;
  placeholder?: string;
  onChange: (value: CountrySelectValue | null) => void;
}

const CountrySelect: React.FC<CountrySelectProps> = ({
  value,
  placeholder = "Search countries",
  onChange,
}) => {
  const { getAll } = useCountries();
  return (
    <Select
      instanceId="country-select"
      aria-label="Country"
      placeholder={placeholder}
      isClearable
      options={getAll()}
      value={value ?? null}
      onChange={(value) => onChange(value as CountrySelectValue | null)}
      formatOptionLabel={(option) => (
        <div className="flex items-center gap-3">
          <Image
            src={`https://flagsapi.com/${option.value}/flat/32.png`}
            alt=""
            height={20}
            width={20}
          />
          <div>
            {option.label}
            <span className="ml-2 text-muted">{option.region}</span>
          </div>
        </div>
      )}
      styles={{
        control: (base) => ({ ...base, padding: 8 }),
        menu: (base) => ({ ...base, zIndex: 20 }),
      }}
      theme={(theme) => ({
        ...theme,
        borderRadius: 12,
        colors: {
          ...theme.colors,
          primary: "#222222",
          primary25: "#f7f7f7",
          primary50: "#ebebeb",
        },
      })}
    />
  );
};

export default CountrySelect;
