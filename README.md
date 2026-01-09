# US Map Visit Tracker

An interactive web application for tracking places you've visited across the United States. Click anywhere on the map to add a pin with details about your visit!

## Features

- **Interactive Map**: Click anywhere on the US map to add pins
- **Visit Details**: Add name, date, and notes for each location
- **Persistent Storage**: Your pins are saved locally and persist across sessions
- **Pin Management**: View all your pins in a sidebar, remove individual pins, or clear all at once
- **Responsive Design**: Works on desktop and mobile devices
- **Beautiful UI**: Modern, colorful interface with smooth animations

## Getting Started

### Quick Start

Simply open `index.html` in your web browser. No installation or build process required!

### Using the Application

1. **Add a Pin**: Click anywhere on the map where you've visited
2. **Fill in Details**: Enter the place name, visit date (optional), and any notes
3. **Save**: Click "Save Pin" to add it to your map
4. **View Pins**: All your pins appear in the sidebar on the right
5. **Remove Pins**: Click "Remove" on any pin in the sidebar to delete it
6. **Clear All**: Use the "Clear All Pins" button to remove all pins at once

### How It Works

- **Map**: Uses Leaflet.js for the interactive map with OpenStreetMap tiles
- **Storage**: All pin data is stored in your browser's localStorage
- **Privacy**: Everything runs locally in your browser - no data is sent to any server

## Technology Stack

- HTML5
- CSS3 (with responsive design)
- Vanilla JavaScript (no frameworks)
- Leaflet.js (mapping library)
- OpenStreetMap (map tiles)

## Browser Compatibility

Works in all modern browsers:
- Chrome/Edge (recommended)
- Firefox
- Safari
- Opera

## Data Storage

Your pins are stored in your browser's localStorage. To backup or transfer your data:

1. Open browser developer tools (F12)
2. Go to Console tab
3. Type: `localStorage.getItem('visitedPlaces')`
4. Copy the output to save your data

To restore:
```javascript
localStorage.setItem('visitedPlaces', 'your-saved-data-here')
```

## Customization

You can easily customize the app by editing:

- `styles.css` - Change colors, fonts, layout
- `app.js` - Modify functionality, add features
- `index.html` - Adjust structure, add elements

## Future Enhancements

Possible features to add:
- Export pins to CSV/JSON
- Import pins from file
- Different pin colors/icons for categories
- Search functionality
- Statistics (total visits, states visited, etc.)
- Sharing pins with friends

## License

Free to use and modify for personal or commercial projects.

## Support

For issues or suggestions, please open an issue on the GitHub repository.
