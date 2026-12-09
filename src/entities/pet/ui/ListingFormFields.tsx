import { FormControl, FormControlLabel, FormLabel, Grid, MenuItem, Radio, RadioGroup, TextField } from "@mui/material";
import type { useForm } from "@/shared/lib/useForm";
import type { ListingFormValues } from "../model/listingForm";
import type { ListingStatus, PetSpecies } from "../model/types";

type FormApi = ReturnType<typeof useForm<ListingFormValues>>;

interface ListingStatusRadioProps {
  value: ListingStatus;
  onChange: (status: ListingStatus) => void;
}

/** Переключатель «потерялся / нашёл». */
export function ListingStatusRadio({ value, onChange }: ListingStatusRadioProps) {
  return (
    <FormControl>
      <FormLabel id="listing-status-label">Что случилось?</FormLabel>
      <RadioGroup
        row
        aria-labelledby="listing-status-label"
        value={value}
        onChange={(event) => onChange(event.target.value as ListingStatus)}
      >
        <FormControlLabel value="lost" control={<Radio />} label="Питомец потерялся" />
        <FormControlLabel value="found" control={<Radio />} label="Я нашёл чужого питомца" />
      </RadioGroup>
    </FormControl>
  );
}

interface ListingFormFieldsProps {
  values: ListingFormValues;
  field: FormApi["field"];
  setValue: FormApi["setValue"];
}

/** Текстовые поля объявления: общие для создания и редактирования, чтобы форма не дублировалась. */
export function ListingFormFields({ values, field, setValue }: ListingFormFieldsProps) {
  return (
    <>
      <Grid container spacing={2}>
        <Grid item xs={12} sm={6}>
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
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField fullWidth label="Кличка" placeholder="Например, Рыжик или «неизвестна»" {...field("name")} />
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField fullWidth label="Порода" {...field("breed")} />
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField fullWidth label="Окрас" {...field("color")} />
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField fullWidth label="Город" {...field("city")} />
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField fullWidth label="Район (необязательно)" {...field("district")} />
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField
            fullWidth
            type="date"
            label={values.status === "lost" ? "Дата пропажи" : "Дата находки"}
            InputLabelProps={{ shrink: true }}
            {...field("date")}
          />
        </Grid>
      </Grid>

      <TextField
        fullWidth
        multiline
        minRows={4}
        label="Описание"
        placeholder="Приметы, обстоятельства, особенности поведения"
        {...field("description")}
      />

      <Grid container spacing={2}>
        <Grid item xs={12} sm={6}>
          <TextField fullWidth label="Ваше имя" autoComplete="name" {...field("contactName")} />
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField
            fullWidth
            label="Телефон"
            placeholder="+7 900 000-00-00"
            autoComplete="tel"
            {...field("contactPhone")}
          />
        </Grid>
      </Grid>
    </>
  );
}
