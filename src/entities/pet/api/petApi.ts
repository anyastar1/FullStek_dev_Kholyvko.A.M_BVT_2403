import { ApiError, request } from "@/shared/api/http";
import { resolveMediaUrl } from "@/shared/api/media";
import { getDemoMode } from "@/shared/lib/demoMode";
import type { NewListing, Pet, PetSpecies } from "../model/types";

/**
 * Запросы к backend (FastAPI): объявления «потерян / найден».
 * Формат backend (snake_case, null вместо пустых полей) приводится к модели интерфейса здесь,
 * поэтому остальной код frontend о формате ответов не знает.
 */

interface ListingDto {
  id: number;
  author_id: number;
  status: Pet["status"];
  species: PetSpecies;
  name: string;
  breed: string | null;
  color: string | null;
  city: string;
  district: string | null;
  event_date: string;
  description: string;
  photo_url: string | null;
  contact_name: string;
  contact_phone: string;
  is_active: boolean;
}

interface ListingMatchDto extends ListingDto {
  match_score: number;
}

export function toPet(dto: ListingDto | ListingMatchDto): Pet {
  return {
    id: String(dto.id),
    authorId: String(dto.author_id),
    name: dto.name,
    species: dto.species,
    breed: dto.breed ?? "",
    color: dto.color ?? "",
    status: dto.status,
    city: dto.city,
    district: dto.district ?? undefined,
    date: dto.event_date,
    description: dto.description,
    photoUrl: resolveMediaUrl(dto.photo_url),
    contactName: dto.contact_name,
    contactPhone: dto.contact_phone,
    isActive: dto.is_active,
    matchScore: "match_score" in dto ? dto.match_score : undefined,
  };
}

function toBody(input: NewListing) {
  return {
    status: input.status,
    species: input.species,
    name: input.name,
    breed: input.breed || null,
    color: input.color || null,
    city: input.city,
    district: input.district || null,
    event_date: input.date,
    description: input.description,
    contact_name: input.contactName,
    contact_phone: input.contactPhone,
  };
}

function failIfDemoError(): void {
  if (getDemoMode() === "error") {
    throw new ApiError(0, "Не удалось связаться с сервером. Проверьте соединение и повторите попытку.");
  }
}

export async function fetchPets(): Promise<Pet[]> {
  failIfDemoError();
  if (getDemoMode() === "empty") return [];
  const items = await request<ListingDto[]>("/listings?limit=100");
  return items.map(toPet);
}
export async function fetchPet(id: string): Promise<Pet | null> {
  failIfDemoError();
  if (!/^\d+$/.test(id)) return null;
  try {
    return toPet(await request<ListingDto>(`/listings/${id}`));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
export async function fetchPetsByAuthor(authorId: string): Promise<Pet[]> {
  failIfDemoError();
  const items = await request<ListingDto[]>(`/listings?author_id=${authorId}&include_inactive=true&limit=100`);
  return items.map(toPet);
}

async function uploadPhoto(listingId: string | number, photo: File): Promise<ListingDto> {
  const form = new FormData();
  form.append("file", photo);
  return request<ListingDto>(`/listings/${listingId}/photo`, { method: "POST", body: form });
}
export async function createPet(input: NewListing, photo: File): Promise<Pet> {
  const created = await request<ListingDto>("/listings", { method: "POST", body: toBody(input) });
  try {
    return toPet(await uploadPhoto(created.id, photo));
  } catch (error) {
    await request<void>(`/listings/${created.id}`, { method: "DELETE" }).catch(() => undefined);
    throw error;
  }
}

export async function updatePet(id: string, input: NewListing, isActive: boolean): Promise<Pet> {
  const dto = await request<ListingDto>(`/listings/${id}`, {
    method: "PATCH",
    body: { ...toBody(input), is_active: isActive },
  });
  return toPet(dto);
}

export async function deletePet(id: string): Promise<void> {
  await request<void>(`/listings/${id}`, { method: "DELETE" });
}
export async function searchSimilar(file: File, species: PetSpecies): Promise<Pet[]> {
  failIfDemoError();
  if (getDemoMode() === "empty") return [];
  const form = new FormData();
  form.append("file", file);
  form.append("species", species);
  const items = await request<ListingMatchDto[]>("/listings/search", { method: "POST", body: form });
  return items.map(toPet);
}
