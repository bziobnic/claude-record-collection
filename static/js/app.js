let currentRecords = [];
let editingRecordId = null;

// DOM elements
const recordsGrid = document.getElementById('recordsGrid');
const searchInput = document.getElementById('searchInput');
const addRecordBtn = document.getElementById('addRecordBtn');
const recordModal = document.getElementById('recordModal');
const recordDetailsModal = document.getElementById('recordDetailsModal');
const recordForm = document.getElementById('recordForm');
const modalTitle = document.getElementById('modalTitle');

// Event listeners
document.addEventListener('DOMContentLoaded', loadRecords);
searchInput.addEventListener('input', debounce(handleSearch, 300));
addRecordBtn.addEventListener('click', () => openModal());
recordForm.addEventListener('submit', handleFormSubmit);
document.querySelector('.close').addEventListener('click', closeModal);

// Load all records
async function loadRecords(searchQuery = '') {
    try {
        const url = searchQuery ? `/api/records?search=${encodeURIComponent(searchQuery)}` : '/api/records';
        const response = await fetch(url);
        currentRecords = await response.json();
        renderRecords();
    } catch (error) {
        console.error('Error loading records:', error);
        showError('Failed to load records');
    }
}

// Render records grid
function renderRecords() {
    if (currentRecords.length === 0) {
        recordsGrid.innerHTML = `
            <div class="empty-state">
                <h3>No records found</h3>
                <p>Add your first record to get started!</p>
            </div>
        `;
        return;
    }

    recordsGrid.innerHTML = currentRecords.map(record => `
        <div class="record-card" onclick="showRecordDetails(${record.id})">
            ${record.album_art_url 
                ? `<img src="${record.album_art_url}" alt="${record.album_title}" class="record-art" onerror="this.onerror=null; this.classList.add('placeholder'); this.outerHTML='<div class=\\'record-art placeholder\\'>🎵</div>';">`
                : '<div class="record-art placeholder">🎵</div>'
            }
            <div class="record-info">
                <div class="record-artist">${escapeHtml(record.artist)}</div>
                <div class="record-album">${escapeHtml(record.album_title)}</div>
                <div class="record-meta">
                    <span>${record.release_year || 'Unknown'}</span>
                    <span>${record.format || 'Unknown'}</span>
                </div>
            </div>
            <div class="record-actions" onclick="event.stopPropagation()">
                <button class="btn btn-primary btn-small" onclick="editRecord(${record.id})">Edit</button>
                <button class="btn btn-danger btn-small" onclick="deleteRecord(${record.id})">Delete</button>
            </div>
        </div>
    `).join('');
}

// Show record details
function showRecordDetails(id) {
    const record = currentRecords.find(r => r.id === id);
    if (!record) return;

    const detailsHtml = `
        <div class="record-details">
            <div>
                ${record.album_art_url 
                    ? `<img src="${record.album_art_url}" alt="${record.album_title}" class="record-details-art">`
                    : '<div class="record-art placeholder">🎵</div>'
                }
                <button class="btn btn-secondary" style="width: 100%; margin-top: 10px;" onclick="refreshArtwork(${record.id})">
                    Refresh Artwork
                </button>
            </div>
            <div class="record-details-info">
                <h2>${escapeHtml(record.artist)}</h2>
                <h3>${escapeHtml(record.album_title)}</h3>
                
                <div class="detail-row">
                    <span class="detail-label">Release Year:</span>
                    <span class="detail-value">${record.release_year || 'Unknown'}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Genre:</span>
                    <span class="detail-value">${record.genre || 'Not specified'}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Format:</span>
                    <span class="detail-value">${record.format || 'Not specified'}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Condition:</span>
                    <span class="detail-value">${record.condition || 'Not specified'}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Catalog #:</span>
                    <span class="detail-value">${record.catalog_number || 'Not specified'}</span>
                </div>
                ${record.purchase_date ? `
                    <div class="detail-row">
                        <span class="detail-label">Purchase Date:</span>
                        <span class="detail-value">${new Date(record.purchase_date).toLocaleDateString()}</span>
                    </div>
                ` : ''}
                ${record.purchase_price ? `
                    <div class="detail-row">
                        <span class="detail-label">Purchase Price:</span>
                        <span class="detail-value">$${record.purchase_price.toFixed(2)}</span>
                    </div>
                ` : ''}
                ${record.notes ? `
                    <div class="detail-row">
                        <span class="detail-label">Notes:</span>
                        <span class="detail-value">${escapeHtml(record.notes)}</span>
                    </div>
                ` : ''}
                
                <div class="review-links">
                    <h4>Find Reviews & More Info:</h4>
                    <a href="https://www.allmusic.com/search/all/${encodeURIComponent(record.artist + ' ' + record.album_title)}" 
                       target="_blank" class="review-link">AllMusic</a>
                    <a href="https://pitchfork.com/search/?query=${encodeURIComponent(record.artist + ' ' + record.album_title)}" 
                       target="_blank" class="review-link">Pitchfork</a>
                    <a href="https://rateyourmusic.com/search?searchterm=${encodeURIComponent(record.artist + ' ' + record.album_title)}" 
                       target="_blank" class="review-link">Rate Your Music</a>
                    <a href="https://www.discogs.com/search/?q=${encodeURIComponent(record.artist + ' ' + record.album_title)}" 
                       target="_blank" class="review-link">Discogs</a>
                    ${record.musicbrainz_id ? `
                        <a href="https://musicbrainz.org/release/${record.musicbrainz_id}" 
                           target="_blank" class="review-link">MusicBrainz</a>
                    ` : ''}
                </div>
            </div>
        </div>
    `;

    document.getElementById('recordDetails').innerHTML = detailsHtml;
    recordDetailsModal.style.display = 'block';
}

