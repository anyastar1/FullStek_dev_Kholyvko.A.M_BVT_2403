import { useEffect, useState } from "react";
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField } from "@mui/material";
import type { PetSpecies } from "@/entities/pet";
import { useForm, type FormErrors } from "@/shared/lib/useForm";
import { maxLength, required, firstError } from "@/shared/lib/validators";
import { PhotoDropzone } from "@/shared/ui/PhotoDropzone";
import { SubmitButton } from "@/shared/ui/SubmitButton";
import { addMyPet } from "../api/myPetsApi";

interface AddPetValues {
  name: string;
  species: PetSpecies;
  breed: string;
  color: string;
}

const emptyPet: AddPetValues = { name: "", species: "dog", breed: "", color: "" };

function validatePet(values: AddPetValues): FormErrors<AddPetValues> {
  return {
    name: firstError(required(values.name, "Укажите кличку"), maxLength(values.name, 100, "Не длиннее 100 символов")),
    breed: maxLength(values.breed, 100, "Не длиннее 100 символов"),
    color: maxLength(values.color, 100, "Не длиннее 100 символов"),
  };
}

interface AddPetDialogProps {
  open: boolean;
  userId: string;
  onClose: () => void;
  onAdded: () => void;
}

const FORM_ID = "add-pet-form";

/** Добавление питомца в профиль: данные и (по желанию) первое фото. */
export function AddPetDialog({ open, userId, onClose, onAdded }: AddPetDialogProps) {
  const { values, field, setValue, handleSubmit, reset } = useForm(emptyPet, validatePet);
  const [photo, setPhoto] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      reset(emptyPet);
      setPhoto(null);
      setServerError(null);
    }
  }, [open, reset]);

  const submit = handleSubmit(async (form) => {
    setSaving(true);
    setServerError(null);
    try {
      await addMyPet(userId, form, photo);
      onAdded();
    } catch (error) {
      setServerError(error instanceof Error ? error.message : "Не удалось добавить питомца");
    } finally {
      setSaving(false);
    }
  });

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="xs" aria-labelledby="add-pet-title">
      <DialogTitle id="add-pet-title">Новый питомец</DialogTitle>
      <DialogContent>
        <Box component="form" id={FORM_ID} noValidate onSubmit={submit} sx={{ pt: 1 }}>
          <Stack gap={2.5}>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            <PhotoDropzone file={photo} onChange={setPhoto} previewHeight={180} />
            <TextField fullWidth label="Кличка" {...field("name")} />
            <TextField
              select
              fullWidth
              label="Вид животного"
              value={values.species}
              onChange={(event) => setValue("species", event.target.value as PetSpecies)}
            >
              <MenuItem value="dog">Собака</MenuItem>
              <MenuItem value="cat">Кошка</MenuItem>
              <MenuItem value="other">Другое</MenuItem>
            </TextField>
            <TextField fullWidth label="Порода (необязательно)" {...field("breed")} />
            <TextField fullWidth label="Окрас (необязательно)" {...field("color")} />
          </Stack>
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={saving}>
          Отмена
        </Button>
        <SubmitButton form={FORM_ID} size="medium" loading={saving}>
          {saving ? "Сохраняем…" : "Добавить"}
        </SubmitButton>
      </DialogActions>
    </Dialog>
  );
}
