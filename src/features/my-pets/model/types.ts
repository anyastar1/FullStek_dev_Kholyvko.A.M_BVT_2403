import type { PetSpecies } from "@/entities/pet";

export interface PetPhoto {
  id: number;
  url: string;
}

/** Питомец из личного профиля (не объявление): у него могут быть несколько фото. */
export interface MyPet {
  id: string;
  name: string;
  species: PetSpecies;
  breed: string;
  color: string;
  photos: PetPhoto[];
}

export interface NewMyPet {
  name: string;
  species: PetSpecies;
  breed: string;
  color: string;
}
