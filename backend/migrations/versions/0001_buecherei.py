"""Erstelle das Bücherei-Schema."""

from alembic import op
import sqlalchemy as sa

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "autoren",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("name", sa.String(200), nullable=False, unique=True),
    )
    op.create_table(
        "mitglieder",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("email", sa.String(254), nullable=False, unique=True),
    )
    op.create_table(
        "buecher",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("titel", sa.String(200), nullable=False),
        sa.Column("autor_id", sa.Integer, sa.ForeignKey("autoren.id"), nullable=False),
        sa.Column("isbn", sa.String(17), nullable=False, server_default=""),
        sa.Column("erscheinungsjahr", sa.Integer),
        sa.Column("genre", sa.String(50), nullable=False, server_default=""),
        sa.Column("geloescht", sa.Boolean, nullable=False, server_default=sa.false()),
    )
    op.create_table(
        "ausleihen",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("buch_id", sa.Integer, sa.ForeignKey("buecher.id"), nullable=False),
        sa.Column("mitglied_id", sa.Integer, sa.ForeignKey("mitglieder.id"), nullable=False),
        sa.Column("ausgeliehen_am", sa.Date, nullable=False),
        sa.Column("rueckgabe_am", sa.Date, nullable=False),
        sa.Column("zurueckgegeben_am", sa.Date),
        sa.Column("verlaengerungen", sa.Integer, nullable=False, server_default="0"),
        sa.CheckConstraint("verlaengerungen BETWEEN 0 AND 2", name="ck_ausleihen_verlaengerungen"),
    )
    op.create_index("ix_ausleihen_buch_id", "ausleihen", ["buch_id"])
    op.create_index(
        "uq_ausleihen_aktives_buch",
        "ausleihen",
        ["buch_id"],
        unique=True,
        sqlite_where=sa.text("zurueckgegeben_am IS NULL"),
    )


def downgrade():
    op.drop_table("ausleihen")
    op.drop_table("buecher")
    op.drop_table("mitglieder")
    op.drop_table("autoren")
