"""Фото объявлений и поиск по фото (ЛР №5)."""

from pathlib import Path

from app.config import get_settings
from tests.conftest import bearer

PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 32
OTHER_PNG = b"\x89PNG\r\n\x1a\n" + b"1" * 48


def _create(client, headers, payload, **extra):
    response = client.post("/listings", json={**payload, **extra}, headers=headers)
    assert response.status_code == 201, response.text
    return response.json()


def _upload(client, headers, listing_id, content=PNG, content_type="image/png"):
    return client.post(
        f"/listings/{listing_id}/photo", files={"file": ("pet.png", content, content_type)}, headers=headers
    )


def _file_exists(url: str) -> bool:
    return (Path(get_settings().upload_dir) / Path(url).name).exists()


def test_author_uploads_listing_photo(client, headers, listing_payload):
    listing = _create(client, headers, listing_payload)
    assert listing["photo_url"] is None

    response = _upload(client, headers, listing["id"])
    assert response.status_code == 200
    url = response.json()["photo_url"]
    assert url.startswith("/uploads/") and _file_exists(url)
    assert client.get(url).status_code == 200 
    assert client.get(f"/listings/{listing['id']}").json()["photo_url"] == url


def test_replacing_photo_removes_old_file(client, headers, listing_payload):
    listing = _create(client, headers, listing_payload)
    first = _upload(client, headers, listing["id"]).json()["photo_url"]
    second = _upload(client, headers, listing["id"], content=OTHER_PNG).json()["photo_url"]
    assert first != second
    assert not _file_exists(first) and _file_exists(second)


def test_deleting_listing_removes_its_photo_file(client, headers, listing_payload):
    listing = _create(client, headers, listing_payload)
    url = _upload(client, headers, listing["id"]).json()["photo_url"]
    assert client.delete(f"/listings/{listing['id']}", headers=headers).status_code == 204
    assert not _file_exists(url)


def test_external_photo_url_is_never_deleted_from_disk(client, headers, listing_payload):
    listing = _create(client, headers, listing_payload, photo_url="/images/kisunya.JPG")
    assert client.delete(f"/listings/{listing['id']}", headers=headers).status_code == 204 


def test_listing_photo_rules(client, headers, listing_payload, other_session):
    listing = _create(client, headers, listing_payload)
    assert _upload(client, {}, listing["id"]).status_code == 401
    assert _upload(client, bearer(other_session), listing["id"]).status_code == 403
    assert _upload(client, headers, listing["id"], content=b"hello", content_type="text/plain").status_code == 415
    assert _upload(client, headers, listing["id"], content=b"").status_code == 400
    assert _upload(client, headers, 999).status_code == 404
    too_big = b"0" * (get_settings().max_upload_bytes + 1)
    assert _upload(client, headers, listing["id"], content=too_big).status_code == 413



def _search(client, content=PNG, species="cat", content_type="image/png"):
    return client.post(
        "/listings/search", files={"file": ("q.png", content, content_type)}, data={"species": species}
    )


def test_search_is_public_and_filters_by_species(client, headers, listing_payload):
    _create(client, headers, listing_payload)  
    _create(client, headers, listing_payload, species="dog", name="Бобик")

    response = _search(client, species="cat")  
    assert response.status_code == 200
    results = response.json()
    assert [item["name"] for item in results] == ["Рыжик"]
    assert 50 <= results[0]["match_score"] <= 95
    assert results[0]["city"] == "Москва"


def test_search_is_deterministic_and_sorted(client, headers, listing_payload):
    for index in range(4):
        _create(client, headers, listing_payload, name=f"Кот {index}")
    first = _search(client).json()
    second = _search(client).json()
    assert first == second
    scores = [item["match_score"] for item in first]
    assert scores == sorted(scores, reverse=True)


def test_search_ignores_inactive_and_does_not_store_the_photo(client, headers, listing_payload):
    listing = _create(client, headers, listing_payload)
    client.patch(f"/listings/{listing['id']}", json={"is_active": False}, headers=headers)
    before = len(list(Path(get_settings().upload_dir).iterdir()))
    assert _search(client).json() == []
    assert len(list(Path(get_settings().upload_dir).iterdir())) == before


def test_search_validates_input(client):
    assert _search(client, content=b"hello", content_type="text/plain").status_code == 415
    assert _search(client, content=b"").status_code == 400
    assert _search(client, species="dragon").status_code == 422
    assert client.post("/listings/search", data={"species": "cat"}).status_code == 422  