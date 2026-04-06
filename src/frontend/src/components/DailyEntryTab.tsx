import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Info,
  Loader2,
  Plus,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LeaveSubmissionError, SubmissionError } from "../backend";
import type { Employee, Project } from "../backend";
import { useActor } from "../hooks/useActor";

const TASK_CATEGORIES = [
  "Modeling",
  "Drafting",
  "Coordination",
  "Documentation",
  "Review",
  "Other",
];
const AI_TOOLS = [
  "ChatGPT",
  "Caffeine AI",
  "Revit Plugin",
  "Dynamo Script",
  "Other",
];
const LEAVE_TYPES = [
  "Sick Leave",
  "Casual Leave",
  "Planned Leave",
  "Comp Off",
  "Other",
];

function today() {
  return new Date().toISOString().split("T")[0];
}

type EntryType = "working" | "leave";

interface FormErrors {
  employeeName?: string;
  date?: string;
  workLocation?: string;
  projectName?: string;
  taskCategory?: string;
  taskDescription?: string;
  hoursWorked?: string;
  toolsUsed?: string;
  aiToolDescription?: string;
  hoursSavedByAi?: string;
  leaveType?: string;
}

export default function DailyEntryTab() {
  const { actor, isFetching } = useActor();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Entry type toggle
  const [entryType, setEntryType] = useState<EntryType>("working");

  // Form state
  const [employeeName, setEmployeeName] = useState("");
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [showEmployeeDropdown, setShowEmployeeDropdown] = useState(false);
  const [date, setDate] = useState(today());
  const [workLocation, setWorkLocation] = useState("");
  const [projectName, setProjectName] = useState("");
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [addingProject, setAddingProject] = useState(false);
  const [taskCategory, setTaskCategory] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [hoursWorked, setHoursWorked] = useState("");
  const [usedAiTool, setUsedAiTool] = useState(false);
  const [toolsUsed, setToolsUsed] = useState<string[]>([]);
  const [aiToolDescription, setAiToolDescription] = useState("");
  const [hoursSavedByAi, setHoursSavedByAi] = useState("");

  // Leave state
  const [leaveType, setLeaveType] = useState("");
  const [leaveNotes, setLeaveNotes] = useState("");

  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const employeeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!actor || isFetching) return;
    async function loadData() {
      try {
        const [emps, projs] = await Promise.all([
          actor!.listEmployees(),
          actor!.listProjects(),
        ]);
        setEmployees(emps);
        setProjects(projs);
      } catch (_e) {
        // ignore
      } finally {
        setLoadingData(false);
      }
    }
    loadData();
  }, [actor, isFetching]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        employeeRef.current &&
        !employeeRef.current.contains(e.target as Node)
      ) {
        setShowEmployeeDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const filteredEmployees = employees.filter((e) =>
    e.name.toLowerCase().includes(employeeSearch.toLowerCase()),
  );

  function validateWork(): boolean {
    const errs: FormErrors = {};
    if (!employeeName) errs.employeeName = "Employee name is required";
    if (!date) errs.date = "Date is required";
    if (!workLocation) errs.workLocation = "Work location is required";
    if (!projectName) errs.projectName = "Project name is required";
    if (!taskCategory) errs.taskCategory = "Task category is required";
    if (!taskDescription.trim())
      errs.taskDescription = "Task description is required";
    if (!hoursWorked || Number(hoursWorked) <= 0)
      errs.hoursWorked = "Hours worked is required";
    else if (Number(hoursWorked) > 24)
      errs.hoursWorked = "Cannot exceed 24 hours";
    if (usedAiTool) {
      if (toolsUsed.length === 0) errs.toolsUsed = "Select at least one tool";
      if (!aiToolDescription.trim())
        errs.aiToolDescription = "Description is required";
      if (!hoursSavedByAi || Number(hoursSavedByAi) < 0)
        errs.hoursSavedByAi = "Hours saved is required";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function validateLeave(): boolean {
    const errs: FormErrors = {};
    if (!employeeName) errs.employeeName = "Employee name is required";
    if (!date) errs.date = "Date is required";
    if (!leaveType) errs.leaveType = "Leave type is required";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleAddProject() {
    if (!newProjectName.trim() || !actor) return;
    setAddingProject(true);
    try {
      await actor.addProject(newProjectName.trim());
      const projs = await actor.listProjects();
      setProjects(projs);
      setProjectName(newProjectName.trim());
      setNewProjectName("");
      setShowNewProject(false);
    } catch (_e) {
      // ignore
    } finally {
      setAddingProject(false);
    }
  }

  async function handleSubmit() {
    if (!actor) return;
    setSubmitError("");
    setSubmitSuccess(false);

    if (entryType === "leave") {
      if (!validateLeave()) return;
      setSubmitting(true);
      try {
        const result = await actor.submitLeaveEntry(
          employeeName,
          date,
          leaveType,
          leaveNotes,
        );
        if (result.__kind__ === "ok") {
          setSubmitSuccess(true);
          resetForm();
          setTimeout(() => setSubmitSuccess(false), 5000);
        } else {
          if (result.err === LeaveSubmissionError.duplicateLeaveEntry) {
            setSubmitError(
              "A leave entry already exists for this employee on this date.",
            );
          } else if (result.err === LeaveSubmissionError.taskEntryExists) {
            setSubmitError(
              "A work entry already exists for this employee on this date. Cannot mark as leave.",
            );
          } else {
            setSubmitError("An unexpected error occurred. Please try again.");
          }
        }
      } catch (_e) {
        setSubmitError("An unexpected error occurred. Please try again.");
      } finally {
        setSubmitting(false);
      }
    } else {
      if (!validateWork()) return;
      setSubmitting(true);
      try {
        const result = await actor.submitTaskEntry(
          employeeName,
          date,
          workLocation,
          projectName,
          taskCategory,
          taskDescription,
          Number(hoursWorked),
          usedAiTool,
          toolsUsed,
          aiToolDescription,
          usedAiTool ? Number(hoursSavedByAi) : 0,
        );
        if (result.__kind__ === "ok") {
          setSubmitSuccess(true);
          resetForm();
          setTimeout(() => setSubmitSuccess(false), 5000);
        } else {
          if (result.err === SubmissionError.duplicateEntry) {
            setSubmitError(
              "An entry already exists for this employee on this date.",
            );
          } else if (result.err === SubmissionError.hoursExceeded) {
            setSubmitError("Hours worked cannot exceed 24.");
          } else {
            setSubmitError("Invalid data. Please check your inputs.");
          }
        }
      } catch (_e) {
        setSubmitError("An unexpected error occurred. Please try again.");
      } finally {
        setSubmitting(false);
      }
    }
  }

  function resetForm() {
    setEntryType("working");
    setEmployeeName("");
    setEmployeeSearch("");
    setDate(today());
    setWorkLocation("");
    setProjectName("");
    setTaskCategory("");
    setTaskDescription("");
    setHoursWorked("");
    setUsedAiTool(false);
    setToolsUsed([]);
    setAiToolDescription("");
    setHoursSavedByAi("");
    setLeaveType("");
    setLeaveNotes("");
    setErrors({});
  }

  function toggleTool(tool: string) {
    setToolsUsed((prev) =>
      prev.includes(tool) ? prev.filter((t) => t !== tool) : [...prev, tool],
    );
  }

  if (isFetching || loadingData) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Daily Task Entry</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Log your work activity for today
        </p>
      </div>

      {/* Success banner */}
      {submitSuccess && (
        <div
          data-ocid="entry.success_state"
          className="flex items-center gap-3 p-4 rounded-lg bg-success text-success-foreground"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span className="font-medium">Entry submitted successfully!</span>
        </div>
      )}

      {/* Error banner */}
      {submitError && (
        <div
          data-ocid="entry.error_state"
          className="flex items-center gap-3 p-4 rounded-lg bg-destructive text-destructive-foreground"
        >
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span className="font-medium">{submitError}</span>
        </div>
      )}

      {/* Employee Details */}
      <section className="bg-card border border-border rounded-xl p-5 shadow-card space-y-4">
        <h2 className="text-base font-semibold text-foreground">
          Employee Details
        </h2>

        {/* Employee Name */}
        <div className="space-y-1.5">
          <Label
            htmlFor="employeeName"
            className="flex items-center gap-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide"
          >
            Employee Name
            <span
              title="Select your name from the list or type to search"
              className="cursor-help"
            >
              <Info className="w-3 h-3" />
            </span>
          </Label>
          <div className="relative" ref={employeeRef}>
            <Input
              id="employeeName"
              data-ocid="entry.input"
              value={employeeName || employeeSearch}
              placeholder="Search employee..."
              onChange={(e) => {
                setEmployeeSearch(e.target.value);
                setEmployeeName("");
                setShowEmployeeDropdown(true);
              }}
              onFocus={() => setShowEmployeeDropdown(true)}
              className={errors.employeeName ? "border-destructive" : ""}
            />
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            {showEmployeeDropdown && (
              <div className="absolute z-50 mt-1 w-full bg-card border border-border rounded-lg shadow-card overflow-hidden">
                <div className="max-h-48 overflow-y-auto">
                  {filteredEmployees.length === 0 ? (
                    <div className="px-3 py-2 text-sm text-muted-foreground">
                      No employees found
                    </div>
                  ) : (
                    filteredEmployees.map((emp) => (
                      <button
                        type="button"
                        key={emp.name}
                        className="w-full text-left px-3 py-2 text-sm hover:bg-secondary transition-colors"
                        onClick={() => {
                          setEmployeeName(emp.name);
                          setEmployeeSearch(emp.name);
                          setShowEmployeeDropdown(false);
                        }}
                      >
                        {emp.name}
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
          {errors.employeeName && (
            <p className="text-xs text-destructive">{errors.employeeName}</p>
          )}
        </div>

        {/* Date */}
        <div className="space-y-1.5">
          <Label
            htmlFor="date"
            className="flex items-center gap-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide"
          >
            Date
            <span
              title="Select the date for which you are logging work"
              className="cursor-help"
            >
              <Info className="w-3 h-3" />
            </span>
          </Label>
          <Input
            id="date"
            data-ocid="entry.input"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={errors.date ? "border-destructive" : ""}
          />
          {errors.date && (
            <p className="text-xs text-destructive">{errors.date}</p>
          )}
        </div>

        {/* Entry Type */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1">
            Entry Type
            <span
              title="Select whether you are logging a working day or marking a leave"
              className="cursor-help"
            >
              <Info className="w-3 h-3" />
            </span>
          </p>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="entryType"
                value="working"
                checked={entryType === "working"}
                onChange={() => setEntryType("working")}
                className="w-4 h-4 accent-primary"
                data-ocid="entry.radio"
              />
              <span className="text-sm font-medium">Working Day</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="entryType"
                value="leave"
                checked={entryType === "leave"}
                onChange={() => setEntryType("leave")}
                className="w-4 h-4 accent-primary"
                data-ocid="entry.radio"
              />
              <span className="text-sm font-medium">On Leave</span>
            </label>
          </div>
        </div>
      </section>

      {/* On Leave: Leave Details */}
      {entryType === "leave" && (
        <section className="bg-card border border-border rounded-xl p-5 shadow-card space-y-4">
          <h2 className="text-base font-semibold text-foreground">
            Leave Details
          </h2>

          {/* Leave Type */}
          <div className="space-y-1.5">
            <Label
              htmlFor="leaveTypeSelect"
              className="flex items-center gap-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide"
            >
              Leave Type
              <span
                title="Select the type of leave you are taking"
                className="cursor-help"
              >
                <Info className="w-3 h-3" />
              </span>
            </Label>
            <select
              id="leaveTypeSelect"
              data-ocid="entry.select"
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value)}
              className={`w-full h-10 px-3 rounded-md border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-colors ${
                errors.leaveType ? "border-destructive" : "border-input"
              }`}
            >
              <option value="">Select leave type...</option>
              {LEAVE_TYPES.map((lt) => (
                <option key={lt} value={lt}>
                  {lt}
                </option>
              ))}
            </select>
            {errors.leaveType && (
              <p className="text-xs text-destructive">{errors.leaveType}</p>
            )}
          </div>

          {/* Leave Notes */}
          <div className="space-y-1.5">
            <Label
              htmlFor="leaveNotes"
              className="flex items-center gap-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide"
            >
              Reason / Notes
              <span
                title="Optional: add any additional context for this leave"
                className="cursor-help"
              >
                <Info className="w-3 h-3" />
              </span>
            </Label>
            <Textarea
              id="leaveNotes"
              data-ocid="entry.textarea"
              placeholder="Any additional notes... (optional)"
              value={leaveNotes}
              onChange={(e) => setLeaveNotes(e.target.value)}
              className="resize-none"
              rows={3}
            />
          </div>
        </section>
      )}

      {/* Working Day: Work Location */}
      {entryType === "working" && (
        <>
          <section className="bg-card border border-border rounded-xl p-5 shadow-card space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                Work Location
                <span
                  title="Select where you are working from today"
                  className="cursor-help"
                >
                  <Info className="w-3 h-3" />
                </span>
              </p>
              <div className="flex gap-4">
                {["Work From Home", "Work From Office"].map((loc) => (
                  <label
                    key={loc}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="workLocation"
                      value={loc}
                      checked={workLocation === loc}
                      onChange={() => setWorkLocation(loc)}
                      className="w-4 h-4 accent-primary"
                      data-ocid="entry.radio"
                    />
                    <span className="text-sm font-medium">{loc}</span>
                  </label>
                ))}
              </div>
              {errors.workLocation && (
                <p className="text-xs text-destructive">
                  {errors.workLocation}
                </p>
              )}
            </div>
          </section>

          {/* Work Details */}
          <section className="bg-card border border-border rounded-xl p-5 shadow-card space-y-4">
            <h2 className="text-base font-semibold text-foreground">
              Work Details
            </h2>

            {/* Project Name */}
            <div className="space-y-1.5">
              <Label
                htmlFor="projectSelect"
                className="flex items-center gap-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide"
              >
                Project Name
                <span
                  title="Select the project you worked on today"
                  className="cursor-help"
                >
                  <Info className="w-3 h-3" />
                </span>
              </Label>
              <select
                id="projectSelect"
                data-ocid="entry.select"
                value={projectName}
                onChange={(e) => {
                  if (e.target.value === "__new__") {
                    setShowNewProject(true);
                    setProjectName("");
                  } else {
                    setProjectName(e.target.value);
                    setShowNewProject(false);
                  }
                }}
                className={`w-full h-10 px-3 rounded-md border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-colors ${
                  errors.projectName ? "border-destructive" : "border-input"
                }`}
              >
                <option value="">Select a project...</option>
                {projects.map((p) => (
                  <option key={p.name} value={p.name}>
                    {p.name}
                  </option>
                ))}
                <option value="__new__">+ Add new project...</option>
              </select>
              {errors.projectName && (
                <p className="text-xs text-destructive">{errors.projectName}</p>
              )}

              {showNewProject && (
                <div className="flex gap-2 mt-2">
                  <Input
                    placeholder="New project name..."
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleAddProject();
                    }}
                    data-ocid="entry.input"
                  />
                  <Button
                    size="sm"
                    onClick={handleAddProject}
                    disabled={addingProject || !newProjectName.trim()}
                    data-ocid="entry.save_button"
                  >
                    {addingProject ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    Add
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setShowNewProject(false);
                      setNewProjectName("");
                    }}
                    data-ocid="entry.cancel_button"
                  >
                    Cancel
                  </Button>
                </div>
              )}
            </div>

            {/* Task Category */}
            <div className="space-y-1.5">
              <Label
                htmlFor="taskCategorySelect"
                className="flex items-center gap-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide"
              >
                Task Category
                <span
                  title="Select the type of task you performed"
                  className="cursor-help"
                >
                  <Info className="w-3 h-3" />
                </span>
              </Label>
              <select
                id="taskCategorySelect"
                data-ocid="entry.select"
                value={taskCategory}
                onChange={(e) => setTaskCategory(e.target.value)}
                className={`w-full h-10 px-3 rounded-md border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-colors ${
                  errors.taskCategory ? "border-destructive" : "border-input"
                }`}
              >
                <option value="">Select a category...</option>
                {TASK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              {errors.taskCategory && (
                <p className="text-xs text-destructive">
                  {errors.taskCategory}
                </p>
              )}
            </div>

            {/* Task Description */}
            <div className="space-y-1.5">
              <Label
                htmlFor="taskDescription"
                className="flex items-center gap-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide"
              >
                Description of Task
                <span
                  title="Briefly describe the work you did today"
                  className="cursor-help"
                >
                  <Info className="w-3 h-3" />
                </span>
              </Label>
              <Input
                id="taskDescription"
                data-ocid="entry.input"
                placeholder="e.g. Modeled Level 3 structural elements..."
                value={taskDescription}
                onChange={(e) => setTaskDescription(e.target.value)}
                className={errors.taskDescription ? "border-destructive" : ""}
              />
              {errors.taskDescription && (
                <p className="text-xs text-destructive">
                  {errors.taskDescription}
                </p>
              )}
            </div>

            {/* Hours Worked */}
            <div className="space-y-1.5">
              <Label
                htmlFor="hoursWorked"
                className="flex items-center gap-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide"
              >
                Hours Worked
                <span
                  title="Enter the number of hours you worked on this task (max 24)"
                  className="cursor-help"
                >
                  <Info className="w-3 h-3" />
                </span>
              </Label>
              <Input
                id="hoursWorked"
                data-ocid="entry.input"
                type="number"
                min="0.5"
                max="24"
                step="0.5"
                placeholder="e.g. 7.5"
                value={hoursWorked}
                onChange={(e) => setHoursWorked(e.target.value)}
                className={errors.hoursWorked ? "border-destructive" : ""}
              />
              {errors.hoursWorked && (
                <p className="text-xs text-destructive">{errors.hoursWorked}</p>
              )}
            </div>
          </section>

          {/* Efficiency & Time Savings */}
          <section className="bg-card border border-border rounded-xl p-5 shadow-card space-y-4">
            <h2 className="text-base font-semibold text-foreground">
              Efficiency & Time Savings
            </h2>

            <div className="flex items-center justify-between">
              <div>
                <p
                  className="text-sm font-medium"
                  title="Did you use any AI tool or Revit plugin today to save time?"
                >
                  Did you use any AI tool or Revit plugin today?
                </p>
                <p className="text-xs text-muted-foreground">
                  Toggle on if you used AI or automation tools
                </p>
              </div>
              <Switch
                data-ocid="entry.toggle"
                checked={usedAiTool}
                onCheckedChange={setUsedAiTool}
              />
            </div>

            {usedAiTool && (
              <div className="space-y-4 pt-2 border-t border-border">
                {/* Tools Used */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                    Tools Used
                    <span
                      title="Select all the AI or automation tools you used today"
                      className="cursor-help"
                    >
                      <Info className="w-3 h-3" />
                    </span>
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {AI_TOOLS.map((tool) => (
                      <label
                        key={tool}
                        htmlFor={`tool-${tool}`}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <Checkbox
                          id={`tool-${tool}`}
                          data-ocid="entry.checkbox"
                          checked={toolsUsed.includes(tool)}
                          onCheckedChange={() => toggleTool(tool)}
                        />
                        <span className="text-sm">{tool}</span>
                      </label>
                    ))}
                  </div>
                  {errors.toolsUsed && (
                    <p className="text-xs text-destructive">
                      {errors.toolsUsed}
                    </p>
                  )}
                </div>

                {/* AI Description */}
                <div className="space-y-1.5">
                  <Label
                    htmlFor="aiToolDescription"
                    className="flex items-center gap-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide"
                  >
                    How did it help?
                    <span
                      title="Briefly describe how the AI tool or plugin helped your work"
                      className="cursor-help"
                    >
                      <Info className="w-3 h-3" />
                    </span>
                  </Label>
                  <Input
                    id="aiToolDescription"
                    data-ocid="entry.input"
                    placeholder="e.g. Generated parametric families in minutes..."
                    value={aiToolDescription}
                    onChange={(e) => setAiToolDescription(e.target.value)}
                    className={
                      errors.aiToolDescription ? "border-destructive" : ""
                    }
                  />
                  {errors.aiToolDescription && (
                    <p className="text-xs text-destructive">
                      {errors.aiToolDescription}
                    </p>
                  )}
                </div>

                {/* Hours Saved */}
                <div className="space-y-1.5">
                  <Label
                    htmlFor="hoursSaved"
                    className="flex items-center gap-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide"
                  >
                    Estimated Hours Saved
                    <span
                      title="How many hours did you save by using this tool? (decimal values allowed)"
                      className="cursor-help"
                    >
                      <Info className="w-3 h-3" />
                    </span>
                  </Label>
                  <Input
                    id="hoursSaved"
                    data-ocid="entry.input"
                    type="number"
                    min="0"
                    step="0.25"
                    placeholder="e.g. 2.5"
                    value={hoursSavedByAi}
                    onChange={(e) => setHoursSavedByAi(e.target.value)}
                    className={
                      errors.hoursSavedByAi ? "border-destructive" : ""
                    }
                  />
                  {errors.hoursSavedByAi && (
                    <p className="text-xs text-destructive">
                      {errors.hoursSavedByAi}
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>
        </>
      )}

      {/* Submit */}
      <Button
        data-ocid="entry.submit_button"
        className="w-full h-11 text-base font-semibold bg-primary hover:bg-primary/90 text-primary-foreground"
        onClick={handleSubmit}
        disabled={submitting || !actor}
      >
        {submitting ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Submitting...
          </>
        ) : entryType === "leave" ? (
          "Submit Leave Entry"
        ) : (
          "Submit Entry"
        )}
      </Button>
    </div>
  );
}
