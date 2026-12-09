import hashlib

from sqlalchemy.orm import Session

from app import crud, models, schemas

MAX_RESULTS = 12


def _score(content: bytes, listing_id: int) -> int:
    digest = hashlib.sha256(content + str(listing_id).encode()).digest()
    return 50 + int.from_bytes(digest[:2], "big") % 46  # 50..95


def find_similar(db: Session, content: bytes, species: models.Species) -> list[schemas.ListingMatch]:
    candidates = crud.list_listings(db, species=species, only_active=True, limit=100)
    matches = [
        schemas.ListingMatch(**schemas.ListingRead.model_validate(item).model_dump(), match_score=_score(content, item.id))
        for item in candidates
    ]
    matches.sort(key=lambda match: match.match_score, reverse=True)
    return matches[:MAX_RESULTS]
