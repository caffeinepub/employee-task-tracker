# Employee Task Tracker

## Current State
The app has three tabs:
- **Daily Entry Tab**: Form for employees to log work day details (employee name, date, WFH/WFO, project, task category, description, hours, AI tool usage). No leave entry support.
- **Dashboard Tab**: Shows today's hours, AI hours saved, WFH/WFO breakdown, and top AI tools used. No leave data.
- **Admin Tab**: Filterable table of all task entries, Excel export, employee manager, project manager. No leave data.

Backend (`main.mo`) has:
- `TaskEntry` type with work-related fields only (no leave fields)
- `submitTaskEntry()` function
- `getAllEntries()`, `getEntriesFiltered()`, `getDashboardStats()` functions

## Requested Changes (Diff)

### Add
- New `LeaveEntry` type in backend with: id, employeeName, date, leaveType, leaveNotes
- New `submitLeaveEntry()` backend function with duplicate detection
- New `getAllLeaveEntries()` backend function
- `entryType` radio selector ("Working Day" / "On Leave") at the top of the Daily Entry form
- When "On Leave" is selected: show Leave Type dropdown (Sick Leave, Casual Leave, Planned Leave, Comp Off, Other) and optional Reason/Notes text field; hide all work-related fields
- Dashboard card showing "On Leave Today" count
- Admin table: separate leave entries section or combined view with a "Type" column and leave-specific data
- Excel export includes leave entries in a second sheet or a combined export with entry type column
- Leave filter in Admin (filter by leave type)
- Leave summary stats in Admin (total leaves by type)

### Modify
- `DailyEntryTab`: Add entry type selector at top; conditionally render work fields or leave fields
- `DashboardTab`: Add on-leave count card from backend data
- `AdminTab`: Add leave entries table section and leave summary; update export to include leave data
- Backend `DashboardStats` type: add `onLeaveTodayCount` field

### Remove
- Nothing removed

## Implementation Plan
1. Update `main.mo`: Add `LeaveEntry` type, `submitLeaveEntry()`, `getAllLeaveEntries()`, update `DashboardStats` with `onLeaveTodayCount`
2. Regenerate `backend.d.ts` types
3. Update `DailyEntryTab.tsx`: Add entry type state, conditional rendering of work vs leave fields, wire `submitLeaveEntry()` call
4. Update `DashboardTab.tsx`: Show on-leave-today count card using updated stats
5. Update `AdminTab.tsx`: Add leave entries section, leave summary by type, update Excel export
