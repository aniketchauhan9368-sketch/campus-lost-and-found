# Viva Questions and Answers

**1. What is your project about?**
It is a web portal for a college campus where students report lost items and found items, search them, get suggested matches and mark items as recovered. An administrator manages users and reports.

**2. Which technologies did you use and why?**
HTML/CSS/JavaScript for the interface, Node.js as the runtime, Express.js as the web framework, MongoDB as the database with Mongoose as ODM, express-session for login sessions, bcryptjs for passwords and Multer for image upload. JavaScript is used on both frontend and backend, so one language is enough.

**3. What is Node.js?**
A runtime that lets us run JavaScript outside the browser, on the server. It is fast for web apps because it handles many requests without blocking (event-driven, non-blocking I/O).

**4. What is Express.js?**
A small framework on top of Node.js that makes routing (URL -> function), middleware and JSON handling easy.

**5. What is MongoDB? How is it different from MySQL?**
MongoDB is a NoSQL document database. Data is stored as flexible JSON-like documents in collections instead of rows in tables, and no fixed schema or joins are needed. MySQL is relational with tables, rows and joins.

**6. What is Mongoose / ODM?**
Mongoose is an Object Data Modeling library. It lets us define schemas (field types, required, unique) and gives methods like `find`, `create`, `save`.

**7. Explain your database collections.**
`users`, `items` (both lost and found, separated by the `type` field), `matches` (a lost-found pair with score), `notifications`. See `docs/PROJECT_AND_DATABASE_EXPLANATION.md`.

**8. Why did you keep lost and found items in one collection?**
They have almost the same fields, so one collection avoids duplicate code and makes searching and matching simpler. The `type` field tells them apart.

**9. What is a REST API?**
A way to communicate over HTTP using URLs and methods: GET (read), POST (create), PUT/PATCH (update), DELETE (delete). The frontend calls these URLs with `fetch` and receives JSON.

**10. What is middleware?**
A function that runs between the request and the final controller, for example `requireAuth` (checks login), `uploadImage` (handles the file) and `errorHandler`.

**11. Explain MVC in your project.**
Models are in `models/`, views are the HTML files in `views/`, controllers in `controllers/`. Routes connect URLs to controllers.

**12. How does registration and login work?**
Registration validates the input, checks duplicates, hashes the password with bcrypt and saves the user. At login we compare the typed password with the hash using `bcrypt.compare`. If correct, the user id is stored in the session.

**13. What is a session? How is it different from JWT?**
A session keeps the login state on the server (here in MongoDB); the browser holds only a cookie with a session id. A JWT is a signed token kept by the client. We used sessions because the project asked for session-based authentication and they are easy to cancel on logout.

**14. Why hash passwords? Why bcrypt?**
So that even if the database leaks, real passwords are not exposed. bcrypt adds a random salt and is deliberately slow, which makes guessing attacks hard. Hashing cannot be reversed; encryption can.

**15. How does image upload work?**
The form sends `multipart/form-data`. Multer saves the file to `public/uploads` with a random name. We allow only image types, limit the size to 3 MB, check the file's first bytes and save only the file name in MongoDB.

**16. Explain the smart matching system.**
For each new report we compare it with the opposite type and give a score out of 100: category 25, name 25, keywords 20, location 15, date 15. A score of 40 or more creates a "Potential Match" and notifies both students. It is a suggestion only; students verify it.

**17. Is this artificial intelligence?**
No. It is a rule-based scoring algorithm (keyword similarity). It could be improved later with machine learning or image comparison.

**18. What are the item statuses?**
Lost, Found, Potential Match, Claimed, Resolved. Resolved items are removed from public lists and counted as recovered.

**19. How is search implemented?**
The `q` text is split into words; every word must appear in the name, category, description or location (case-insensitive regex). Filters for type, category and location are added, and results are paginated with `skip` and `limit`.

**20. How did you secure the application?**
Password hashing, server-side validation, protected routes, owner checks for edit/delete, admin-only routes, upload restrictions, HTML escaping against XSS, escaped regex, security headers, same-origin check and a login rate limit.

**21. What is XSS and how do you prevent it?**
Cross-site scripting is injecting JavaScript through user text. We escape every user text with an `esc()` function before showing it and use a Content-Security-Policy that blocks inline scripts.

**22. What is CSRF?**
An attack where another website makes your browser send a request with your cookie. We reduce it with `sameSite=lax` cookies and by rejecting POST/PUT/DELETE requests whose `Origin` is a different site.

**23. How is the admin different from a user?**
The user document has `role: 'admin'`. Admin routes use `requireAdmin` middleware and the admin page redirects other users. The first admin is created from `.env`.

**24. What is `.env` and why use it?**
A file for secrets and settings (database address, session secret, admin password) kept outside the code. It must not be shared publicly, so it is listed in `.gitignore`.

**25. What is `package.json`?**
It lists the project name, scripts (`npm start`) and dependencies. `npm install` downloads them into `node_modules`.

**26. What does `app.use()` do?**
It registers middleware or a router that runs for every matching request.

**27. What is `async/await`?**
A readable way to wait for slow operations such as database queries without blocking the server.

**28. How do you handle errors?**
Controllers throw `AppError` with a status and message. An error-handling middleware converts every error to JSON such as `{ "message": "..." }`, which the frontend shows in a friendly alert or toast.

**29. How is the website responsive?**
CSS Grid/Flexbox, relative units and media queries (breakpoints at 960px, 820px and 640px); on phones the menu becomes a hamburger button.

**30. What are the limitations and future scope?**
Rule-based matching only; notifications inside the portal only. Future: email/SMS alerts, image similarity, QR-tagged belongings, mobile app, college email verification (OTP), chat between finder and owner.

**31. What happens when a student deletes a report?**
The report, its image file and its matches are deleted, and the other side's report returns to Lost/Found if it has no other suggestions.

**32. How did you test the project?**
I tested every feature manually using the checklist in the README: registration, login, forms, upload restrictions, search, matching, dashboards and admin actions, plus access checks (a user cannot delete another user's report or open admin APIs).
