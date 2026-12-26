import os

os.environ["DATABASE_URL"] = os.getenv("TEST_DATABASE_URL",
                                       "postgresql+psycopg://twiggy:twiggy@localhost:5432/twiggy_test")
os.environ["ANTHROPIC_API_KEY"] = ""

import pytest
from fastapi.testclient import TestClient

from app.db import Base, engine
from app.main import create_app
from app.seed import seed


@pytest.fixture(scope="session")
def client():
    Base.metadata.drop_all(engine)  # test database only
    seed()
    with TestClient(create_app()) as c:
        yield c


@pytest.fixture
def make_user(client):
    def make(diet="nonveg", **profile):
        body = client.post("/api/eval/token", json={"diet": diet, "city": "Bengaluru", **profile}).json()
        return {"Authorization": f"Bearer {body['access_token']}"}
    return make
