"""Bücher und ihre Autor:innen."""

from sqlalchemy import Boolean, ForeignKey, String, false
from sqlalchemy.orm import Mapped, mapped_column, relationship

from . import Base


class Autor(Base):
    __tablename__ = "autoren"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200), unique=True)


class Buch(Base):
    __tablename__ = "buecher"

    id: Mapped[int] = mapped_column(primary_key=True)
    titel: Mapped[str] = mapped_column(String(200))
    autor_id: Mapped[int] = mapped_column(ForeignKey("autoren.id"))
    autor: Mapped[Autor] = relationship(lazy="joined")
    isbn: Mapped[str] = mapped_column(String(17), server_default="")
    erscheinungsjahr: Mapped[int | None]
    genre: Mapped[str] = mapped_column(String(50), server_default="")
    geloescht: Mapped[bool] = mapped_column(Boolean, server_default=false())
