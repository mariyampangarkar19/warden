import os
import tempfile

# Point the app at a throwaway SQLite file before anything imports warden.db
_tmp = tempfile.mkdtemp()
os.environ["WARDEN_DATABASE_URL"] = f"sqlite:///{_tmp}/test.db"
os.environ["WARDEN_LLM_PROVIDER"] = "stub"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from warden.main import app  # noqa: E402


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c
