# Location-Based Data Filtering Implementation

## Overview
Enhanced Admin Dashboard to support location-based data filtering using UserLocationMapping table. Users can only access data for locations mapped to them.

## Backend Implementation

### 1. New Route: `/api/users/me/locations`
**File:** `backend/routes/users.js`

Returns locations mapped to the logged-in user:
```sql
SELECT pl.Id as id, pl.Name as name
FROM ParkingLocationMaster pl
JOIN UserLocationMapping ulm ON pl.Id = ulm.LocationId
WHERE ulm.UserId = $1 AND pl.IsActive = TRUE
ORDER BY pl.Name ASC
```

### 2. Location Validator Utility
**File:** `backend/utils/locationValidator.js`

Two main functions:
- `validateLocationAccess(userId, locationId)` - Validates user access to location
- `buildLocationFilter(userLocationIds, locationId, paramIndex)` - Builds SQL filter clause

**Security:**
- Always validates locationId against UserLocationMapping
- Returns empty results if user has no mapped locations
- Prevents access to unmapped locations

### 3. Updated Dashboard Routes
All dashboard endpoints now:
1. Validate location access using `validateLocationAccess()`
2. Build location filter using `buildLocationFilter()`
3. Apply filter to SQL queries

**Updated Endpoints:**
- `GET /api/dashboard/stats?locationId=`
- `GET /api/dashboard/recent-transactions?locationId=`
- `GET /api/dashboard/parking-status?locationId=`
- `GET /api/dashboard/whatsapp-stats?locationId=`
- `GET /api/dashboard/return-requests?locationId=`
- `GET /api/dashboard/analytics?locationId=`

**Filtering Logic:**
- If `locationId` provided → Filter by specific location (validated)
- If `locationId` is null → Filter by all user's mapped locations
- If user has no locations → Return empty results

## Frontend Implementation

### 1. Auth Store Updates
**File:** `admin-web/src/stores/auth.js`

**New State:**
- `userLocations` - Array of locations mapped to user
- `selectedLocationId` - Currently selected location ID

**New Actions:**
- `fetchUserLocations()` - Fetches user's mapped locations
- `setSelectedLocationId(locationId)` - Sets selected location and updates localStorage

**Behavior:**
- Fetches locations after login
- Auto-selects location if user has only one location
- Persists selectedLocationId in localStorage

### 2. Header Component Updates
**File:** `admin-web/src/components/Header.vue`

**Changes:**
- Location dropdown moved next to profile avatar (top-right)
- Shows only user's mapped locations
- "All Locations" option only shown if user has multiple locations
- Emits `location-changed` event on selection change

**UI:**
```vue
<select v-model="selectedLocationId">
  <option v-if="userLocations.length > 1" value="">All Locations</option>
  <option v-for="loc in userLocations" :value="loc.id">{{ loc.name }}</option>
</select>
```

### 3. Dashboard Component Updates
**File:** `admin-web/src/views/Dashboard.vue`

**Changes:**
- Watches `authStore.selectedLocationId` for changes
- Listens to `location-changed` event from header
- Automatically refreshes all dashboard data when location changes
- Location filter dropdown uses user's mapped locations

**Data Refresh:**
When location changes, automatically refreshes:
- Stats
- Parking Status
- Recent Transactions
- Analytics
- WhatsApp Stats
- Return Requests

### 4. Dashboard Store Updates
**File:** `admin-web/src/stores/dashboard.js`

**Changes:**
- All fetch methods accept `locationId` parameter
- `fetchWhatsappStats()` now accepts locationId
- `refreshAll()` passes locationId to all fetch methods

## Security Features

1. **Backend Validation:**
   - Every request validates locationId against UserLocationMapping
   - Returns 403 if user tries to access unmapped location
   - Prevents SQL injection with parameterized queries

2. **Frontend Protection:**
   - Dropdown only shows user's mapped locations
   - Cannot manually enter invalid locationId
   - Auto-refresh ensures data consistency

## Usage Flow

1. **User Login:**
   - System fetches user's mapped locations
   - If single location → auto-selects it
   - If multiple locations → shows "All Locations" option

2. **Location Selection:**
   - User selects location from header dropdown
   - `selectedLocationId` updated in auth store
   - Dashboard automatically refreshes with filtered data

3. **Data Filtering:**
   - All API calls include `locationId` query parameter
   - Backend validates and filters data accordingly
   - Frontend displays filtered results

## Database Schema

**UserLocationMapping Table:**
```sql
CREATE TABLE UserLocationMapping (
    Id SERIAL PRIMARY KEY,
    UserId INT NOT NULL,
    LocationId INT NOT NULL,
    AssignedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ulm_user FOREIGN KEY (UserId) REFERENCES UserMaster(Id),
    CONSTRAINT fk_ulm_location FOREIGN KEY (LocationId) REFERENCES ParkingLocationMaster(Id),
    CONSTRAINT uq_user_location UNIQUE (UserId, LocationId)
);
```

## Testing Checklist

- [ ] User with single location sees only that location
- [ ] User with multiple locations sees "All Locations" option
- [ ] Selecting location filters all dashboard data
- [ ] "All Locations" shows aggregated data for all user locations
- [ ] User cannot access unmapped locations (403 error)
- [ ] Location persists after page refresh
- [ ] Dashboard refreshes automatically on location change

## API Examples

**Get User Locations:**
```bash
GET /api/users/me/locations
Authorization: Bearer <token>

Response:
{
  "success": true,
  "data": [
    { "id": 1, "name": "City Mall Parking" },
    { "id": 2, "name": "Taj Hotel Parking" }
  ]
}
```

**Get Dashboard Stats (Filtered):**
```bash
GET /api/dashboard/stats?locationId=1
Authorization: Bearer <token>

Response:
{
  "success": true,
  "data": {
    "totalLocations": 1,
    "availableSlots": 45,
    "occupiedSlots": 95,
    "activeParkings": 12,
    "totalVehicles": 250
  }
}
```

## Notes

- Location filtering is applied at the database level for performance
- All queries use parameterized statements to prevent SQL injection
- Location access is validated on every request
- Frontend and backend stay in sync through event-driven updates
