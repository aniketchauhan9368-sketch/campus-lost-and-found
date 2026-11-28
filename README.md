<<<<<<< HEAD
# The Campus Lost and Found Portal

A web application where college students can **report lost items, report found items, search the listings, get "Potential Match" suggestions, and mark items as recovered**. An administrator can manage users and reports.

**Technology:** HTML5, CSS3, JavaScript (frontend) | Node.js + Express.js (backend) | MongoDB + Mongoose (database) | Session-based login | Multer (image upload)

---

## 1. What you need to install (one time only)

| Software | Why you need it | Download |
|---|---|---|
| **Node.js (LTS version)** | Runs the backend server | https://nodejs.org |
| **MongoDB Community Server** | The database | https://www.mongodb.com/try/download/community |
| **Visual Studio Code** | Code editor and terminal | https://code.visualstudio.com |
| Google Chrome (or any browser) | To open the website | - |

### Step 1 - Install Node.js
1. Open https://nodejs.org and download the **LTS** button version.
2. Run the installer and keep clicking **Next** (keep all default options). Finish the installation.
3. **Restart VS Code / your computer** if it was open.
4. Check it worked. Open a terminal (see Step 3) and type:
```
node -v
npm -v
```
You should see version numbers such as `v22.x.x` and `10.x.x`.

### Step 2 - Install MongoDB (Windows)
1. Open the MongoDB download page, choose **Version: latest, Platform: Windows, Package: msi** and download.
2. Run the installer. Choose **Complete** setup.
3. On the "Service Configuration" screen keep **"Install MongoDB as a Service"** ticked (this makes MongoDB start automatically with Windows).
4. Keep **"Install MongoDB Compass"** ticked. Compass is a free window where you can *see* your database tables (collections) - very useful for your viva.
5. Finish the installation.

*Mac users:* install Homebrew, then run `brew tap mongodb/brew`, `brew install mongodb-community` and `brew services start mongodb-community`.

**Check MongoDB is running (Windows):** press `Win + R`, type `services.msc`, press Enter, find **MongoDB Server** and make sure the status says **Running**. If not, right-click it and choose **Start**.

### Step 3 - Open the project in VS Code
1. Unzip the project folder `campus-lost-and-found` (right-click the ZIP, **Extract All**) to a simple place such as `C:\Projects\`.
2. Open VS Code -> **File -> Open Folder...** -> choose the `campus-lost-and-found` folder -> **Select Folder**. (You should see `server.js`, `package.json` etc. in the left panel.)
3. Open the terminal inside VS Code: **Terminal -> New Terminal** (shortcut: Ctrl + `).

### Step 4 - Install the project libraries
Copy and paste this in the VS Code terminal and press Enter (internet needed, takes about a minute):
```
npm install
```

### Step 5 - Create the .env settings file
The `.env` file stores your settings. Create it by copying the example file.

Windows (Command Prompt or PowerShell in the VS Code terminal):
```
copy .env.example .env
```
Mac / Linux:
```
cp .env.example .env
```
Open `.env` in VS Code. For a local computer you can leave everything as it is. Optionally change `SESSION_SECRET` to any long random sentence. The important lines are:
```
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/campus_lost_found
ADMIN_EMAIL=admin@campus.edu
ADMIN_PASSWORD=Admin@12345
AUTO_SEED=true
```
`MONGODB_URI` is how the project connects to MongoDB. The database `campus_lost_found` is created automatically - you do not have to create anything by hand.

### Step 6 - Start the server
```
npm start
```
You should see:
```
MongoDB connected: 127.0.0.1/campus_lost_found
Empty database found - adding demo data...
Campus Lost and Found Portal is running.
Open this address in your browser:  http://localhost:3000
```
**Keep this terminal open** while you use the website. To stop the server press `Ctrl + C`.

### Step 7 - Open the website
Open Chrome and go to **http://localhost:3000**

