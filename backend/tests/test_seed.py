"""Начальное наполнение БД из демо-данных frontend."""

from app import models, seed
from app.database import get_db
from app.main import app

MOCK = """
export const mockPets: Pet[] = [
  {
    id: "1",
    authorId: "u1",
    name: "Кисуня",
    species: "cat",
    breed: "Шотландская вислоухая",
    color: "серый с белым",
    status: "lost",
    city: "Москва",
    district: "Хамовники",
    date: "2026-09-05",
    description:
      "Пропал возле дома. Очень пугливый, \\"на руки\\" не даётся.",
    photoUrl: "public/images/kisunya.JPG",
    contactName: "Венера Смирнова",
    contactPhone: "+7 900 111-22-33",
  },
  {
    id: "2",
    authorId: "u2",
    name: "Чупек",
    species: "dog",
    breed: "",
    color: "белый",
    status: "found",
    city: "Казань",
    date: "2026-09-08",
    description: "Нашли в парке.",
    photoUrl: "/images/bobik.jpg",
    contactName: "Юля Петрова",
    contactPhone: "+7 900 222-33-44",
  },
];
"""


def _db():
    return next(app.dependency_overrides[get_db]())


def test_parse_mock_file():
    pets = seed.parse_mock_pets(MOCK)
    assert [pet["name"] for pet in pets] == ["Кисуня", "Чупек"]
    assert pets[0]["description"] == 'Пропал возле дома. Очень пугливый, "на руки" не даётся.'
    assert "district" not in pets[1]


def test_seed_creates_users_and_listings(client):
    db = _db()
    assert seed.seed_pets(db, seed.parse_mock_pets(MOCK)) == (2, 2)

    listings = client.get("/listings").json()
    assert {item["name"] for item in listings} == {"Кисуня", "Чупек"}
    cat = next(item for item in listings if item["name"] == "Кисуня")
    assert cat["photo_url"] == "/images/kisunya.JPG"  
    dog = next(item for item in listings if item["name"] == "Чупек")
    assert dog["breed"] is None and dog["district"] is None


def test_seed_is_idempotent_and_demo_user_can_log_in(client):
    db = _db()
    pets = seed.parse_mock_pets(MOCK)
    seed.seed_pets(db, pets)
    assert seed.seed_pets(db, pets) == (0, 0)
    assert db.query(models.Listing).count() == 2

    response = client.post("/auth/login", json={"email": "demo-u1@example.com", "password": seed.DEMO_PASSWORD})
    assert response.status_code == 200
