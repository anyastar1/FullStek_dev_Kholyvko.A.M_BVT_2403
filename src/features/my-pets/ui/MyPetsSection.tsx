import { useRef, useState, type ChangeEvent } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  CardMedia,
  Grid,
  Skeleton,
  Snackbar,
  Stack,
  Typography,
} from "@mui/material";
import AddPhotoAlternateOutlinedIcon from "@mui/icons-material/AddPhotoAlternateOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import PetsIcon from "@mui/icons-material/Pets";
import { describePet } from "@/entities/pet";
import { useAsync } from "@/shared/lib/useAsync";
import { validateImageFile } from "@/shared/lib/image";
import { AsyncBoundary } from "@/shared/ui/AsyncBoundary";
import { EmptyState } from "@/shared/ui/StateViews";
import { addMyPetPhoto, deleteMyPet, fetchMyPets } from "../api/myPetsApi";
import type { MyPet } from "../model/types";
import { AddPetDialog } from "./AddPetDialog";

function MyPetCard({ pet, onChanged, onError }: { pet: MyPet; onChanged: (text: string) => void; onError: (text: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const cover = pet.photos[0]?.url;

  async function handlePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const problem = validateImageFile(file);
    if (problem) return onError(problem);
    setBusy(true);
    try {
      await addMyPetPhoto(pet.id, file);
      onChanged(`Фото добавлено: ${pet.name}`);
    } catch (error) {
      onError(error instanceof Error ? error.message : "Не удалось загрузить фото");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    setBusy(true);
    try {
      await deleteMyPet(pet.id);
      onChanged(`Питомец «${pet.name}» удалён`);
    } catch (error) {
      onError(error instanceof Error ? error.message : "Не удалось удалить питомца");
      setBusy(false);
    }
  }

  return (
    <Card sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {cover ? (
        <CardMedia component="img" height="160" image={cover} alt={pet.name} />
      ) : (
        <Box sx={{ height: 160, display: "flex", alignItems: "center", justifyContent: "center", bgcolor: "#F1ECE0" }}>
          <PetsIcon color="disabled" fontSize="large" />
        </Box>
      )}
      <CardContent sx={{ flexGrow: 1 }}>
        <Typography variant="h6" component="h3" sx={{ fontSize: "1.1rem" }}>
          {pet.name}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {describePet(pet)}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Фото: {pet.photos.length}
        </Typography>
      </CardContent>
      <CardActions sx={{ px: 2, pb: 2 }}>
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handlePhoto} aria-label={`Добавить фото: ${pet.name}`} />
        <Button size="small" startIcon={<AddPhotoAlternateOutlinedIcon />} disabled={busy} onClick={() => inputRef.current?.click()}>
          Фото
        </Button>
        <Button size="small" color="error" startIcon={<DeleteOutlineIcon />} disabled={busy} onClick={handleDelete}>
          Удалить
        </Button>
      </CardActions>
    </Card>
  );
}

/** Блок «Мои питомцы» в личном кабинете: список, добавление, загрузка фото, удаление. */
export function MyPetsSection({ userId }: { userId: string }) {
  const pets = useAsync(() => fetchMyPets(userId), [userId]);
  const [addOpen, setAddOpen] = useState(false);
  const [notice, setNotice] = useState<{ text: string; severity: "success" | "error" } | null>(null);

  const changed = (text: string) => {
    setNotice({ text, severity: "success" });
    pets.reload();
  };

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mb: 3 }}>
        <Typography variant="h2" sx={{ fontSize: { xs: "1.5rem", md: "1.8rem" } }}>
          Мои питомцы
        </Typography>
        <Button variant="outlined" onClick={() => setAddOpen(true)}>
          Добавить питомца
        </Button>
      </Stack>

      <AsyncBoundary
        data={pets.data}
        loading={pets.loading}
        error={pets.error}
        onRetry={pets.reload}
        skeleton={<Skeleton variant="rectangular" height={240} sx={{ borderRadius: 3 }} />}
        isEmpty={(items) => items.length === 0}
        empty={
          <EmptyState
            title="Питомцев пока нет"
            text="Добавьте питомца с фотографией: если он потеряется, объявление создать будет проще."
          />
        }
      >
        {(items) => (
          <Grid container spacing={3}>
            {items.map((pet) => (
              <Grid item xs={12} sm={6} key={pet.id}>
                <MyPetCard pet={pet} onChanged={changed} onError={(text) => setNotice({ text, severity: "error" })} />
              </Grid>
            ))}
          </Grid>
        )}
      </AsyncBoundary>

      <AddPetDialog
        open={addOpen}
        userId={userId}
        onClose={() => setAddOpen(false)}
        onAdded={() => {
          setAddOpen(false);
          changed("Питомец добавлен");
        }}
      />

      {notice && (
        <Snackbar open autoHideDuration={4000} onClose={() => setNotice(null)}>
          <Alert severity={notice.severity} onClose={() => setNotice(null)} variant="filled">
            {notice.text}
          </Alert>
        </Snackbar>
      )}
    </Box>
  );
}
