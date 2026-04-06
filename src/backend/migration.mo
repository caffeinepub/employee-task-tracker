import Map "mo:core/Map";
import List "mo:core/List";
import Text "mo:core/Text";
import Nat "mo:core/Nat";
import Float "mo:core/Float";

module {
  type Employee = {
    name : Text;
  };

  type Project = {
    name : Text;
  };

  public type TaskEntry = {
    id : Nat;
    employeeName : Text;
    date : Text;
    workLocation : Text;
    projectName : Text;
    taskCategory : Text;
    taskDescription : Text;
    hoursWorked : Float;
    usedAiTool : Bool;
    toolsUsed : [Text];
    aiToolDescription : Text;
    hoursSavedByAi : Float;
  };

  public type LeaveEntry = {
    id : Nat;
    employeeName : Text;
    date : Text;
    leaveType : Text;
    leaveNotes : Text;
  };

  type OldActor = {
    employees : Map.Map<Text, Employee>;
    projects : Map.Map<Text, Project>;
    nextId : Nat;
    entries : List.List<TaskEntry>;
  };

  type NewActor = {
    employees : Map.Map<Text, Employee>;
    projects : Map.Map<Text, Project>;
    nextId : Nat;
    entries : List.List<TaskEntry>;
    leaveEntries : List.List<LeaveEntry>;
  };

  public func run(old : OldActor) : NewActor {
    let leaveEntries = List.empty<LeaveEntry>();
    { employees = old.employees; projects = old.projects; nextId = old.nextId; entries = old.entries; leaveEntries };
  };
};

