import {
  TbAirConditioning,
  TbAlarmSmoke,
  TbBabyCarriage,
  TbBarbell,
  TbBath,
  TbBeach,
  TbCampfire,
  TbCoffee,
  TbDeviceLaptop,
  TbDeviceTv,
  TbDroplet,
  TbElevator,
  TbFireExtinguisher,
  TbFirstAidKit,
  TbFlame,
  TbFridge,
  TbGrill,
  TbHanger,
  TbIroning,
  TbKey,
  TbParking,
  TbPlug,
  TbPool,
  TbSunrise,
  TbTemperature,
  TbToolsKitchen2,
  TbTrees,
  TbWashMachine,
  TbWheelchair,
  TbWifi,
  TbWind,
} from "react-icons/tb";

export const SAFETY = "Safety";

export const AmenityGroups = [
  {
    title: "Essentials",
    items: [
      { label: "Wifi", icon: TbWifi },
      { label: "Air conditioning", icon: TbAirConditioning },
      { label: "Heating", icon: TbTemperature },
      { label: "Hot water", icon: TbDroplet },
      { label: "Washing machine", icon: TbWashMachine },
      { label: "Iron", icon: TbIroning },
      { label: "Wardrobe", icon: TbHanger },
      { label: "Hair dryer", icon: TbWind },
      { label: "TV", icon: TbDeviceTv },
      { label: "Workspace", icon: TbDeviceLaptop },
      { label: "Power backup", icon: TbPlug },
    ],
  },
  {
    title: "Kitchen",
    items: [
      { label: "Kitchen", icon: TbToolsKitchen2 },
      { label: "Fridge", icon: TbFridge },
      { label: "Tea and coffee", icon: TbCoffee },
    ],
  },
  {
    title: "Outdoors and leisure",
    items: [
      { label: "Pool", icon: TbPool },
      { label: "Hot tub", icon: TbBath },
      { label: "Garden", icon: TbTrees },
      { label: "Balcony or terrace", icon: TbSunrise },
      { label: "Beach access", icon: TbBeach },
      { label: "Barbecue", icon: TbGrill },
      { label: "Fire pit", icon: TbCampfire },
      { label: "Indoor fireplace", icon: TbFlame },
      { label: "Gym", icon: TbBarbell },
    ],
  },
  {
    title: "Access and parking",
    items: [
      { label: "Free parking", icon: TbParking },
      { label: "Self check-in", icon: TbKey },
      { label: "Lift", icon: TbElevator },
      { label: "Step-free entrance", icon: TbWheelchair },
      { label: "Cot", icon: TbBabyCarriage },
    ],
  },
  {
    title: SAFETY,
    items: [
      { label: "Smoke alarm", icon: TbAlarmSmoke },
      { label: "Fire extinguisher", icon: TbFireExtinguisher },
      { label: "First aid kit", icon: TbFirstAidKit },
    ],
  },
];

export const AmenityList = AmenityGroups.flatMap(({ items }) => items);
