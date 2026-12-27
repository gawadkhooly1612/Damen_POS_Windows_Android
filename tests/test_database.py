from pathlib import Path
import sqlite3

from damen_pos.config import DATA_DIR, DATABASE_PATH
from damen_pos.database import connect, initialize_database


def test_database_paths_are_path_objects():
    assert isinstance(DATA_DIR, Path)
    assert isinstance(DATABASE_PATH, Path)
    assert DATABASE_PATH.parent == DATA_DIR


def test_initialize_database_creates_schema_and_wal(tmp_path):
    db_path = tmp_path / "test-damen.sqlite3"

    initialize_database(db_path)

    assert db_path.exists()
    with connect(db_path) as conn:
        tables = {
            row["name"]
            for row in conn.execute(
                "SELECT name FROM sqlite_master WHERE type='table'"
            ).fetchall()
        }
        assert {"app_meta", "audit_log"} <= tables
        assert conn.execute(
            "SELECT value FROM app_meta WHERE key='schema_version'"
        ).fetchone()["value"] == "1"
        assert conn.execute("PRAGMA foreign_keys").fetchone()[0] == 1
        assert conn.execute("PRAGMA journal_mode").fetchone()[0].lower() == "wal"


def test_initialize_database_is_idempotent(tmp_path):
    db_path = tmp_path / "repeat.sqlite3"

    initialize_database(db_path)
    initialize_database(db_path)

    with sqlite3.connect(db_path) as conn:
        assert conn.execute(
            "SELECT COUNT(*) FROM app_meta WHERE key='schema_version'"
        ).fetchone()[0] == 1
