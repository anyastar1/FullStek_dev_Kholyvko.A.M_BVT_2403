import { request } from "@/shared/api/http";
import { resolveMediaUrl } from "@/shared/api/media";
import type { PetSpecies } from "@/entities/pet";
import type { MyPet, NewMyPet } from "../model/types";

interface PetDto {
  id: number;
  name: string;
  species: PetSpecies;
  breed: string | null;
  color: string | null;
  photos: { id: number; url: string }[];
}

function toMyPet(dto: PetDto): MyPet {
  return {
    id: String(dto.id),
    name: dto.name,
    species: dto.species,
    breed: dto.breed ?? "",
    color: dto.color ?? "",
    photos: dto.photos.map((photo) => ({ id: photo.id, url: resolveMediaUrl(photo.url) })),
  };
}

export async function fetchMyPets(userId: string): Promise<MyPet[]> {
  const items = await request<PetDto[]>(`/users/${userId}/pets`);
  return items.map(toMyPet);
}

async function uploadPhoto(petId: string | number, photo: File): Promise<void> {
  const form = new FormData();
  form.append("file", photo);
  await request(`/pets/${petId}/photos`, { method: "POST", body: form });
}
export async function addMyPet(userId: string, input: NewMyPet, photo: File | null): Promise<void> {
  const created = await request<PetDto>(`/users/${userId}/pets`, {
    method: "POST",
    body: {
      name: input.name.trim(),
      species: input.species,
      breed: input.breed.trim() || null,
      color: input.color.trim() || null,
    },
  });
  if (photo) {
    try {
      await uploadPhoto(created.id, photo);
    } catch (error) {
      await request<void>(`/pets/${created.id}`, { method: "DELETE" }).catch(() => undefined);
      throw error;
    }
  }
}

export async function addMyPetPhoto(petId: string, photo: File): Promise<void> {
  await uploadPhoto(petId, photo);
}

export async function deleteMyPet(petId: string): Promise<void> {
  await request<void>(`/pets/${petId}`, { method: "DELETE" });
}