// Refresh artwork
async function refreshArtwork(id) {
    try {
        const response = await fetch(`/api/records/${id}/refresh-artwork`, { method: 'POST' });
        if (response.ok) {
            await loadRecords();
            showRecordDetails(id);
            showSuccess('Artwork refreshed successfully');
        }
    } catch (error) {
        console.error('Error refreshing artwork:', error);
        showError('Failed to refresh artwork');
    }
}

// Open modal for add/edit
function openModal(record = null) {
    editingRecordId = record ? record.id : null;
    modalTitle.textContent = record ? 'Edit Record' : 'Add New Record';
    
    if (record) {
        document.getElementById('artist').value = record.artist;
        document.getElementById('albumTitle').value = record.album_title;
        document.getElementById('releaseYear').value = record.release_year || '';
        document.getElementById('genre').value = record.genre || '';
        document.getElementById('format').value = record.format || '';
        document.getElementById('condition').value = record.condition || '';
        document.getElementById('catalogNumber').value = record.catalog_number || '';
        document.getElementById('purchasePrice').value = record.purchase_price || '';
        document.getElementById('purchaseDate').value = record.purchase_date ? record.purchase_date.split('T')[0] : '';
        document.getElementById('albumArtUrl').value = record.album_art_url || '';
        document.getElementById('notes').value = record.notes || '';
    } else {
        recordForm.reset();
    }
    
    recordModal.style.display = 'block';
}

// Close modal
function closeModal() {
    recordModal.style.display = 'none';
    editingRecordId = null;
    recordForm.reset();
}

// Close details modal
function closeDetailsModal() {
    recordDetailsModal.style.display = 'none';
}

// Handle form submission
async function handleFormSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(recordForm);
    const data = Object.fromEntries(formData.entries());
    
    // Clean up empty fields
    Object.keys(data).forEach(key => {
        if (data[key] === '') delete data[key];
    });
    
    try {
        const url = editingRecordId ? `/api/records/${editingRecordId}` : '/api/records';
        const method = editingRecordId ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        if (response.ok) {
            closeModal();
            await loadRecords();
            showSuccess(editingRecordId ? 'Record updated successfully' : 'Record added successfully');
        } else {
            throw new Error('Failed to save record');
        }
    } catch (error) {
        console.error('Error saving record:', error);
        showError('Failed to save record');
    }
}

// Edit record
function editRecord(id) {
    const record = currentRecords.find(r => r.id === id);
    if (record) {
        openModal(record);
    }
}

// Delete record
async function deleteRecord(id) {
    if (!confirm('Are you sure you want to delete this record?')) return;
    
    try {
        const response = await fetch(`/api/records/${id}`, { method: 'DELETE' });
        if (response.ok) {
            await loadRecords();
            showSuccess('Record deleted successfully');
        } else {
            throw new Error('Failed to delete record');
        }
    } catch (error) {
        console.error('Error deleting record:', error);
        showError('Failed to delete record');
    }
}

// Handle search
function handleSearch(e) {
    const query = e.target.value.trim();
    loadRecords(query);
}

// Utility functions
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

function showSuccess(message) {
    // You can implement a toast notification here
    console.log('Success:', message);
}

function showError(message) {
    // You can implement a toast notification here
    console.error('Error:', message);
}

// Close modals when clicking outside
window.onclick = function(event) {
    if (event.target === recordModal) {
        closeModal();
    }
    if (event.target === recordDetailsModal) {
        closeDetailsModal();
    }
}