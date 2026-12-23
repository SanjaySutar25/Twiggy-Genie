"""Create tables and import the supplied dataset (idempotent). Run: python -m app.seed"""
import json

from sqlalchemy import func, select

from . import config
from .db import Base, engine, session_scope
from .models import Dish, Restaurant


def seed() -> tuple[int, int]:
    Base.metadata.create_all(engine)
    with session_scope() as db:
        for model, filename in ((Restaurant, "restaurants.json"), (Dish, "dishes.json")):
            rows = json.loads((config.DATA_DIR / filename).read_text(encoding="utf-8"))
            for row in rows:
                db.merge(model(**row))
            db.flush()
        return (db.scalar(select(func.count()).select_from(Restaurant)),
                db.scalar(select(func.count()).select_from(Dish)))


if __name__ == "__main__":
    print("restaurants=%d dishes=%d" % seed())
