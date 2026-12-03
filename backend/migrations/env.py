"""Alembic-Umgebung für die lokale Bücherei-Datenbank."""

from alembic import context

from datenbank import datenbank_engine
from models import Base
from models.ausleihe import Ausleihe, Mitglied  # noqa: F401
from models.buch import Autor, Buch  # noqa: F401


if context.is_offline_mode():
    context.configure(dialect_name="sqlite", target_metadata=Base.metadata)
    with context.begin_transaction():
        context.run_migrations()
else:
    engine = datenbank_engine()
    with engine.connect() as verbindung:
        verbindung.exec_driver_sql("BEGIN")
        context.configure(
            connection=verbindung,
            target_metadata=Base.metadata,
            render_as_batch=True,
        )
        with context.begin_transaction():
            context.run_migrations()
        verbindung.commit()
    engine.dispose()
