import Text "mo:core/Text";
import Array "mo:core/Array";
import Order "mo:core/Order";
import Map "mo:core/Map";
import List "mo:core/List";
import Iter "mo:core/Iter";
import Runtime "mo:core/Runtime";
import Nat "mo:core/Nat";
import Float "mo:core/Float";
import Char "mo:core/Char";
import Time "mo:core/Time";
import Migration "migration";

(with migration = Migration.run)
actor {
  module Employee {
    public func compare(employee1 : Employee, employee2 : Employee) : Order.Order {
      Text.compare(employee1.name, employee2.name);
    };
  };

  module Project {
    public func compare(project1 : Project, project2 : Project) : Order.Order {
      Text.compare(project1.name, project2.name);
    };
  };

  type Employee = {
    name : Text;
  };

  type Project = {
    name : Text;
  };

  public type TaskCategory = {
    #modeling;
    #drafting;
    #coordination;
    #documentation;
    #review;
    #other;
  };

  public type SubmissionError = {
    #duplicateEntry;
    #hoursExceeded;
    #invalidData;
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

  public type FilterOptions = {
    employeeName : ?Text;
    dateFrom : ?Text;
    dateTo : ?Text;
    projectName : ?Text;
    taskCategory : ?Text;
  };

  public type LeaveFilterOptions = {
    employeeName : ?Text;
    dateFrom : ?Text;
    dateTo : ?Text;
    leaveType : ?Text;
  };

  public type DashboardStats = {
    totalHoursLoggedToday : Float;
    totalAiHoursSavedToday : Float;
    perToolCounts : [(Text, Nat)];
    wfhCountToday : Nat;
    wfoCountToday : Nat;
    wfhCountAllTime : Nat;
    wfoCountAllTime : Nat;
    onLeaveTodayCount : Nat;
  };

  public type LeaveEntry = {
    id : Nat;
    employeeName : Text;
    date : Text;
    leaveType : Text;
    leaveNotes : Text;
  };

  public type LeaveSubmissionError = {
    #duplicateLeaveEntry;
    #taskEntryExists;
    #missingNotes;
  };

  func toLower(s : Text) : Text {
    s.concat("").map(
      func(c) {
        if (c >= 'A' and c <= 'Z') {
          Char.fromNat32(c.toNat32() + 32);
        } else {
          c;
        };
      }
    ).toArray().toText();
  };

  let employees = Map.empty<Text, Employee>();
  let projects = Map.empty<Text, Project>();
  var nextId = 0;
  let entries = List.empty<TaskEntry>();
  let leaveEntries = List.empty<LeaveEntry>();

  public shared ({ caller }) func addEmployee(name : Text) : async Bool {
    let employee : Employee = { name };
    employees.add(name, employee);
    true;
  };

  public shared ({ caller }) func removeEmployee(name : Text) : async Bool {
    employees.remove(name);
    true;
  };

  public query ({ caller }) func listEmployees() : async [Employee] {
    employees.values().toArray().sort(Employee.compare);
  };

  public shared ({ caller }) func addProject(name : Text) : async Bool {
    let project : Project = { name };
    projects.add(name, project);
    true;
  };

  public shared ({ caller }) func removeProject(name : Text) : async Bool {
    projects.remove(name);
    true;
  };

  public query ({ caller }) func listProjects() : async [Project] {
    projects.values().toArray().sort(Project.compare);
  };

  public shared ({ caller }) func submitTaskEntry(
    employeeName : Text,
    date : Text,
    workLocation : Text,
    projectName : Text,
    taskCategory : Text,
    taskDescription : Text,
    hoursWorked : Float,
    usedAiTool : Bool,
    toolsUsed : [Text],
    aiToolDescription : Text,
    hoursSavedByAi : Float
  ) : async {
    #ok : TaskEntry;
    #err : SubmissionError;
  } {
    if (hoursWorked > 24 or hoursSavedByAi > 24) {
      return #err(#hoursExceeded);
    };

    let duplicate = entries.reverse().any(
      func(e) {
        e.employeeName == employeeName and e.date == date
      }
    );

    if (duplicate) {
      return #err(#duplicateEntry);
    };

    let id = nextId;
    nextId += 1;

    let entry : TaskEntry = {
      id;
      employeeName;
      date;
      workLocation;
      projectName;
      taskCategory;
      taskDescription;
      hoursWorked;
      usedAiTool;
      toolsUsed;
      aiToolDescription;
      hoursSavedByAi;
    };

    entries.add(entry);
    #ok(entry);
  };

  public shared ({ caller }) func submitLeaveEntry(
    employeeName : Text,
    date : Text,
    leaveType : Text,
    leaveNotes : Text
  ) : async {
    #ok : LeaveEntry;
    #err : LeaveSubmissionError;
  } {
    let duplicateLeave = leaveEntries.reverse().any(
      func(e) {
        e.employeeName == employeeName and e.date == date
      }
    );

    if (duplicateLeave) {
      return #err(#duplicateLeaveEntry);
    };

    let taskEntryExists = entries.reverse().any(
      func(e) {
        e.employeeName == employeeName and e.date == date
      }
    );

    if (taskEntryExists) {
      return #err(#taskEntryExists);
    };

    let id = nextId;
    nextId += 1;

    let entry : LeaveEntry = {
      id;
      employeeName;
      date;
      leaveType;
      leaveNotes;
    };

    leaveEntries.add(entry);
    #ok(entry);
  };

  public query ({ caller }) func getAllEntries() : async [TaskEntry] {
    entries.toArray();
  };

  public query ({ caller }) func getAllLeaveEntries() : async [LeaveEntry] {
    leaveEntries.toArray();
  };

  public query ({ caller }) func getEntriesFiltered(options : FilterOptions) : async [TaskEntry] {
    type FilterFunc = TaskEntry -> Bool;

    func combineFilters(currentFilter : FilterFunc, newFilter : FilterFunc) : FilterFunc {
      func(entry) {
        currentFilter(entry) and newFilter(entry);
      };
    };

    var filter : FilterFunc = func(_) { true };

    switch (options.employeeName) {
      case (?name) {
        filter := combineFilters(
          filter,
          func(e) { e.employeeName.contains(#text(toLower(name))) },
        );
      };
      case (null) {};
    };

    switch (options.dateFrom) {
      case (?dateFrom) {
        filter := combineFilters(
          filter,
          func(e) { e.date >= dateFrom },
        );
      };
      case (null) {};
    };

    switch (options.dateTo) {
      case (?dateTo) {
        filter := combineFilters(
          filter,
          func(e) { e.date <= dateTo },
        );
      };
      case (null) {};
    };

    switch (options.projectName) {
      case (?projectName) {
        filter := combineFilters(
          filter,
          func(e) { e.projectName == projectName },
        );
      };
      case (null) {};
    };

    switch (options.taskCategory) {
      case (?taskCategory) {
        filter := combineFilters(
          filter,
          func(e) { e.taskCategory == taskCategory },
        );
      };
      case (null) {};
    };

    entries.values().filter(filter).toArray();
  };

  public query ({ caller }) func getLeaveEntriesFiltered(options : LeaveFilterOptions) : async [LeaveEntry] {
    type FilterFunc = LeaveEntry -> Bool;

    func combineFilters(currentFilter : FilterFunc, newFilter : FilterFunc) : FilterFunc {
      func(entry) {
        currentFilter(entry) and newFilter(entry);
      };
    };

    var filter : FilterFunc = func(_) { true };

    switch (options.employeeName) {
      case (?name) {
        filter := combineFilters(
          filter,
          func(e) { e.employeeName.contains(#text(toLower(name))) },
        );
      };
      case (null) {};
    };

    switch (options.dateFrom) {
      case (?dateFrom) {
        filter := combineFilters(
          filter,
          func(e) { e.date >= dateFrom },
        );
      };
      case (null) {};
    };

    switch (options.dateTo) {
      case (?dateTo) {
        filter := combineFilters(
          filter,
          func(e) { e.date <= dateTo },
        );
      };
      case (null) {};
    };

    switch (options.leaveType) {
      case (?leaveType) {
        filter := combineFilters(
          filter,
          func(e) { e.leaveType == leaveType },
        );
      };
      case (null) {};
    };

    leaveEntries.values().filter(filter).toArray();
  };

  public query ({ caller }) func getDashboardStats(todayDate : Text) : async DashboardStats {
    let entriesArray = entries.toArray();
    let todaysEntries = entriesArray.filter(
      func(e) {
        e.date == todayDate;
      }
    );
    var totalHours : Float = 0.0;
    var totalAiHoursSaved : Float = 0.0;
    var wfhCountToday = 0;
    var wfoCountToday = 0;
    var wfhCountAllTime = 0;
    var wfoCountAllTime = 0;

    for (task in todaysEntries.values()) {
      totalHours += task.hoursWorked;
      totalAiHoursSaved += task.hoursSavedByAi;

      if (task.workLocation == "WFH") {
        wfhCountToday += 1;
      };

      if (task.workLocation == "WFO") {
        wfoCountToday += 1;
      };
    };

    for (task in entriesArray.values()) {
      if (task.workLocation == "WFH") {
        wfhCountAllTime += 1;
      };

      if (task.workLocation == "WFO") {
        wfoCountAllTime += 1;
      };
    };

    let toolsCount = todaysEntries.values().foldLeft(
      Iter.empty<Text>(),
      func(acc, entry) {
        acc.concat(entry.toolsUsed.values());
      },
    ).foldLeft(
      Map.empty<Text, Nat>(),
      func(acc, tool) {
        let currentCount = switch (acc.get(tool)) {
          case (null) { 0 };
          case (?count) { count };
        };
        acc.add(tool, currentCount + 1);
        acc;
      },
    );

    var onLeaveTodayCount = 0;
    for (leave in leaveEntries.toArray().values()) {
      if (leave.date == todayDate) {
        onLeaveTodayCount += 1;
      };
    };

    {
      totalHoursLoggedToday = totalHours;
      totalAiHoursSavedToday = totalAiHoursSaved;
      perToolCounts = toolsCount.toArray();
      wfhCountToday;
      wfoCountToday;
      wfhCountAllTime;
      wfoCountAllTime;
      onLeaveTodayCount;
    };
  };

  public query ({ caller }) func getEntryById(id : Nat) : async TaskEntry {
    switch (entries.reverse().find(func(e) { e.id == id })) {
      case (?entry) { entry };
      case (null) { Runtime.trap("Entry not found") };
    };
  };

  public query ({ caller }) func getLeaveEntryById(id : Nat) : async LeaveEntry {
    switch (leaveEntries.reverse().find(func(e) { e.id == id })) {
      case (?entry) { entry };
      case (null) { Runtime.trap("Leave entry not found") };
    };
  };
};

