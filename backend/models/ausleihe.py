"""Mitglieder und Ausleihen der Bücherei."""

from datetime import date

from sqlalchemy import CheckConstraint, ForeignKey, Index, String, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from . import Base


class Mitglied(Base):
    __tablename__ = "mitglieder"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200))
    email: Mapped[str] = mapped_column(String(254), unique=True)


class Ausleihe(Base):
    __tablename__ = "ausleihen"
    __table_args__ = (
        CheckConstraint("verlaengerungen BETWEEN 0 AND 2", name="ck_ausleihen_verlaengerungen"),
        Index(
            "uq_ausleihen_aktives_buch",
            "buch_id",
            unique=True,
            sqlite_where=text("zurueckgegeben_am IS NULL"),
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    buch_id: Mapped[int] = mapped_column(ForeignKey("buecher.id"), index=True)
    mitglied_id: Mapped[int] = mapped_column(ForeignKey("mitglieder.id"))
    mitglied: Mapped[Mitglied] = relationship(lazy="joined")
    ausgeliehen_am: Mapped[date]
    rueckgabe_am: Mapped[date]
    zurueckgegeben_am: Mapped[date | None]
    verlaengerungen: Mapped[int] = mapped_column(server_default="0")
