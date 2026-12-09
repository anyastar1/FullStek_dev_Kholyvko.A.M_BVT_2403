import argparse
import json
import re
from datetime import date
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app import models, security
from app.database import Base, SessionLocal, engine

DEMO_PASSWORD = "demo-password-123"
DEFAULT_MOCK = Path(__file__).resolve().parents[2] / "src" / "entities" / "pet" / "api" / "mockData.ts"

_STRING_FIELD = re.compile(r'(\w+):\s*"((?:[^"\\]|\\.)*)"')
_OBJECT = re.compile(r"\{([^{}]*)\}")


def parse_mock_pets(text: str) -> list[dict[str, str]]:
    """Достаёт объекты `{ id: "1", name: "...", ... }` из TypeScript-файла с демо-данными."""
    start = text.index("mockPets")
    start = text.index("[", start)
    end = text.index("\n];", start)
    pets = []
    for block in _OBJECT.findall(text[start:end]):
        fields = {name: json.loads(f'"{raw}"') for name, raw in _STRING_FIELD.findall(block)}
        if "name" in fields and "city" in fields:
            pets.append(fields)
    return pets


def _photo_url(raw: str) -> str | None:
    """«public/images/a.jpg» и «images/a.jpg» превращаются в «/images/a.jpg» (файлы раздаёт frontend)."""
    if not raw:
        return None
    if raw.startswith(("http://", "https://")):
        return raw
    return "/" + raw.removeprefix("/").removeprefix("public/")


def seed_pets(db: Session, pets: list[dict[str, str]]) -> tuple[int, int]:
    """Создаёт демо-пользователей и объявления. Возвращает (пользователей, объявлений)."""
    password_hash = security.hash_password(DEMO_PASSWORD)
    users: dict[str, models.User] = {}
    fresh: set[str] = set()  
    new_users = new_listings = 0

    for pet in pets:
        author = pet.get("authorId", "u0")
        if author not in users:
            email = f"demo-{author}@example.com"
            user = db.scalar(select(models.User).where(models.User.email == email))
            if user is None:
                user = models.User(
                    email=email,
                    password_hash=password_hash,
                    name=pet.get("contactName", "Демо-пользователь"),
                    phone=pet.get("contactPhone"),
                    city=pet.get("city"),
                )
                db.add(user)
                db.flush()
                new_users += 1
                fresh.add(author)
            users[author] = user

        if author not in fresh:
            continue

        db.add(
            models.Listing(
                author_id=users[author].id,
                status=models.ListingStatus(pet["status"]),
                species=models.Species(pet["species"]),
                name=pet["name"],
                breed=pet.get("breed") or None,
                color=pet.get("color") or None,
                city=pet["city"],
                district=pet.get("district") or None,
                event_date=date.fromisoformat(pet["date"]),
                description=pet["description"],
                photo_url=_photo_url(pet.get("photoUrl", "")),
                contact_name=pet["contactName"],
                contact_phone=pet["contactPhone"],
            )
        )
        new_listings += 1

    db.commit()
    return new_users, new_listings


def main() -> None:
    parser = argparse.ArgumentParser(description="Загрузить демо-объявления в БД")
    parser.add_argument("--mock", type=Path, default=DEFAULT_MOCK, help="файл mockData.ts с демо-данными")
    args = parser.parse_args()

    if not args.mock.is_file():
        raise SystemExit(f"Файл с данными не найден: {args.mock}")
    pets = parse_mock_pets(args.mock.read_text(encoding="utf-8"))
    if not pets:
        raise SystemExit("В файле не найдено ни одного объявления")

    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        users, listings = seed_pets(db, pets)
    print(f"Создано пользователей: {users}, объявлений: {listings}.")
    print(f"Демо-вход: demo-u1@example.com / {DEMO_PASSWORD}")


if __name__ == "__main__":
    main()
