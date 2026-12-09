import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Stack,
  Switch,
  Typography,
} from "@mui/material";
import {
  emptyListingForm,
  formValuesToListing,
  ListingFormFields,
  ListingStatusRadio,
  petToFormValues,
  updatePet,
  validateListingDetails,
  type Pet,
} from "@/entities/pet";
import { useForm } from "@/shared/lib/useForm";
import { SubmitButton } from "@/shared/ui/SubmitButton";

interface EditListingDialogProps {
  /** Редактируемое объявление; null — окно закрыто */
  pet: Pet | null;
  onClose: () => void;
  onSaved: (pet: Pet) => void;
}

const FORM_ID = "edit-listing-form";
export function EditListingDialog({ pet, onClose, onSaved }: EditListingDialogProps) {
  const { values, field, setValue, handleSubmit, reset } = useForm(
    pet ? petToFormValues(pet) : emptyListingForm,
    validateListingDetails,
  );
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  useEffect(() => {
    if (pet) {
      reset(petToFormValues(pet));
      setIsActive(pet.isActive);
      setServerError(null);
    }
  }, [pet, reset]);

  const submit = handleSubmit(async (form) => {
    if (!pet) return;
    setSaving(true);
    setServerError(null);
    try {
      onSaved(await updatePet(pet.id, formValuesToListing(form), isActive));
    } catch (error) {
      setServerError(error instanceof Error ? error.message : "Не удалось сохранить изменения");
    } finally {
      setSaving(false);
    }
  });

  return (
    <Dialog open={Boolean(pet)} onClose={saving ? undefined : onClose} fullWidth maxWidth="md" aria-labelledby="edit-listing-title">
      <DialogTitle id="edit-listing-title">Редактировать объявление</DialogTitle>
      <DialogContent>
        <Box component="form" id={FORM_ID} noValidate onSubmit={submit} sx={{ pt: 1 }}>
          <Stack gap={3}>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            <ListingStatusRadio value={values.status} onChange={(status) => setValue("status", status)} />
            <ListingFormFields values={values} field={field} setValue={setValue} />
            <Box>
              <FormControlLabel
                control={<Switch checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />}
                label="Показывать объявление в ленте"
              />
              <Typography variant="caption" color="text.secondary" display="block">
                Выключите, когда питомец нашёлся: объявление останется у вас, но исчезнет из ленты и поиска.
              </Typography>
            </Box>
          </Stack>
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={saving}>
          Отмена
        </Button>
        <SubmitButton form={FORM_ID} size="medium" loading={saving}>
          {saving ? "Сохраняем…" : "Сохранить"}
        </SubmitButton>
      </DialogActions>
    </Dialog>
  );
}
