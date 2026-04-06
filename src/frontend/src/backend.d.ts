import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface FilterOptions {
    employeeName?: string;
    dateTo?: string;
    projectName?: string;
    taskCategory?: string;
    dateFrom?: string;
}
export interface LeaveFilterOptions {
    employeeName?: string;
    dateTo?: string;
    dateFrom?: string;
    leaveType?: string;
}
export interface TaskEntry {
    id: bigint;
    toolsUsed: Array<string>;
    usedAiTool: boolean;
    employeeName: string;
    projectName: string;
    date: string;
    hoursWorked: number;
    taskDescription: string;
    hoursSavedByAi: number;
    taskCategory: string;
    aiToolDescription: string;
    workLocation: string;
}
export interface Project {
    name: string;
}
export interface Employee {
    name: string;
}
export interface DashboardStats {
    totalHoursLoggedToday: number;
    wfoCountToday: bigint;
    totalAiHoursSavedToday: number;
    wfoCountAllTime: bigint;
    perToolCounts: Array<[string, bigint]>;
    wfhCountToday: bigint;
    wfhCountAllTime: bigint;
    onLeaveTodayCount: bigint;
}
export interface LeaveEntry {
    id: bigint;
    employeeName: string;
    date: string;
    leaveNotes: string;
    leaveType: string;
}
export enum LeaveSubmissionError {
    taskEntryExists = "taskEntryExists",
    missingNotes = "missingNotes",
    duplicateLeaveEntry = "duplicateLeaveEntry"
}
export enum SubmissionError {
    hoursExceeded = "hoursExceeded",
    duplicateEntry = "duplicateEntry",
    invalidData = "invalidData"
}
export interface backendInterface {
    addEmployee(name: string): Promise<boolean>;
    addProject(name: string): Promise<boolean>;
    getAllEntries(): Promise<Array<TaskEntry>>;
    getAllLeaveEntries(): Promise<Array<LeaveEntry>>;
    getDashboardStats(todayDate: string): Promise<DashboardStats>;
    getEntriesFiltered(options: FilterOptions): Promise<Array<TaskEntry>>;
    getEntryById(id: bigint): Promise<TaskEntry>;
    getLeaveEntriesFiltered(options: LeaveFilterOptions): Promise<Array<LeaveEntry>>;
    getLeaveEntryById(id: bigint): Promise<LeaveEntry>;
    listEmployees(): Promise<Array<Employee>>;
    listProjects(): Promise<Array<Project>>;
    removeEmployee(name: string): Promise<boolean>;
    removeProject(name: string): Promise<boolean>;
    submitLeaveEntry(employeeName: string, date: string, leaveType: string, leaveNotes: string): Promise<{
        __kind__: "ok";
        ok: LeaveEntry;
    } | {
        __kind__: "err";
        err: LeaveSubmissionError;
    }>;
    submitTaskEntry(employeeName: string, date: string, workLocation: string, projectName: string, taskCategory: string, taskDescription: string, hoursWorked: number, usedAiTool: boolean, toolsUsed: Array<string>, aiToolDescription: string, hoursSavedByAi: number): Promise<{
        __kind__: "ok";
        ok: TaskEntry;
    } | {
        __kind__: "err";
        err: SubmissionError;
    }>;
}
