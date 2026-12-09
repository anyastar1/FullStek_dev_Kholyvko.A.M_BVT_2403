export type PetSpecies = "dog" | "cat" | "other";
export type ListingStatus = "lost" | "found";
export interface Pet {
  id: string;
  authorId: string;
  name: string;
  species: PetSpecies;
  breed: string;
  color: string;
  status: ListingStatus;
  city: string;
  district?: string;
  date: string;
  description: string;
  photoUrl: string;
  contactName: string;
  contactPhone: string;
  isActive: boolean;
  matchScore?: number;
}

export type NewListing = Omit<Pet, "id" | "authorId" | "matchScore" | "photoUrl" | "isActive">;

export const speciesLabel: Record<PetSpecies, string> = {
  dog: "Собака",
  cat: "Кошка",
  other: "Другое животное",
};

export const statusLabel: Record<ListingStatus, string> = {
  lost: "Потерян",
  found: "Найден",
};

export function describePet(pet: Pick<Pet, "species" | "breed" | "color">): string {
  return [speciesLabel[pet.species], pet.breed || "порода не указана", pet.color].filter(Boolean).join(" · ");
}
