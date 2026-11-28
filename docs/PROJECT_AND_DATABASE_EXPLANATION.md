# Project Explanation

## 1. Problem and solution
Students lose belongings (ID cards, calculators, bottles) and others find them, but there is no single place to connect both sides. The portal gives every report a record in a database, lets anyone search it, and automatically suggests which lost and found reports may belong together.

## 2. Architecture (how the parts talk)
```
Browser (HTML + CSS + JavaScript)
    |   fetch() calls with JSON / FormData
    v
Express.js server  ->  routes -> middleware -> controllers
    |                                   |
    |                                   v
    |                           utils (matching, status, validation)
    v
Mongoose models  ->  MongoDB database  (users, items, matches, notifications, sessions)
```
This is called the **MVC-style** pattern: *Models* (database shape), *Views* (HTML pages) and *Controllers* (logic). The browser never touches the database directly; it only calls the REST API.

## 3. Database design (MongoDB + Mongoose)
MongoDB stores documents (like JSON objects) in collections. Mongoose defines the shape (schema) and validation for each collection.

### users
| Field | Type | Notes |
|---|---|---|
| name | String | required |
| email | String | unique, lowercase |
| studentId | String | unique, uppercase |
| passwordHash | String | bcrypt hash, **never** sent to the browser |
| role | `user` / `admin` | default `user` |
| createdAt | Date | |

### items (lost and found reports in one collection)
| Field | Type | Notes |
|---|---|---|
| type | `Lost` / `Found` | which kind of report |
| itemName, category, description | String | category is one of the 9 allowed values |
| image | String | file name saved in `public/uploads` |
| location | String | where lost / found |
| date | Date | when lost / found |
| contactInfo | String | email or phone |
| finderName | String | found reports only |
| user | ObjectId -> users | who reported it |
| status | `Lost, Found, Potential Match, Claimed, Resolved` | workflow state |
| recovered, recoveredAt | Boolean, Date | recovery status |
| createdAt | Date | used for "latest first" |

### matches
| Field | Type | Notes |
|---|---|---|
| lostItem, foundItem | ObjectId -> items | a unique pair |
| score | Number 0-100 | |
| reasons | [String] | why it was suggested |
| status | `Suggested, Confirmed, Rejected, Expired` | |

### notifications
| Field | Type | Notes |
|---|---|---|
| user | ObjectId -> users | receiver |
| message | String | |
| type | `match, status, admin, info` | |
| read | Boolean | |
| createdAt | Date | |

Sessions are stored by `connect-mongo` in a `sessions` collection.

**Relationships:** one user has many items; one item can have many matches; one user has many notifications. References use `ObjectId` (similar to a foreign key).

## 4. Smart matching algorithm
Every time a report is created or edited, it is compared with all active reports of the opposite type (lost vs found) from *other* students. Each pair gets a score out of 100:

| Rule | Points | How |
|---|---|---|
| Category | 25 | same category = 25 ("Other" = 5) |
| Name | 25 | share of common words in the item names |
| Keywords | 20 | common words in name + description (stop words removed, simple plural handling) |
| Location | 15 | share of common words in the locations |
| Date | 15 | full points for the same day, reduced linearly until 14 days apart; lower if found before lost |

If the score is **40 or more** (`MATCH_THRESHOLD`), a `Match` is stored, both students get a notification and both reports become **Potential Match**. The label is always "Potential Match Found" because the result is only a suggestion. Students confirm or reject it.

## 5. Security measures
- Passwords are hashed with **bcrypt** (10 rounds); hashes are removed from all JSON responses.
- Input validation on the server for every form (never trust the browser).
- Sessions stored in MongoDB; cookie is `httpOnly`, `sameSite=lax`; a new session id is created at login (prevents session fixation).
- `requireAuth` and `requireAdmin` middleware protect routes; the admin page redirects non-admins.
- Only the owner (or admin) can edit/delete a report.
- Uploads: only JPG/PNG/WEBP/GIF, max 3 MB, random file names, and the file's first bytes are checked to confirm it is really an image.
- All text shown in the browser is HTML-escaped (prevents XSS); search text is regex-escaped (prevents regex injection).
- Contact details are visible only to logged-in students.
- Security headers (CSP, nosniff, frame deny), cross-origin POST blocking, and a login rate limit.

## 6. Pages
Home, Lost Items, Found Items, Search, Item details, Report Lost, Report Found, Register, Login, Student Dashboard, Admin Login, Admin Dashboard.
