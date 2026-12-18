# RoyalVows Studio

A complete, automated Indian wedding invitation video generator. Create cinematic wedding invitation videos with a premium Indian aesthetic.

## Features

- **Multi-step Invitation Wizard** - Guided creation of wedding invitations
- **Royal Burgundy Template** - Cinematic vertical video (1080x1920, 30 FPS, ~55 seconds)
- **Photo & Media Upload** - Support for couple, bride, groom photos and background music
- **Multiple Events** - Haldi, Mehendi, Sangeet, Wedding, Reception, and custom events
- **Real-time Preview** - Remotion Player integration for live preview
- **Automated Rendering** - Background video rendering using Remotion CLI
- **Local-First Architecture** - No cloud dependencies, all data stored locally

## Tech Stack

### Frontend
- React 18 + TypeScript + Vite
- Tailwind CSS for styling
- React Router for navigation
- React Hook Form + Zod for form validation
- Remotion Player for video preview
- TanStack Query for data fetching

### Backend
- FastAPI (Python 3.11+)
- SQLAlchemy + SQLite
- Pydantic for validation
- Uvicorn ASGI server

### Video Engine
- Remotion for programmatic video creation
- FFmpeg for encoding
- Custom React components for each scene

## Project Structure

```
royalvows-studio/
├── apps/
│   ├── web/                 # React frontend
│   │   └── src/
│   │       ├── components/  # Reusable UI components
│   │       ├── pages/       # Page components
│   │       ├── layouts/     # Layout components
│   │       ├── hooks/       # Custom React hooks
│   │       ├── services/    # API services
│   │       ├── types/       # TypeScript types
│   │       └── features/    # Feature-specific modules
│   │
│   └── api/                 # FastAPI backend
│       └── app/
│           ├── api/         # API routes
│           ├── core/        # Core configuration
│           ├── database/    # Database setup
│           ├── models/      # SQLAlchemy models
│           ├── schemas/     # Pydantic schemas
│           └── services/    # Business logic
│
├── packages/
│   └── video-engine/        # Remotion video engine
│       └── src/
│           ├── compositions/
│           ├── templates/
│           ├── scenes/
│           ├── components/
│           └── config/
│
├── assets/                  # Static assets
├── storage/                 # Local file storage
├── docker-compose.yml
├── package.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 20+
- Python 3.11+
- FFmpeg
- npm/yarn/pnpm

### Installation

1. **Clone and install dependencies:**
   ```bash
   # Root dependencies
   npm install
   
   # Frontend dependencies
   cd apps/web && npm install
   
   # Backend dependencies
   cd ../api && pip install -r requirements.txt
   
   # Video engine dependencies
   cd ../../packages/video-engine && npm install
   ```

2. **Build the video engine:**
   ```bash
   cd packages/video-engine
   npm run build
   ```

3. **Start development servers:**
   ```bash
   # From root directory
   npm run dev
   ```
   
   This starts:
   - Frontend: http://localhost:13301
   - Backend API: http://localhost:13801
   - API Docs: http://localhost:13801/docs

### Using Docker

```bash
docker-compose up --build
```

## Usage

1. **Open the dashboard** at http://localhost:13301
2. **Click "New Invitation"** to start the wizard
3. **Fill in the details:**
   - Couple names and photos
   - Family details and invitation message
   - Wedding date, time, and venue
   - Ceremony events (Haldi, Mehendi, Sangeet, etc.)
   - Select template and language
4. **Preview** your invitation video
5. **Click "Generate Video"** to render
6. **Download** the finished MP4

## Royal Burgundy Template

The Royal Burgundy template includes 7 cinematic scenes:

1. **Royal Opening** (6s) - Palace doors opening with gold particles
2. **Ganesh Blessing** (6s) - Traditional Ganesh illustration with floral mandala
3. **Couple Introduction** (9s) - Bride & groom names with decorative ampersand
4. **Couple Photos** (8s) - Ken Burns zoom on couple photo with romantic text
5. **Wedding Ceremonies** (11s) - Dynamic event cards for all ceremonies
6. **Wedding Details** (9s) - Date, time, venue with elegant animations
7. **Final Invitation** (6s) - Family message with closing ornament

**Output:** 1080x1920 MP4, H.264, AAC audio, ~55 seconds

## API Endpoints

### Projects
- `GET /api/projects` - List projects
- `POST /api/projects` - Create project
- `GET /api/projects/{id}` - Get project
- `PUT /api/projects/{id}` - Update project
- `DELETE /api/projects/{id}` - Delete project

### Media
- `POST /api/projects/{id}/media` - Upload media
- `GET /api/projects/{id}/media` - List project media
- `DELETE /api/projects/{id}/media/{media_id}` - Delete media

### Events
- `GET /api/projects/{id}/events` - List events
- `POST /api/projects/{id}/events` - Create event
- `PUT /api/projects/{id}/events/{event_id}` - Update event
- `DELETE /api/projects/{id}/events/{event_id}` - Delete event

### Templates
- `GET /api/templates` - List templates
- `GET /api/templates/{id}` - Get template

### Rendering
- `POST /api/renders` - Start render
- `GET /api/renders/{id}` - Get render status
- `GET /api/projects/{id}/renders` - List project renders
- `GET /api/renders/{id}/download` - Download rendered video

## Development

### Running Tests

```bash
# Frontend tests
cd apps/web && npm test

# Backend tests
cd apps/api && pytest

# Video engine tests
cd packages/video-engine && npm test
```

### Building for Production

```bash
# Build video engine
cd packages/video-engine && npm run build

# Build frontend
cd apps/web && npm run build

# Backend is ready to run with uvicorn
cd apps/api && uvicorn app.main:app --host 0.0.0.0 --port 13801
```

## Asset Generation

Assets are created using free tools:
- **Inkscape** - SVG illustrations and ornaments
- **GIMP** - Image editing and textures
- **Blender** - 3D elements (optional)
- **CSS/SVG** - Programmatic decorative elements

See `assets/` directory for source files.

## License

MIT License - see LICENSE file for details.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## Support

For issues and feature requests, please use the GitHub issue tracker.