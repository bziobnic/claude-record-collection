from flask import Flask, render_template, jsonify, request
from flask_cors import CORS
from models import db, Record
from datetime import datetime
import os
from dotenv import load_dotenv
import requests
import time

load_dotenv()

app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'sqlite:///record_collection.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'dev-secret-key')

db.init_app(app)
CORS(app)

MUSICBRAINZ_BASE_URL = "https://musicbrainz.org/ws/2"
COVERARTARCHIVE_BASE_URL = "https://coverartarchive.org"
USER_AGENT = os.getenv('MUSICBRAINZ_USER_AGENT', 'RecordCollection/1.0')

def search_musicbrainz(artist, album):
    """Search MusicBrainz for album information and artwork"""
    headers = {'User-Agent': USER_AGENT}
    
    try:
        # Search for the release
        search_url = f"{MUSICBRAINZ_BASE_URL}/release/"
        params = {
            'query': f'artist:"{artist}" AND release:"{album}"',
            'fmt': 'json',
            'limit': 1
        }
        
        response = requests.get(search_url, params=params, headers=headers)
        time.sleep(1)  # Rate limiting for MusicBrainz API
        
        if response.status_code == 200:
            data = response.json()
            if data.get('releases'):
                release = data['releases'][0]
                mbid = release.get('id')
                
                # Get cover art
                if mbid:
                    cover_url = f"{COVERARTARCHIVE_BASE_URL}/release/{mbid}"
                    cover_response = requests.get(cover_url, headers=headers)
                    
                    if cover_response.status_code == 200:
                        cover_data = cover_response.json()
                        images = cover_data.get('images', [])
                        if images:
                            # Get the front cover or first available image
                            front_cover = next((img for img in images if img.get('front')), images[0])
                            return {
                                'musicbrainz_id': mbid,
                                'album_art_url': front_cover.get('image'),
                                'release_year': release.get('date', '').split('-')[0] if release.get('date') else None
                            }
                
                return {'musicbrainz_id': mbid}
    except Exception as e:
        print(f"Error searching MusicBrainz: {e}")
    
    return {}

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/records', methods=['GET'])
def get_records():
    search_query = request.args.get('search', '')
    
    if search_query:
        # Search in artist, album title, and genre
        records = Record.query.filter(
            db.or_(
                Record.artist.ilike(f'%{search_query}%'),
                Record.album_title.ilike(f'%{search_query}%'),
                Record.genre.ilike(f'%{search_query}%')
            )
        ).order_by(Record.artist, Record.album_title).all()
    else:
        records = Record.query.order_by(Record.artist, Record.album_title).all()
    
    return jsonify([record.to_dict() for record in records])

@app.route('/api/records/<int:id>', methods=['GET'])
def get_record(id):
    record = Record.query.get_or_404(id)
    return jsonify(record.to_dict())

@app.route('/api/records', methods=['POST'])
def create_record():
    data = request.json
    
    # Try to get album art from MusicBrainz if not provided
    if not data.get('album_art_url') and data.get('artist') and data.get('album_title'):
        mb_data = search_musicbrainz(data['artist'], data['album_title'])
        if mb_data:
            data.update(mb_data)
    
    record = Record(
        artist=data['artist'],
        album_title=data['album_title'],
        release_year=data.get('release_year'),
        genre=data.get('genre'),
        format=data.get('format'),
        condition=data.get('condition'),
        catalog_number=data.get('catalog_number'),
        notes=data.get('notes'),
        purchase_date=datetime.fromisoformat(data['purchase_date']) if data.get('purchase_date') else None,
        purchase_price=data.get('purchase_price'),
        album_art_url=data.get('album_art_url'),
        musicbrainz_id=data.get('musicbrainz_id')
    )
    
    db.session.add(record)
    db.session.commit()
    
    return jsonify(record.to_dict()), 201

@app.route('/api/records/<int:id>', methods=['PUT'])
def update_record(id):
    record = Record.query.get_or_404(id)
    data = request.json
    
    # Update album art if artist or album title changed
    if (data.get('artist') != record.artist or data.get('album_title') != record.album_title) and not data.get('album_art_url'):
        mb_data = search_musicbrainz(data.get('artist', record.artist), data.get('album_title', record.album_title))
        if mb_data:
            data.update(mb_data)
    
    record.artist = data.get('artist', record.artist)
    record.album_title = data.get('album_title', record.album_title)
    record.release_year = data.get('release_year', record.release_year)
    record.genre = data.get('genre', record.genre)
    record.format = data.get('format', record.format)
    record.condition = data.get('condition', record.condition)
    record.catalog_number = data.get('catalog_number', record.catalog_number)
    record.notes = data.get('notes', record.notes)
    record.album_art_url = data.get('album_art_url', record.album_art_url)
    record.musicbrainz_id = data.get('musicbrainz_id', record.musicbrainz_id)
    
    if data.get('purchase_date'):
        record.purchase_date = datetime.fromisoformat(data['purchase_date'])
    
    if 'purchase_price' in data:
        record.purchase_price = data['purchase_price']
    
    db.session.commit()
    
    return jsonify(record.to_dict())

@app.route('/api/records/<int:id>', methods=['DELETE'])
def delete_record(id):
    record = Record.query.get_or_404(id)
    db.session.delete(record)
    db.session.commit()
    
    return '', 204

@app.route('/api/records/<int:id>/refresh-artwork', methods=['POST'])
def refresh_artwork(id):
    record = Record.query.get_or_404(id)
    
    mb_data = search_musicbrainz(record.artist, record.album_title)
    if mb_data:
        record.album_art_url = mb_data.get('album_art_url', record.album_art_url)
        record.musicbrainz_id = mb_data.get('musicbrainz_id', record.musicbrainz_id)
        if mb_data.get('release_year') and not record.release_year:
            record.release_year = mb_data['release_year']
        
        db.session.commit()
    
    return jsonify(record.to_dict())

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=True)