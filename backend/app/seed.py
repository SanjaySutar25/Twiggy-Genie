"""Create tables and import the supplied dataset using idempotent batch upserts.

Run explicitly before starting the app (or as a Render release/pre-deploy step):
    python -m app.seed
    python -m app.seed --force      # insert any missing rows even if tables are non-empty
    python -m app.seed --update     # also update existing rows matching seed ids
    python -m app.seed --schema-only
"""

import argparse
import json
import logging
import time
from collections.abc import Iterable

from sqlalchemy import func, select

from . import config
from .db import Base, engine, session_scope
from .models import Dish, Restaurant

logger = logging.getLogger(__name__)


def _chunks(rows: list[dict], size: int) -> Iterable[list[dict]]:
    for i in range(0, len(rows), size):
        yield rows[i : i + size]


def ensure_schema() -> None:
    """Create missing tables/columns safely without dropping or modifying existing data."""
    t0 = time.perf_counter()
    logger.info("SEED: Creating/checking database tables...")
    Base.metadata.create_all(engine)
    _ensure_schema_columns()
    logger.info("SEED: Database tables ready in %.0fms.", (time.perf_counter() - t0) * 1000)


def _ensure_schema_columns() -> None:
    """Idempotently add newer nullable/defaulted columns and safe indexes."""
    from sqlalchemy import inspect, text

    with engine.begin() as conn:
        inspector = inspect(conn)
        is_pg = conn.dialect.name == "postgresql"

        if inspector.has_table("user_profiles"):
            profile_cols = {c["name"] for c in inspector.get_columns("user_profiles")}
            if "photo_path" not in profile_cols:
                stmt = (
                    "ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS photo_path VARCHAR(500)"
                    if is_pg
                    else "ALTER TABLE user_profiles ADD COLUMN photo_path VARCHAR(500)"
                )
                conn.execute(text(stmt))
                logger.info("SEED: Added user_profiles.photo_path column.")

            if "is_default" not in profile_cols:
                stmt = (
                    "ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS is_default BOOLEAN NOT NULL DEFAULT FALSE"
                    if is_pg
                    else "ALTER TABLE user_profiles ADD COLUMN is_default BOOLEAN NOT NULL DEFAULT 0"
                )
                conn.execute(text(stmt))
                logger.info("SEED: Added user_profiles.is_default column.")

            idx_where = "is_default = true" if is_pg else "is_default = 1"
            conn.execute(
                text(
                    "CREATE UNIQUE INDEX IF NOT EXISTS uq_user_profiles_default_per_user "
                    f"ON user_profiles (user_id) WHERE {idx_where}"
                )
            )

        if inspector.has_table("orders"):
            order_cols = {c["name"] for c in inspector.get_columns("orders")}
            if "profile_id" not in order_cols:
                stmt = (
                    "ALTER TABLE orders ADD COLUMN IF NOT EXISTS profile_id INTEGER REFERENCES user_profiles(id)"
                    if is_pg
                    else "ALTER TABLE orders ADD COLUMN profile_id INTEGER REFERENCES user_profiles(id)"
                )
                conn.execute(text(stmt))
                conn.execute(
                    text("CREATE INDEX IF NOT EXISTS ix_orders_profile_id ON orders (profile_id)")
                )
                logger.info("SEED: Added orders.profile_id column.")


def is_dataset_seeded(db) -> bool:
    """O(1) check whether restaurants and dishes already contain data."""
    has_restaurants = db.execute(select(Restaurant.id).limit(1)).first() is not None
    has_dishes = db.execute(select(Dish.id).limit(1)).first() is not None
    return has_restaurants and has_dishes


def _batch_upsert(db, model, rows: list[dict], *, update_existing: bool, batch_size: int) -> int:
    """Insert rows in chunks using dialect-native ON CONFLICT handling.

    By default uses DO NOTHING so existing production records are preserved
    and rerunning the command never creates duplicates.
    """
    if not rows:
        return 0

    dialect = db.bind.dialect.name
    inserted_or_touched = 0

    if dialect in ("postgresql", "sqlite"):
        if dialect == "postgresql":
            from sqlalchemy.dialects.postgresql import insert as dialect_insert
        else:
            from sqlalchemy.dialects.sqlite import insert as dialect_insert

        table = model.__table__
        pk_cols = [col.name for col in table.primary_key.columns]

        for batch_num, batch in enumerate(_chunks(rows, batch_size), start=1):
            stmt = dialect_insert(table).values(batch)
            if update_existing:
                update_cols = {
                    col.name: getattr(stmt.excluded, col.name)
                    for col in table.columns
                    if col.name not in pk_cols
                }
                stmt = stmt.on_conflict_do_update(
                    index_elements=pk_cols,
                    set_=update_cols,
                )
            else:
                stmt = stmt.on_conflict_do_nothing(index_elements=pk_cols)

            result = db.execute(stmt)
            if result.rowcount and result.rowcount > 0:
                inserted_or_touched += result.rowcount
            logger.debug(
                "SEED: %s batch %d (%d rows) processed.",
                table.name,
                batch_num,
                len(batch),
            )
    else:
        for row in rows:
            db.merge(model(**row))
            inserted_or_touched += 1
        db.flush()

    return inserted_or_touched


def seed(*, force: bool = False, update_existing: bool = False,
         batch_size: int | None = None) -> tuple[int, int]:
    """Ensure schema exists and idempotently seed restaurants and dishes.

    - Skips reading JSON and writing when both tables already have rows unless
      `force=True` or `update_existing=True`.
    - Uses batched `INSERT ... ON CONFLICT DO NOTHING` by default to preserve
      all existing records and minimise database round-trips.
    """
    t0 = time.perf_counter()
    size = max(1, batch_size or config.SEED_BATCH_SIZE)

    ensure_schema()

    with session_scope() as db:
        if not force and not update_existing and is_dataset_seeded(db):
            restaurant_count = db.scalar(select(func.count()).select_from(Restaurant)) or 0
            dish_count = db.scalar(select(func.count()).select_from(Dish)) or 0
            logger.info(
                "SEED: Dataset already present (restaurants=%d, dishes=%d); "
                "skipping in %.0fms.",
                restaurant_count,
                dish_count,
                (time.perf_counter() - t0) * 1000,
            )
            return restaurant_count, dish_count

        for model, filename in (
            (Restaurant, "restaurants.json"),
            (Dish, "dishes.json"),
        ):
            file_path = config.DATA_DIR / filename
            t_file = time.perf_counter()
            rows = json.loads(file_path.read_text(encoding="utf-8"))
            affected = _batch_upsert(
                db,
                model,
                rows,
                update_existing=update_existing,
                batch_size=size,
            )
            logger.info(
                "SEED: %s — %d rows processed (%d affected, batch_size=%d) in %.0fms.",
                filename,
                len(rows),
                affected,
                size,
                (time.perf_counter() - t_file) * 1000,
            )

        restaurant_count = db.scalar(select(func.count()).select_from(Restaurant)) or 0
        dish_count = db.scalar(select(func.count()).select_from(Dish)) or 0
        logger.info(
            "SEED: Completed. restaurants=%d dishes=%d in %.0fms.",
            restaurant_count,
            dish_count,
            (time.perf_counter() - t0) * 1000,
        )
        return restaurant_count, dish_count


def main(argv: list[str] | None = None) -> int:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    parser = argparse.ArgumentParser(description="Create tables and seed Twiggy Genie dataset.")
    parser.add_argument("--force", action="store_true",
                        help="Run batch upsert even if tables already contain rows.")
    parser.add_argument("--update", action="store_true",
                        help="Update existing rows matching seed IDs (implies --force).")
    parser.add_argument("--schema-only", action="store_true",
                        help="Only create missing tables without importing dataset rows.")
    parser.add_argument("--batch-size", type=int, default=config.SEED_BATCH_SIZE,
                        help="Number of rows per batch insert statement.")
    args = parser.parse_args(argv)

    if args.schema_only:
        ensure_schema()
        print("schema=ready")
        return 0

    restaurants, dishes = seed(
        force=args.force or args.update,
        update_existing=args.update,
        batch_size=args.batch_size,
    )
    print(f"restaurants={restaurants} dishes={dishes}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