### Logins you can use (created automatically)
| Role | Email | Password |
|---|---|---|
| Student | `riya@student.edu` | `Student@123` |
| Student | `arjun@student.edu` | `Student@123` |
| Student | `neha@student.edu` | `Student@123` |
| **Administrator** | `admin@campus.edu` | `Admin@12345` (login page: http://localhost:3000/admin-login) |

To restore the demo data at any time (this **deletes everything** and recreates the demo data): `npm run seed`

---

## 2. Troubleshooting

| Problem | Solution |
|---|---|
| `'node' is not recognized` | Node.js is not installed or VS Code was not restarted. Install Node.js, then close and reopen VS Code. |
| `Could not connect to MongoDB ... ECONNREFUSED` | MongoDB is not running. Open `services.msc`, start **MongoDB Server**. Mac: `brew services start mongodb-community`. |
| `Error: listen EADDRINUSE :::3000` | Port 3000 is used by another program. Change `PORT=3001` in `.env` and open http://localhost:3001 |
| `npm install` fails | Check your internet connection and run the command again. |
| Page says "Cannot reach the server" | The server stopped. Run `npm start` again. |
| Fonts look different | Fonts load from Google Fonts. Without internet the site uses a simple default font; everything else works. |
| PowerShell says scripts are disabled | Use **Terminal -> New Terminal**, click the small arrow next to `+` and pick **Command Prompt**. |

---

## 3. How to test every feature (checklist)

1. **Home page** - open http://localhost:3000. Check the hero, recent items, latest lost/found, how it works, statistics and footer.
2. **Search** - type `calculator` in the home search bar and press Search. Try the category and location filters on the Search page.
3. **Lost Items / Found Items** - open the pages from the navbar. Use search, category filter, location filter and the pagination buttons.
4. **Register** - click Register. Try a short password first (see the error), then register correctly. Try registering the same email again (duplicate error).
5. **Logout and Login** - log out from the navbar, log in again. Try a wrong password.
6. **Report Lost Item** - fill the form, upload a small JPG/PNG image, submit. See the success message, then find your item on the Lost Items page.
7. **Report Found Item** - report a found item that looks similar to a lost one (for example a *black calculator*). A **Potential Match Found** message appears.
8. **Smart matching** - open **Dashboard -> Possible matches**. You will see the similarity score and the reasons. Click *Yes, this looks right* or *Not a match*.
9. **Notifications** - open **Dashboard -> Notifications** (also the bell link in the navbar). Mark one as read, then mark all as read.
10. **Dashboard** - see your profile, **My lost reports / My found reports**. Try *Edit*, *Mark claimed*, *Mark recovered* and *Delete*.
11. **Recovered items** - after *Mark recovered* the item disappears from the public lists and the "Items recovered" counter goes up.
12. **Security** - open http://localhost:3000/dashboard while logged out (you are sent to Login). Try uploading a `.txt` file renamed to `.jpg` (rejected).
13. **Admin** - go to http://localhost:3000/admin-login and log in as the administrator. Check **Overview** statistics, **Reports** (search, change status, mark recovered, delete), **Users** (make admin/student, delete), **Potential matches** (generate now), **Send update** (a message appears in the student's notifications).

---

## 4. Project structure

```
campus-lost-and-found/
├── server.js                  Starts Express, sessions, routes and MongoDB
├── package.json               Project libraries and the npm scripts
├── .env.example               Settings template (copy to .env)
├── config/
│   ├── db.js                  MongoDB connection
│   └── constants.js           Categories, statuses, match threshold
├── models/                    Mongoose schemas (database design)
│   ├── User.js   Item.js   Match.js   Notification.js
├── controllers/               The actual logic of each feature
│   ├── authController.js      register / login / logout / current user
│   ├── itemController.js      create, list, search, update, delete, status
│   ├── matchController.js     show / confirm / reject matches
│   ├── notificationController.js
│   ├── adminController.js     statistics, users, reports, updates
│   └── statsController.js     public numbers for the home page
├── routes/                    URL -> controller mapping (REST API)
├── middleware/
│   ├── auth.js                loads the user, protects routes (login / admin)
│   ├── upload.js              Multer image upload + safety checks
│   ├── security.js            headers, same-origin check, rate limit
│   └── errorHandler.js        friendly error messages
├── utils/
│   ├── matcher.js             the scoring algorithm (smart matching)
│   ├── matchService.js        finds and saves matches
│   ├── itemService.js         status changes and safe deletion
│   └── validators.js          input validation
├── seed/                      demo data (seedData.js, seed.js)
├── views/                     HTML pages (index, login, dashboard, admin ...)
├── public/
│   ├── css/style.css          the whole design
│   ├── js/                    app.js (shared) + one script per page
│   ├── images/                logo
│   └── uploads/               uploaded item photos
└── docs/                      API documentation, database + project explanation, viva Q&A
```

More documents: [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md), [`docs/PROJECT_AND_DATABASE_EXPLANATION.md`](docs/PROJECT_AND_DATABASE_EXPLANATION.md), [`docs/VIVA_QUESTIONS.md`](docs/VIVA_QUESTIONS.md).

## 5. Item status workflow

`Lost / Found` -> (matching finds a similar report) -> `Potential Match` -> (both students confirm) -> `Claimed` -> (item handed over) -> `Resolved` (shown as **Recovered**).
Resolved items are removed from the public lists and counted in the statistics. An owner or the admin can also set a status manually.

## 6. Known limits (honest notes for your report)
- Matching is a simple keyword/score method, not artificial intelligence. It only **suggests**; students must verify.
- Notifications appear inside the portal only (no email or SMS).
- Uploaded images are stored on the server's disk (`public/uploads`).
- For a real deployment you would add HTTPS, a stronger rate limiter and email verification.
=======
# campus-lost-and-found
Campus Lost and Found Portal -BCA Project
>>>>>>> 2c111cdcbf014192d2e72c1ebbb91b8603b19820
