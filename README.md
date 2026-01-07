# Yamabiko Extension

A Raycast extension that creates an echo effect by playing back your microphone input with a delay. "Yamabiko" (やまびこ) is the Japanese word for "echo."

## Features

### 1. Check Microphone (View Mode)
Launch and control Yamabiko with a visual interface to adjust delay settings.
- Customize delay time in milliseconds
- Real-time status monitoring
- Automatically stops when window is closed

### 2. Toggle Yamabiko (No-View Mode)
Instantly toggle Yamabiko on/off without any UI.
- One-click toggle action
- Uses previously configured delay (default: 300ms)
- Perfect for keyboard shortcut assignment

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start development mode:
   ```bash
   npm run dev
   ```

3. Open Raycast and search for `Check Microphone` or `Toggle Yamabiko`

## Tech Stack

- **Raycast API**: Extension framework
- **Swift (AVFoundation)**: Audio engine for delay processing
- **TypeScript + React**: UI and logic
- **Cache API**: Process management and state persistence

## File Structure

- `package.json`: Extension manifest and dependencies
- `src/check-microphone.tsx`: View mode main command
- `src/toggle-yamabiko.tsx`: No-view mode toggle command
- `src/utils/process-manager.ts`: Background process manager
- `assets/yamabiko.swift`: Swift script for audio delay processing
- `tsconfig.json`: TypeScript configuration

## License

MIT
