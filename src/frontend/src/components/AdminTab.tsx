import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CalendarX,
  ChevronDown,
  ChevronUp,
  Download,
  FolderOpen,
  Loader2,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type {
  Employee,
  LeaveEntry,
  LeaveFilterOptions,
  Project,
  TaskEntry,
} from "../backend";
import { useActor } from "../hooks/useActor";

const TASK_CATEGORIES = [
  "Modeling",
  "Drafting",
  "Coordination",
  "Documentation",
  "Review",
  "Other",
];

const LEAVE_TYPES = [
  "Sick Leave",
  "Casual Leave",
  "Planned Leave",
  "Comp Off",
  "Other",
];

function escapeCsv(val: string | number | boolean): string {
  const str = String(val);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function rowToCsv(fields: (string | number | boolean)[]): string {
  return fields.map(escapeCsv).join(",");
}

function downloadCsv(content: string, filename: string) {
  const blob = new Blob([`\uFEFF${content}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminTab() {
  const { actor, isFetching } = useActor();
  const [entries, setEntries] = useState<TaskEntry[]>([]);
  const [leaveEntries, setLeaveEntries] = useState<LeaveEntry[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters
  const [filterEmployee, setFilterEmployee] = useState("");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [filterProject, setFilterProject] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterLeaveType, setFilterLeaveType] = useState("");
  const [filtering, setFiltering] = useState(false);

  // Employee manager
  const [empOpen, setEmpOpen] = useState(false);
  const [newEmployee, setNewEmployee] = useState("");
  const [addingEmp, setAddingEmp] = useState(false);
  const [removingEmp, setRemovingEmp] = useState<string | null>(null);

  // Project manager
  const [projOpen, setProjOpen] = useState(false);
  const [newProject, setNewProject] = useState("");
  const [addingProj, setAddingProj] = useState(false);
  const [removingProj, setRemovingProj] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    if (!actor) return;
    setLoading(true);
    setError("");
    try {
      const [allEntries, allLeaveEntries, emps, projs] = await Promise.all([
        actor.getAllEntries(),
        actor.getAllLeaveEntries(),
        actor.listEmployees(),
        actor.listProjects(),
      ]);
      setEntries(allEntries);
      setLeaveEntries(allLeaveEntries);
      setEmployees(emps);
      setProjects(projs);
    } catch (_e) {
      setError("Failed to load data.");
    } finally {
      setLoading(false);
    }
  }, [actor]);

  useEffect(() => {
    if (!isFetching && actor) loadAll();
  }, [actor, isFetching, loadAll]);

  async function applyFilters() {
    if (!actor) return;
    setFiltering(true);
    setError("");
    try {
      const taskOpts: Record<string, string> = {};
      if (filterEmployee) taskOpts.employeeName = filterEmployee;
      if (filterDateFrom) taskOpts.dateFrom = filterDateFrom;
      if (filterDateTo) taskOpts.dateTo = filterDateTo;
      if (filterProject) taskOpts.projectName = filterProject;
      if (filterCategory) taskOpts.taskCategory = filterCategory;

      const leaveOpts: LeaveFilterOptions = {};
      if (filterEmployee) leaveOpts.employeeName = filterEmployee;
      if (filterDateFrom) leaveOpts.dateFrom = filterDateFrom;
      if (filterDateTo) leaveOpts.dateTo = filterDateTo;
      if (filterLeaveType) leaveOpts.leaveType = filterLeaveType;

      const [taskResult, leaveResult] = await Promise.all([
        actor.getEntriesFiltered(taskOpts),
        actor.getLeaveEntriesFiltered(leaveOpts),
      ]);
      setEntries(taskResult);
      setLeaveEntries(leaveResult);
    } catch (_e) {
      setError("Failed to apply filters.");
    } finally {
      setFiltering(false);
    }
  }

  function exportToExcel() {
    const date = new Date().toISOString().split("T")[0];

    // Export task entries as CSV
    const taskHeader = rowToCsv([
      "Date",
      "Employee",
      "Project",
      "Category",
      "Description",
      "Hours Worked",
      "AI Used",
      "Tools Used",
      "Hours Saved",
      "Location",
    ]);
    const taskRows = entries
      .map((e) =>
        rowToCsv([
          e.date,
          e.employeeName,
          e.projectName,
          e.taskCategory,
          e.taskDescription,
          e.hoursWorked,
          e.usedAiTool ? "Yes" : "No",
          e.toolsUsed.join("; "),
          e.hoursSavedByAi,
          e.workLocation,
        ]),
      )
      .join("\n");
    downloadCsv([taskHeader, taskRows].join("\n"), `task-entries-${date}.csv`);

    // Export leave entries as CSV (separate file)
    if (leaveEntries.length > 0) {
      const leaveHeader = rowToCsv(["Date", "Employee", "Leave Type", "Notes"]);
      const leaveRows = leaveEntries
        .map((e) =>
          rowToCsv([e.date, e.employeeName, e.leaveType, e.leaveNotes]),
        )
        .join("\n");
      downloadCsv(
        [leaveHeader, leaveRows].join("\n"),
        `leave-entries-${date}.csv`,
      );
    }
  }

  // Summary stats
  const hoursPerEmployee = entries.reduce((acc: Record<string, number>, e) => {
    acc[e.employeeName] = (acc[e.employeeName] || 0) + e.hoursWorked;
    return acc;
  }, {});
  const totalAiHoursSaved = entries.reduce(
    (sum, e) => sum + e.hoursSavedByAi,
    0,
  );

  // Leave type summary
  const leaveTypeCounts = leaveEntries.reduce(
    (acc: Record<string, number>, e) => {
      acc[e.leaveType] = (acc[e.leaveType] || 0) + 1;
      return acc;
    },
    {},
  );

  async function addEmployee() {
    if (!newEmployee.trim() || !actor) return;
    setAddingEmp(true);
    try {
      await actor.addEmployee(newEmployee.trim());
      setNewEmployee("");
      const emps = await actor.listEmployees();
      setEmployees(emps);
    } finally {
      setAddingEmp(false);
    }
  }

  async function removeEmployee(name: string) {
    if (!actor) return;
    setRemovingEmp(name);
    try {
      await actor.removeEmployee(name);
      const emps = await actor.listEmployees();
      setEmployees(emps);
    } finally {
      setRemovingEmp(null);
    }
  }

  async function addProject() {
    if (!newProject.trim() || !actor) return;
    setAddingProj(true);
    try {
      await actor.addProject(newProject.trim());
      setNewProject("");
      const projs = await actor.listProjects();
      setProjects(projs);
    } finally {
      setAddingProj(false);
    }
  }

  async function removeProject(name: string) {
    if (!actor) return;
    setRemovingProj(name);
    try {
      await actor.removeProject(name);
      const projs = await actor.listProjects();
      setProjects(projs);
    } finally {
      setRemovingProj(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Admin Panel</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage entries, employees, and projects
        </p>
      </div>

      {error && (
        <div
          data-ocid="admin.error_state"
          className="p-4 rounded-lg bg-destructive text-destructive-foreground text-sm"
        >
          {error}
        </div>
      )}

      {/* Filters */}
      <section className="bg-card border border-border rounded-xl p-5 shadow-card">
        <h2 className="text-base font-semibold mb-4">Filter Entries</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label
              htmlFor="filterEmp"
              className="text-xs font-semibold text-muted-foreground uppercase tracking-wide"
            >
              Employee Name
            </Label>
            <Input
              id="filterEmp"
              data-ocid="admin.search_input"
              placeholder="Search employee..."
              value={filterEmployee}
              onChange={(e) => setFilterEmployee(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label
              htmlFor="filterDateFrom"
              className="text-xs font-semibold text-muted-foreground uppercase tracking-wide"
            >
              Date From
            </Label>
            <Input
              id="filterDateFrom"
              data-ocid="admin.input"
              type="date"
              value={filterDateFrom}
              onChange={(e) => setFilterDateFrom(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label
              htmlFor="filterDateTo"
              className="text-xs font-semibold text-muted-foreground uppercase tracking-wide"
            >
              Date To
            </Label>
            <Input
              id="filterDateTo"
              data-ocid="admin.input"
              type="date"
              value={filterDateTo}
              onChange={(e) => setFilterDateTo(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label
              htmlFor="filterProj"
              className="text-xs font-semibold text-muted-foreground uppercase tracking-wide"
            >
              Project Name
            </Label>
            <Input
              id="filterProj"
              data-ocid="admin.search_input"
              placeholder="Search project..."
              value={filterProject}
              onChange={(e) => setFilterProject(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label
              htmlFor="filterCat"
              className="text-xs font-semibold text-muted-foreground uppercase tracking-wide"
            >
              Task Category
            </Label>
            <select
              id="filterCat"
              data-ocid="admin.select"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="w-full h-10 px-3 rounded-md border border-input bg-card text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-colors"
            >
              <option value="">All Categories</option>
              {TASK_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label
              htmlFor="filterLeaveType"
              className="text-xs font-semibold text-muted-foreground uppercase tracking-wide"
            >
              Leave Type
            </Label>
            <select
              id="filterLeaveType"
              data-ocid="admin.select"
              value={filterLeaveType}
              onChange={(e) => setFilterLeaveType(e.target.value)}
              className="w-full h-10 px-3 rounded-md border border-input bg-card text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-colors"
            >
              <option value="">All Types</option>
              {LEAVE_TYPES.map((lt) => (
                <option key={lt} value={lt}>
                  {lt}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex gap-3 mt-4">
          <Button
            data-ocid="admin.primary_button"
            onClick={applyFilters}
            disabled={filtering || !actor}
            className="flex items-center gap-2"
          >
            {filtering ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
            Apply Filters
          </Button>
          <Button
            data-ocid="admin.secondary_button"
            variant="outline"
            onClick={exportToExcel}
            disabled={entries.length === 0 && leaveEntries.length === 0}
            className="flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export to CSV
          </Button>
        </div>
      </section>

      {/* Task Entries Table */}
      <section className="bg-card border border-border rounded-xl shadow-card overflow-hidden">
        <div className="p-5 border-b border-border">
          <h2 className="text-base font-semibold">
            Entries ({entries.length})
          </h2>
        </div>
        {loading || isFetching ? (
          <div
            data-ocid="admin.loading_state"
            className="flex items-center justify-center py-16"
          >
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : entries.length === 0 ? (
          <div
            data-ocid="admin.empty_state"
            className="flex flex-col items-center justify-center py-16 text-center"
          >
            <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center mb-3">
              <Search className="w-6 h-6 text-muted-foreground" />
            </div>
            <p className="font-medium text-foreground">No entries found</p>
            <p className="text-sm text-muted-foreground mt-1">
              Try adjusting your filters
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-secondary/50">
                  <TableHead className="font-semibold text-xs uppercase tracking-wide">
                    Date
                  </TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wide">
                    Employee
                  </TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wide">
                    Project
                  </TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wide">
                    Category
                  </TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wide hidden md:table-cell">
                    Description
                  </TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wide text-right">
                    Hours
                  </TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wide hidden sm:table-cell">
                    AI Used
                  </TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wide hidden lg:table-cell">
                    Tools
                  </TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wide hidden sm:table-cell text-right">
                    Saved
                  </TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wide hidden md:table-cell">
                    Location
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((entry, idx) => (
                  <TableRow
                    key={String(entry.id)}
                    data-ocid={`admin.item.${idx + 1}`}
                    className="h-12 hover:bg-secondary/30"
                  >
                    <TableCell className="text-sm font-medium">
                      {entry.date}
                    </TableCell>
                    <TableCell className="text-sm">
                      {entry.employeeName}
                    </TableCell>
                    <TableCell className="text-sm">
                      {entry.projectName}
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-accent text-primary">
                        {entry.taskCategory}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground hidden md:table-cell max-w-xs truncate">
                      {entry.taskDescription}
                    </TableCell>
                    <TableCell className="text-sm font-medium text-right">
                      {entry.hoursWorked}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          entry.usedAiTool
                            ? "bg-success text-success-foreground"
                            : "bg-secondary text-muted-foreground"
                        }`}
                      >
                        {entry.usedAiTool ? "Yes" : "No"}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground hidden lg:table-cell">
                      {entry.toolsUsed.join(", ") || "-"}
                    </TableCell>
                    <TableCell className="text-sm font-medium text-right hidden sm:table-cell">
                      {entry.hoursSavedByAi > 0 ? entry.hoursSavedByAi : "-"}
                    </TableCell>
                    <TableCell className="text-sm hidden md:table-cell">
                      {entry.workLocation}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      {/* Leave Entries Table */}
      <section className="bg-card border border-border rounded-xl shadow-card overflow-hidden">
        <div className="p-5 border-b border-border flex items-center gap-3">
          <div className="w-7 h-7 rounded-md bg-accent flex items-center justify-center">
            <CalendarX className="w-4 h-4 text-primary" />
          </div>
          <h2 className="text-base font-semibold">
            Leave Entries ({leaveEntries.length})
          </h2>
        </div>
        {loading || isFetching ? (
          <div
            data-ocid="admin.loading_state"
            className="flex items-center justify-center py-16"
          >
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : leaveEntries.length === 0 ? (
          <div
            data-ocid="admin.empty_state"
            className="flex flex-col items-center justify-center py-16 text-center"
          >
            <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center mb-3">
              <CalendarX className="w-6 h-6 text-muted-foreground" />
            </div>
            <p className="font-medium text-foreground">
              No leave entries found
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              Leave entries will appear here once submitted
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-secondary/50">
                  <TableHead className="font-semibold text-xs uppercase tracking-wide">
                    Date
                  </TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wide">
                    Employee
                  </TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wide">
                    Leave Type
                  </TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wide">
                    Notes
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leaveEntries.map((entry, idx) => (
                  <TableRow
                    key={String(entry.id)}
                    data-ocid={`admin.item.${idx + 1}`}
                    className="h-12 hover:bg-secondary/30"
                  >
                    <TableCell className="text-sm font-medium">
                      {entry.date}
                    </TableCell>
                    <TableCell className="text-sm">
                      {entry.employeeName}
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-accent text-primary">
                        {entry.leaveType}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-xs truncate">
                      {entry.leaveNotes || "-"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      {/* Summary Stats */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {entries.length > 0 && (
          <>
            <div className="bg-card border border-border rounded-xl p-5 shadow-card">
              <h2 className="text-base font-semibold mb-3">
                Hours per Employee
              </h2>
              <div className="space-y-2">
                {Object.entries(hoursPerEmployee)
                  .sort((a, b) => b[1] - a[1])
                  .map(([name, hours]) => (
                    <div key={name} className="flex justify-between text-sm">
                      <span className="font-medium">{name}</span>
                      <span className="text-muted-foreground">
                        {hours.toFixed(1)} hrs
                      </span>
                    </div>
                  ))}
              </div>
            </div>
            <div className="bg-card border border-border rounded-xl p-5 shadow-card">
              <h2 className="text-base font-semibold mb-3">
                AI Efficiency Summary
              </h2>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total entries</span>
                  <span className="font-medium">{entries.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Entries with AI</span>
                  <span className="font-medium">
                    {entries.filter((e) => e.usedAiTool).length}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    Total AI hours saved
                  </span>
                  <span className="font-medium text-primary">
                    {totalAiHoursSaved.toFixed(1)} hrs
                  </span>
                </div>
              </div>
            </div>
          </>
        )}
        {leaveEntries.length > 0 && (
          <div className="bg-card border border-border rounded-xl p-5 shadow-card">
            <div className="flex items-center gap-2 mb-3">
              <CalendarX className="w-4 h-4 text-primary" />
              <h2 className="text-base font-semibold">Leave Summary</h2>
            </div>
            <div className="space-y-2">
              {Object.entries(leaveTypeCounts)
                .sort((a, b) => b[1] - a[1])
                .map(([type, count]) => (
                  <div key={type} className="flex justify-between text-sm">
                    <span className="font-medium">{type}</span>
                    <span className="text-muted-foreground">
                      {count} {count === 1 ? "day" : "days"}
                    </span>
                  </div>
                ))}
              <div className="pt-1 border-t border-border flex justify-between text-sm">
                <span className="text-muted-foreground">Total leaves</span>
                <span className="font-medium text-primary">
                  {leaveEntries.length}
                </span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Employee Manager */}
      <Collapsible open={empOpen} onOpenChange={setEmpOpen}>
        <section className="bg-card border border-border rounded-xl shadow-card overflow-hidden">
          <CollapsibleTrigger asChild>
            <button
              type="button"
              data-ocid="admin.toggle"
              className="w-full flex items-center justify-between p-5 hover:bg-secondary/30 transition-colors"
            >
              <div className="flex items-center gap-3">
                <Users className="w-5 h-5 text-primary" />
                <span className="text-base font-semibold">
                  Employee Manager
                </span>
                <span className="text-sm text-muted-foreground">
                  ({employees.length} employees)
                </span>
              </div>
              {empOpen ? (
                <ChevronUp className="w-4 h-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              )}
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="px-5 pb-5 space-y-3 border-t border-border pt-4">
              <div className="flex gap-2">
                <Input
                  data-ocid="admin.input"
                  placeholder="New employee name..."
                  value={newEmployee}
                  onChange={(e) => setNewEmployee(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") addEmployee();
                  }}
                />
                <Button
                  data-ocid="admin.primary_button"
                  onClick={addEmployee}
                  disabled={addingEmp || !newEmployee.trim() || !actor}
                  size="sm"
                >
                  {addingEmp ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  Add
                </Button>
              </div>
              <div className="space-y-1">
                {employees.length === 0 ? (
                  <p
                    data-ocid="admin.empty_state"
                    className="text-sm text-muted-foreground py-2"
                  >
                    No employees added yet.
                  </p>
                ) : (
                  employees.map((emp, idx) => (
                    <div
                      key={emp.name}
                      data-ocid={`admin.item.${idx + 1}`}
                      className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-secondary/50 group"
                    >
                      <span className="text-sm font-medium">{emp.name}</span>
                      <Button
                        data-ocid={`admin.delete_button.${idx + 1}`}
                        variant="ghost"
                        size="sm"
                        className="opacity-0 group-hover:opacity-100 text-destructive hover:text-destructive hover:bg-destructive/10 transition-opacity"
                        onClick={() => removeEmployee(emp.name)}
                        disabled={removingEmp === emp.name}
                      >
                        {removingEmp === emp.name ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </CollapsibleContent>
        </section>
      </Collapsible>

      {/* Project Manager */}
      <Collapsible open={projOpen} onOpenChange={setProjOpen}>
        <section className="bg-card border border-border rounded-xl shadow-card overflow-hidden">
          <CollapsibleTrigger asChild>
            <button
              type="button"
              data-ocid="admin.toggle"
              className="w-full flex items-center justify-between p-5 hover:bg-secondary/30 transition-colors"
            >
              <div className="flex items-center gap-3">
                <FolderOpen className="w-5 h-5 text-primary" />
                <span className="text-base font-semibold">Project Manager</span>
                <span className="text-sm text-muted-foreground">
                  ({projects.length} projects)
                </span>
              </div>
              {projOpen ? (
                <ChevronUp className="w-4 h-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              )}
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="px-5 pb-5 space-y-3 border-t border-border pt-4">
              <div className="flex gap-2">
                <Input
                  data-ocid="admin.input"
                  placeholder="New project name..."
                  value={newProject}
                  onChange={(e) => setNewProject(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") addProject();
                  }}
                />
                <Button
                  data-ocid="admin.primary_button"
                  onClick={addProject}
                  disabled={addingProj || !newProject.trim() || !actor}
                  size="sm"
                >
                  {addingProj ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  Add
                </Button>
              </div>
              <div className="space-y-1">
                {projects.length === 0 ? (
                  <p
                    data-ocid="admin.empty_state"
                    className="text-sm text-muted-foreground py-2"
                  >
                    No projects added yet.
                  </p>
                ) : (
                  projects.map((proj, idx) => (
                    <div
                      key={proj.name}
                      data-ocid={`admin.item.${idx + 1}`}
                      className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-secondary/50 group"
                    >
                      <span className="text-sm font-medium">{proj.name}</span>
                      <Button
                        data-ocid={`admin.delete_button.${idx + 1}`}
                        variant="ghost"
                        size="sm"
                        className="opacity-0 group-hover:opacity-100 text-destructive hover:text-destructive hover:bg-destructive/10 transition-opacity"
                        onClick={() => removeProject(proj.name)}
                        disabled={removingProj === proj.name}
                      >
                        {removingProj === proj.name ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </CollapsibleContent>
        </section>
      </Collapsible>
    </div>
  );
}
