import { IconBarbell, IconBeach, IconBike, IconBook2, IconCamera, IconCandle, IconCar, IconCat, IconCoffee, IconCricket, IconDeviceGamepad2, IconDog, IconGuitarPick, IconMicrophone2, IconMountain, IconMovie, IconPalette, IconPlant2, IconSoup, IconTelescope, IconToolsKitchen2, IconTrain, IconVinyl, IconYoga, type Icon } from "@tabler/icons-react";
import type { CSSProperties } from "react";
import { interestById, type InterestId } from "@/lib/content";

const ICONS: Record<InterestId, Icon> = {
  songs: IconVinyl, guitar: IconGuitarPick, singing: IconMicrophone2, movies: IconMovie, gaming: IconDeviceGamepad2, photos: IconCamera,
  chai: IconCoffee, street: IconSoup, cooking: IconToolsKitchen2, plants: IconPlant2, cats: IconCat, dogs: IconDog,
  drives: IconCar, mountains: IconMountain, beach: IconBeach, trains: IconTrain, cycling: IconBike, stars: IconTelescope,
  books: IconBook2, painting: IconPalette, cricket: IconCricket, yoga: IconYoga, gym: IconBarbell, festivals: IconCandle,
};

/** An interest's icon on its own colour. `plain` is the icon alone. */
export function InterestIcon({ id, plain }: { id: InterestId; plain?: boolean }) {
  const Pic = ICONS[id];
  if (plain) return <Pic size={16} stroke={2} aria-hidden="true" />;
  return <span className="icon-tile" style={{ "--base": interestById.get(id)!.color } as CSSProperties} aria-hidden="true"><Pic size={26} stroke={1.8} /></span>;
}
