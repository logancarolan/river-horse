// Map and pins management
let map;
let pins = [];
let currentLatLng = null;

// Initialize the map centered on the United States
function initMap() {
    map = L.map('map').setView([39.8283, -98.5795], 4);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 18,
        minZoom: 3
    }).addTo(map);

    // Set max bounds to focus on US
    const southWest = L.latLng(15, -180);
    const northEast = L.latLng(72, -50);
    const bounds = L.latLngBounds(southWest, northEast);
    map.setMaxBounds(bounds);

    // Add click event to map
    map.on('click', onMapClick);

    // Load saved pins
    loadPins();
}

// Handle map click
function onMapClick(e) {
    currentLatLng = e.latlng;
    showPinModal();
}

// Show the pin creation modal
function showPinModal() {
    const modal = document.getElementById('pinModal');
    modal.classList.add('active');
    document.getElementById('placeName').focus();
}

// Hide the pin creation modal
function hidePinModal() {
    const modal = document.getElementById('pinModal');
    modal.classList.remove('active');
    document.getElementById('pinForm').reset();
    currentLatLng = null;
}

// Create a pin on the map
function createPin(pinData) {
    const marker = L.marker([pinData.lat, pinData.lng], {
        icon: L.icon({
            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            shadowSize: [41, 41]
        })
    }).addTo(map);

    const popupContent = `
        <div style="min-width: 200px;">
            <h3 style="margin-bottom: 8px; color: #2d3748;">${pinData.name}</h3>
            ${pinData.date ? `<p style="margin: 4px 0; color: #718096;"><strong>Visited:</strong> ${formatDate(pinData.date)}</p>` : ''}
            ${pinData.notes ? `<p style="margin: 4px 0; color: #718096;"><strong>Notes:</strong> ${pinData.notes}</p>` : ''}
            <p style="margin: 8px 0 0 0; font-size: 0.85em; color: #a0aec0;">${pinData.lat.toFixed(4)}, ${pinData.lng.toFixed(4)}</p>
        </div>
    `;

    marker.bindPopup(popupContent);
    pinData.marker = marker;

    return marker;
}

// Format date for display
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

// Add a new pin
function addPin(pinData) {
    const pin = {
        id: Date.now(),
        name: pinData.name,
        lat: pinData.lat,
        lng: pinData.lng,
        date: pinData.date || null,
        notes: pinData.notes || null
    };

    createPin(pin);
    pins.push(pin);
    savePins();
    updatePinList();
    updatePinCount();
}

// Remove a pin
function removePin(id) {
    const pinIndex = pins.findIndex(p => p.id === id);
    if (pinIndex !== -1) {
        const pin = pins[pinIndex];
        if (pin.marker) {
            map.removeLayer(pin.marker);
        }
        pins.splice(pinIndex, 1);
        savePins();
        updatePinList();
        updatePinCount();
    }
}

// Clear all pins
function clearAllPins() {
    if (pins.length === 0) {
        alert('No pins to clear!');
        return;
    }

    if (confirm(`Are you sure you want to remove all ${pins.length} pins?`)) {
        pins.forEach(pin => {
            if (pin.marker) {
                map.removeLayer(pin.marker);
            }
        });
        pins = [];
        savePins();
        updatePinList();
        updatePinCount();
    }
}

// Save pins to localStorage
function savePins() {
    const pinsData = pins.map(pin => ({
        id: pin.id,
        name: pin.name,
        lat: pin.lat,
        lng: pin.lng,
        date: pin.date,
        notes: pin.notes
    }));
    localStorage.setItem('visitedPlaces', JSON.stringify(pinsData));
}

// Load pins from localStorage
function loadPins() {
    const savedPins = localStorage.getItem('visitedPlaces');
    if (savedPins) {
        const pinsData = JSON.parse(savedPins);
        pinsData.forEach(pinData => {
            createPin(pinData);
            pins.push(pinData);
        });
        updatePinList();
        updatePinCount();
    }
}

// Update the pin list in the sidebar
function updatePinList() {
    const pinList = document.getElementById('pinList');

    if (pins.length === 0) {
        pinList.innerHTML = `
            <div class="empty-state">
                <p>📍 No visits yet!</p>
                <p style="font-size: 0.9em; margin-top: 10px;">Click on the map to add your first pin.</p>
            </div>
        `;
        return;
    }

    pinList.innerHTML = pins
        .sort((a, b) => b.id - a.id)
        .map(pin => `
            <div class="pin-item">
                <h3>${pin.name}</h3>
                ${pin.date ? `<p><strong>Visited:</strong> ${formatDate(pin.date)}</p>` : ''}
                ${pin.notes ? `<p><strong>Notes:</strong> ${pin.notes}</p>` : ''}
                <p class="coordinates">${pin.lat.toFixed(4)}, ${pin.lng.toFixed(4)}</p>
                <button class="btn btn-remove" onclick="removePin(${pin.id})">Remove</button>
            </div>
        `).join('');
}

// Update pin count
function updatePinCount() {
    document.getElementById('pinCount').textContent = pins.length;
}

// Event listeners
document.addEventListener('DOMContentLoaded', () => {
    initMap();

    // Pin form submission
    document.getElementById('pinForm').addEventListener('submit', (e) => {
        e.preventDefault();

        if (!currentLatLng) return;

        const pinData = {
            name: document.getElementById('placeName').value,
            lat: currentLatLng.lat,
            lng: currentLatLng.lng,
            date: document.getElementById('visitDate').value,
            notes: document.getElementById('notes').value
        };

        addPin(pinData);
        hidePinModal();
    });

    // Cancel button
    document.getElementById('cancelPin').addEventListener('click', hidePinModal);

    // Clear all button
    document.getElementById('clearAll').addEventListener('click', clearAllPins);

    // Close modal when clicking outside
    document.getElementById('pinModal').addEventListener('click', (e) => {
        if (e.target.id === 'pinModal') {
            hidePinModal();
        }
    });

    // Close modal with Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            hidePinModal();
        }
    });
});
