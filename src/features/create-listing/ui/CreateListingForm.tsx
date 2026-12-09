import { useState } from "react";
import { Alert, Box, Collapse, Stack } from "@mui/material";
import { useNavigate } from "react-router-dom";
import {
  createPet,
  emptyListingForm,
  formValuesToListing,
  ListingFormFields,
  ListingStatusRadio,
  type ListingStatus,
} from "@/entities/pet";
import { useAuth } from "@/entities/user";
import { useForm } from "@/shared/lib/useForm";
import { PhotoDropzone } from "@/shared/ui/PhotoDropzone";
import { SubmitButton } from "@/shared/ui/SubmitButton";
import { validateListing } from "../model/validateListing";

const statusHints: Record<ListingStatus, string> = {
  lost: "Укажите район, где видели животное в последний раз, и приметы: ошейник, шрамы, особенности поведения.",
  found: "Укажите район, где нашли животное, и приметы. Точный адрес своего дома публиковать не нужно.",
};
export function CreateListingForm() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { values, errors, field, setValue, touch, handleSubmit } = useForm(
    { ...emptyListingForm, contactName: user?.name ?? "", contactPhone: user?.phone ?? "" },
    validateListing,
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const submit = handleSubmit(async (form) => {
    if (!form.photo) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const pet = await createPet(formValuesToListing(form), form.photo);
      navigate(`/pets/${pet.id}`, { state: { created: true } });
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Не удалось сохранить объявление. Попробуйте ещё раз.");
      setSubmitting(false);
    }
  });

  return (
    <Box component="form" noValidate onSubmit={submit}>
      <Stack gap={3}>
        <ListingStatusRadio value={values.status} onChange={(status) => setValue("status", status)} />

        <Collapse key={values.status} in appear>
          <Alert severity="info" variant="outlined">
            {statusHints[values.status]}
          </Alert>
        </Collapse>

        <PhotoDropzone
          file={values.photo}
          error={errors.photo}
          onChange={(file) => {
            setValue("photo", file);
            touch("photo");
          }}
        />

        <ListingFormFields values={values} field={field} setValue={setValue} />

        {submitError && <Alert severity="error">{submitError}</Alert>}

        <SubmitButton loading={submitting}>{submitting ? "Публикуем…" : "Опубликовать объявление"}</SubmitButton>
      </Stack>
    </Box>
  );
}
