import os
from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker
from dotenv import load_dotenv

load_dotenv()

DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = os.getenv("DB_PORT", "3306")
DB_USER = os.getenv("DB_USER", "root")
DB_PASSWORD = os.getenv("DB_PASSWORD", "")
DB_NAME = os.getenv("DB_NAME", "opa_customer_db")

MYSQL_URL = f"mysql+pymysql://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:{DB_PORT}/{DB_NAME}?charset=utf8mb4"
MYSQL_ROOT_URL = f"mysql+pymysql://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:{DB_PORT}/?charset=utf8mb4"

Base = declarative_base()
IS_MYSQL = False

# ── We initialise lazily so imports never crash ──────────────────────────────
_engine = None
_SessionLocal = None


def _init():
    """Try MySQL; fall back to SQLite if the server is unreachable."""
    global _engine, _SessionLocal, IS_MYSQL

    if _engine is not None:          # already initialised
        return

    # ── Attempt MySQL ─────────────────────────────────────────────────────────
    try:
        print(f"[DB] Connecting to MySQL at {DB_HOST}:{DB_PORT} as '{DB_USER}'...")
        root_engine = create_engine(
            MYSQL_ROOT_URL,
            isolation_level="AUTOCOMMIT",
            pool_pre_ping=True,
            connect_args={"connect_timeout": 5},
        )
        with root_engine.connect() as conn:
            conn.execute(
                text(
                    f"CREATE DATABASE IF NOT EXISTS `{DB_NAME}` "
                    f"CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
                )
            )
        root_engine.dispose()

        _engine = create_engine(
            MYSQL_URL,
            pool_recycle=3600,
            pool_pre_ping=True,
            pool_size=10,
            max_overflow=20,
            connect_args={"connect_timeout": 5},
        )
        _SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=_engine)
        IS_MYSQL = True
        print(f"[DB] ✓ Connected to MySQL database '{DB_NAME}'.")

    except Exception as exc:
        print(f"\n[DB WARNING] MySQL connection failed: {exc}")
        print("[DB WARNING] Falling back to SQLite (./opa_customer.db) for development.")
        print("[DB TIP]     Update DB_PASSWORD in backend/.env to fix MySQL auth.\n")

        SQLITE_URL = "sqlite:///./opa_customer.db"
        _engine = create_engine(
            SQLITE_URL,
            connect_args={"check_same_thread": False},
        )
        _SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=_engine)
        IS_MYSQL = False


# ── Public accessors (lazy) ────────────────────────────────────────────────
def get_engine():
    _init()
    return _engine


def get_session_factory():
    _init()
    return _SessionLocal


# Keep a module-level `engine` alias for `Base.metadata.create_all(bind=engine)`
# (evaluated lazily at startup, not at import time)
class _LazyEngine:
    """Proxy so `Base.metadata.create_all(bind=engine)` works after lazy init."""
    def __getattr__(self, name):
        return getattr(get_engine(), name)


engine = _LazyEngine()


def get_db():
    """FastAPI dependency — yields a DB session and closes it afterward."""
    _init()
    db = _SessionLocal()
    try:
        yield db
    finally:
        db.close()
