import psycopg
from psycopg.rows import dict_row
from app.config import settings


def get_connection():
    return psycopg.connect(settings.pg_conninfo, row_factory=dict_row)


def has_pgvector(conn) -> bool:
    with conn.cursor() as cur:
        cur.execute("SELECT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'vector') AS has_vec")
        row = cur.fetchone()
        return bool(row and row.get("has_vec"))
