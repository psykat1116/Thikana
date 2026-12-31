import {
  FiBookOpen,
  FiBriefcase,
  FiHeart,
  FiMapPin,
  FiStar,
} from "react-icons/fi";

export const MAX_ABOUT = 500;
export const MAX_FACT = 60;
export const MAX_CO_HOSTS = 5;

// Short facts a host can share. "label" is used in the form and on the listing
export const ProfileFacts = [
  { name: "work", label: "My work", icon: FiBriefcase },
  { name: "livesIn", label: "Where I live", icon: FiMapPin },
  { name: "school", label: "Where I studied", icon: FiBookOpen },
  { name: "hobby", label: "What I love doing", icon: FiHeart },
  { name: "funFact", label: "Fun fact", icon: FiStar },
] as const;

export const Languages = [
  "English",
  "Hindi",
  "Bengali",
  "Marathi",
  "Telugu",
  "Tamil",
  "Gujarati",
  "Urdu",
  "Kannada",
  "Odia",
  "Malayalam",
  "Punjabi",
  "Assamese",
  "Nepali",
  "Arabic",
  "Chinese",
  "French",
  "German",
  "Italian",
  "Japanese",
  "Korean",
  "Portuguese",
  "Russian",
  "Spanish",
];
