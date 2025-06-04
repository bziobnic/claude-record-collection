# Record Collection Manager

A web application for managing your vinyl record collection with album artwork retrieval and links to reviews.

## Features

- **Full CRUD Operations**: Create, read, update, and delete records
- **Search Functionality**: Search by artist, album title, or genre
- **Automatic Album Art**: Fetches album artwork from MusicBrainz/Cover Art Archive
- **Review Links**: Direct links to AllMusic, Pitchfork, Rate Your Music, and Discogs
- **Detailed Record Information**: Track format, condition, purchase info, and notes
- **Responsive Design**: Works on desktop and mobile devices

## Setup

1. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Update the `.env` file with your settings:
```
FLASK_APP=app.py
FLASK_ENV=development
SECRET_KEY=your-secret-key-here
MUSICBRAINZ_USER_AGENT=YourApp/1.0 (your-email@example.com)
```

4. Run the application:
```bash
python app.py
```

5. Open your browser to `http://localhost:5000`

## Usage

- **Add Record**: Click "Add New Record" and fill in the details
- **Search**: Use the search bar to find records by artist, album, or genre
- **View Details**: Click on any record to see full details and review links
- **Edit/Delete**: Use the buttons on each record card
- **Refresh Artwork**: Click "Refresh Artwork" in the details view to re-fetch album art

## API Endpoints

- `GET /api/records` - Get all records (supports `?search=query`)
- `GET /api/records/<id>` - Get specific record
- `POST /api/records` - Create new record
- `PUT /api/records/<id>` - Update record
- `DELETE /api/records/<id>` - Delete record
- `POST /api/records/<id>/refresh-artwork` - Refresh album artwork

## Technologies Used

- Backend: Flask, SQLAlchemy
- Frontend: Vanilla JavaScript, CSS Grid
- APIs: MusicBrainz, Cover Art Archive
- Database: SQLite (configurable)