# Election Management System

Database application developed for `BCSE302L - Database System` using `React`, `Express`, and `MySQL`.

## Features

- View all citizen records
- Navigate to first record
- Navigate to last record
- Search by name, phone, or Aadhaar number
- Insert, update, and delete citizen data
- Eligibility processing report based on voter age and registration status

## Project Structure

- `client/` - React front end
- `server/` - Express and MySQL API
- `database.sql` - schema and sample data

## Setup

1. Create the database using `database.sql`.
2. Copy `server/.env.example` to `server/.env` and update MySQL credentials.
3. Install dependencies:

```bash
cd client
npm install
cd ../server
npm install
```

4. Start the backend:

```bash
cd server
npm run dev
```

5. Start the frontend:

```bash
cd client
npm run dev
```

## Suggested Report Sections

- Project description
- ER diagram and schema explanation
- Front-end design screenshots
- Source code overview
- Output screenshots for CRUD, search, navigation, and eligibility report
