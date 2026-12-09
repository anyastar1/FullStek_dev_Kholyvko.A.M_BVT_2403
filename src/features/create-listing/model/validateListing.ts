import { validateListingDetails, type ListingFormValues } from "@/entities/pet";
import type { FormErrors } from "@/shared/lib/useForm";
export function validateListing(values: ListingFormValues): FormErrors<ListingFormValues> {
  return {
    ...validateListingDetails(values),
    photo: values.photo ? undefined : "Добавьте фотографию — по ней животное смогут узнать",
  };
}
