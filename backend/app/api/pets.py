from fastapi import APIRouter, Depends, File, UploadFile, status
from sqlalchemy.orm import Session

from app import auth, crud, models, schemas, uploads
from app.config import get_settings
from app.database import get_db

# Питомцы — часть личного профиля: все маршруты приватные и доступны только владельцу.
router = APIRouter(
    prefix="/pets",
    tags=["Питомцы"],
    responses={
        401: {"model": schemas.ErrorResponse, "description": "Нет или недействителен access token"},
        403: {"model": schemas.ErrorResponse, "description": "Чужой питомец"},
    },
)

_NOT_FOUND = {404: {"model": schemas.ErrorResponse, "description": "Питомец не найден"}}


@router.get("/{pet_id}", response_model=schemas.PetRead, responses=_NOT_FOUND)
def get_pet(pet_id: int, current: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    return auth.get_owned_pet(db, pet_id, current)


@router.patch("/{pet_id}", response_model=schemas.PetRead, responses=_NOT_FOUND)
def update_pet(
    pet_id: int,
    data: schemas.PetUpdate,
    current: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    auth.get_owned_pet(db, pet_id, current)
    return crud.update_pet(db, pet_id, data)


@router.delete("/{pet_id}", status_code=status.HTTP_204_NO_CONTENT, responses=_NOT_FOUND)
def delete_pet(pet_id: int, current: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    auth.get_owned_pet(db, pet_id, current)
    crud.delete_pet(db, pet_id, get_settings().upload_dir)


@router.post(
    "/{pet_id}/photos",
    response_model=schemas.PetPhotoRead,
    status_code=status.HTTP_201_CREATED,
    responses={
        **_NOT_FOUND,
        413: {"model": schemas.ErrorResponse, "description": "Файл слишком большой"},
        415: {"model": schemas.ErrorResponse, "description": "Неподдерживаемый тип файла"},
    },
)
async def upload_pet_photo(
    pet_id: int,
    file: UploadFile = File(...),
    current: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    auth.get_owned_pet(db, pet_id, current)  # питомец существует и принадлежит текущему пользователю
    content, extension = await uploads.read_image(file)
    url = uploads.save_bytes(content, extension)
    try:
        return crud.add_pet_photo(db, pet_id, url)
    except Exception:
        uploads.remove_by_url(url)
        raise


@router.delete(
    "/{pet_id}/photos/{photo_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={404: {"model": schemas.ErrorResponse, "description": "Питомец или фото не найдены"}},
)
def delete_pet_photo(
    pet_id: int,
    photo_id: int,
    current: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    auth.get_owned_pet(db, pet_id, current)
    crud.delete_pet_photo(db, pet_id, photo_id, get_settings().upload_dir)
