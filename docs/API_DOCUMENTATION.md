# REST API Documentation

Base URL: `http://localhost:3000/api`  |  Data format: JSON (image uploads use `multipart/form-data`)
Login is cookie based (session). Errors always look like `{ "message": "Friendly text" }` with an HTTP status code (400 invalid input, 401 not logged in, 403 not allowed, 404 not found, 409 duplicate, 429 too many attempts).

Access: **Public** = anyone, **User** = logged in, **Admin** = administrator only.

## Authentication - `/api/auth`
| Method | URL | Access | Body | Description |
|---|---|---|---|---|
| POST | `/auth/register` | Public | `name, email, studentId, password, confirmPassword` | Creates an account (password hashed with bcrypt) and logs in. 409 if email or student ID exists. |
| POST | `/auth/login` | Public | `email, password` | Starts a session. |
| POST | `/auth/admin-login` | Public | `email, password` | Same, but only accepts accounts with role `admin`. |
| POST | `/auth/logout` | User | - | Destroys the session. |
| GET | `/auth/me` | Public | - | Returns `{ user }` or `{ user: null }`. |

## Items - `/api/items`
Item JSON: `id, type (Lost/Found), itemName, category, description, image, location, date, finderName, status, recovered, createdAt, contactInfo, isOwner`. `contactInfo` is `null` unless the viewer is logged in.

| Method | URL | Access | Description |
|---|---|---|---|
| GET | `/items` | Public | List + search. Query: `type=lost|found`, `q` (words), `category`, `location`, `status`, `page`, `limit` (default 9). Latest first. Resolved items are hidden unless `includeResolved=true`. Returns `{ items, page, pages, total }`. |
| GET | `/items/mine` | User | All reports of the logged-in user. |
| GET | `/items/:id` | Public | Details of one item. |
| POST | `/items/lost` | User | Create lost report. multipart fields: `itemName, category, description, date, location, contactInfo, image(optional)`. |
| POST | `/items/found` | User | Create found report. Same fields plus `finderName`. Runs the matching. |
| PUT | `/items/:id` | Owner/Admin | Edit a report (image optional). Re-runs the matching. |
| PATCH | `/items/:id/status` | Owner/Admin | Body `{ "status": "Claimed" | "Resolved" | "Lost"/"Found" }`. |
| DELETE | `/items/:id` | Owner/Admin | Deletes the report, its image and its matches. |

Categories: Electronics, ID Cards, Books and Notes, Bags, Clothing, Accessories, Water Bottles, Keys, Other. Images: JPG/PNG/WEBP/GIF, max 3 MB.

## Matching - `/api/matches`
| Method | URL | Access | Description |
|---|---|---|---|
| GET | `/matches/mine` | User | Suggested/confirmed matches that involve my reports (with score and reasons). |
| PATCH | `/matches/:id` | Participant/Admin | Body `{ "status": "Confirmed" | "Rejected" }`. Confirm sets both reports to *Claimed* and notifies the other student. |
| POST | `/matches/generate/:itemId` | Owner/Admin | Re-check one report. |
| POST | `/matches/generate` | Admin | Re-check all active reports. |

## Notifications - `/api/notifications` (User)
| Method | URL | Description |
|---|---|---|
| GET | `/notifications` | My latest 50 notifications + `unread` count. |
| PATCH | `/notifications/:id/read` | Mark one as read. |
| PATCH | `/notifications/read-all` | Mark all as read. |

## Public statistics
| GET | `/stats` | Public | `{ users, lost, found, resolved }` for the home page. |

## Admin - `/api/admin` (Admin only)
| Method | URL | Description |
|---|---|---|
| GET | `/admin/stats` | `totalUsers, totalLost, totalFound, totalResolved, activeReports, openMatches, byCategory`. |
| GET | `/admin/users?q=` | List/search users (with number of reports). |
| PATCH | `/admin/users/:id/role` | Body `{ "role": "user" | "admin" }` (not for yourself). |
| DELETE | `/admin/users/:id` | Delete a user with all their reports. |
| GET | `/admin/items?q&type&status&page` | All reports including resolved ones. |
| PATCH | `/admin/items/:id/status` | Body `{ "status": "Lost|Found|Potential Match|Claimed|Resolved" }`. |
| DELETE | `/admin/items/:id` | Delete a duplicate or inappropriate report (owner is notified). |
| GET | `/admin/matches` | Latest 100 matches. |
| POST | `/admin/notify` | Body `{ "userId": "<id>" or "all", "message": "..." }` - sends an administrator update. |
