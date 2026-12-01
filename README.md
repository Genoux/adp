# ARAM Draft Pick (ADP)

A real-time draft application for League of Legends ARAM matches, enabling teams to strategically pick and ban champions in a competitive format.

## Live Demo

**Live Application:** [https://haq-draft.vercel.app](https://haq-draft.vercel.app)

## Overview

ADP transforms casual ARAM games into strategic draft experiences with:

- **Real-time multiplayer drafting** with Socket.IO
- **Team-based champion selection** with pick/ban phases
- **Live timer management** for each draft phase
- **Responsive UI** built with Next.js and Tailwind CSS
- **Champion data integration** from Riot Games API

## Tech Stack

- **Frontend:** Next.js 14, TypeScript, Tailwind CSS
- **Backend:** Node.js, Express, Socket.IO
- **Database:** PostgreSQL (Neon)
- **Deployment:** Vercel (frontend), Render (backend)
- **State Management:** Zustand
- **Real-time:** Socket.IO WebSocket connections

## Repository

- [`adp-frontend`](adp-frontend): Next.js app (rooms, lobby, draft and spectator views)
- [`adp-backend`](adp-backend): Express + Socket.IO server that owns the draft state, turn timers and database writes

## Key Features

- **Room Creation:** Generate unique draft rooms for teams
- **Live Drafting:** Real-time pick/ban phases with turn timers
- **Champion Pool:** Browse and select from League of Legends champions
- **Team Management:** 2-team draft with spectator mode

## Screenshots

### Room Creation

<img width="3022" height="1692" alt="room" src="https://github.com/user-attachments/assets/baf259dd-b7b1-418b-9346-83ce423b7b95" />

### Planning Phase

<img width="2981" height="1657" alt="planning" src="https://github.com/user-attachments/assets/0fa9f8e0-4627-42f6-8bcc-d1dd65a78074" />

### Draft Phase

<img width="3019" height="1723" alt="CleanShot 2025-07-17 at 11 44 10@2x" src="https://github.com/user-attachments/assets/2bd87168-02be-4ad7-af67-f773a85f8913" />


