from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

db = SQLAlchemy()

class Record(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    artist = db.Column(db.String(200), nullable=False)
    album_title = db.Column(db.String(200), nullable=False)
    release_year = db.Column(db.Integer)
    genre = db.Column(db.String(100))
    format = db.Column(db.String(50))  # Vinyl, CD, Cassette, etc.
    condition = db.Column(db.String(50))  # Mint, Near Mint, Very Good, Good, Fair, Poor
    catalog_number = db.Column(db.String(100))
    notes = db.Column(db.Text)
    purchase_date = db.Column(db.Date)
    purchase_price = db.Column(db.Float)
    album_art_url = db.Column(db.String(500))
    musicbrainz_id = db.Column(db.String(100))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'artist': self.artist,
            'album_title': self.album_title,
            'release_year': self.release_year,
            'genre': self.genre,
            'format': self.format,
            'condition': self.condition,
            'catalog_number': self.catalog_number,
            'notes': self.notes,
            'purchase_date': self.purchase_date.isoformat() if self.purchase_date else None,
            'purchase_price': self.purchase_price,
            'album_art_url': self.album_art_url,
            'musicbrainz_id': self.musicbrainz_id,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }