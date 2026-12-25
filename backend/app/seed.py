
"""Create tables and import the supplied dataset (idempotent)."""

import json
import logging

from sqlalchemy import func, select

from . import config
from .db import Base, engine, session_scope
from .models import Dish, Restaurant

logger = logging.getLogger(__name__)


def seed() -> tuple[int, int]:
    logger.info("SEED: Creating/checking database tables...")
    Base.metadata.create_all(engine)
    logger.info("SEED: Database tables ready.")

    with session_scope() as db:
        for model, filename in (
            (Restaurant, "restaurants.json"),
            (Dish, "dishes.json"),
        ):
            file_path = config.DATA_DIR / filename

            logger.info("SEED: Reading %s...", filename)
            rows = json.loads(file_path.read_text(encoding="utf-8"))
            logger.info("SEED: Read %d rows from %s.", len(rows), filename)

            for index, row in enumerate(rows, start=1):
                db.merge(model(**row))

                if index % 100 == 0:
                    logger.info(
                        "SEED: Imported %d/%d rows from %s.",
                        index,
                        len(rows),
                        filename,
                    )

            logger.info("SEED: Finished processing %s.", filename)
            db.flush()

        logger.info("SEED: Counting database records...")
        restaurant_count = db.scalar(
            select(func.count()).select_from(Restaurant)
        )
        dish_count = db.scalar(
            select(func.count()).select_from(Dish)
        )

        logger.info(
            "SEED: Completed. Restaurants=%d, Dishes=%d",
            restaurant_count,
            dish_count,
        )

        return restaurant_count, dish_count


if __name__ == "__main__":
    print("restaurants=%d dishes=%d" % seed())
