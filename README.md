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

## Setup on macOS

### 1. Install prerequisites

- Install `Node.js` (which includes `npm`) from [nodejs.org](https://nodejs.org/) or with Homebrew:

```bash
brew install node
```

- Install `MySQL` with Homebrew:

```bash
brew install mysql
brew services start mysql
```

### 2. Create the database

From the project root, run:

```bash
mysql -u root < database.sql
```

If your MySQL user has a password:

```bash
mysql -u root -p < database.sql
```

### 3. Configure the backend

Copy the example environment file:

```bash
cp server/.env.example server/.env
```

Then update `server/.env` with your MySQL credentials:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=election_management
```

### 4. Install dependencies

```bash
cd client
npm install
cd ../server
npm install
```

### 5. Start the backend

```bash
cd server
npm run dev
```

The API will run on `http://localhost:5000`.

### 6. Start the frontend

Open a second terminal window:

```bash
cd client
npm run dev
```

The frontend will run on `http://localhost:5173`.

## Notes

- The frontend is already configured to call `http://localhost:5000/api`.
- If `mysql` is not found after installing with Homebrew, restart Terminal and try again.
- The seeded database now includes more constituencies, polling stations, and sample citizens so the UI looks less empty on first run.

## Suggested Report Sections

- Project description
- ER diagram and schema explanation
- Front-end design screenshots
- Source code overview
- Output screenshots for CRUD, search, navigation, and eligibility report
