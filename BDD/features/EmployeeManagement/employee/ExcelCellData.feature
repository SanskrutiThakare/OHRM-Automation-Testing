@excel_cell_data
Feature: Dynamic Excel Cell Data Fetching
  Use individual Excel cells to populate and verify the Add Employee wizard.

  Scenario: Add employee using dynamic Excel cell references
    Given user is logged in and on the Add Employee page
    When user adds an employee using Excel data table
      | fileName          | sheetName   | field       | cellRef |
      | EmployeeData.xlsx | AddEmployee | firstName   | B1      |
      | EmployeeData.xlsx | AddEmployee | middleName  | B2      |
      | EmployeeData.xlsx | AddEmployee | lastName    | B3      |
      | EmployeeData.xlsx | AddEmployee | employeeId  | B4      |
      | EmployeeData.xlsx | AddEmployee | joiningDate | B5      |
      | EmployeeData.xlsx | AddEmployee | location    | B6      |
      | EmployeeData.xlsx | AddEmployee | nationality | B7      |
    Then the employee should be added successfully
    And the employee should appear in the employee list

  @excel_negative
  Scenario: An empty required Excel cell is rejected
    When user validates Excel employee data table
      | fileName          | sheetName   | field     | cellRef |
      | EmployeeData.xlsx | AddEmployee | firstName | B8      |
    Then Excel validation should report "is blank"

  @excel_negative
  Scenario: A missing Excel worksheet is reported clearly
    When user validates Excel employee data table
      | fileName          | sheetName   | field     | cellRef |
      | EmployeeData.xlsx | MissingSheet | firstName | B1      |
    Then Excel validation should report "Worksheet"

  @excel_negative
  Scenario: A missing Excel cell reference is reported clearly
    When user validates Excel employee data table
      | fileName          | sheetName   | field     | cellRef |
      | EmployeeData.xlsx | AddEmployee | firstName | B99     |
    Then Excel validation should report "Cell B99 does not exist"

  @excel_negative
  Scenario: A duplicate employee ID from Excel is rejected
    Given user is logged in and on the Add Employee page
    When user attempts an employee with a duplicate Excel ID
      | fileName          | sheetName   | field       | cellRef |
      | EmployeeData.xlsx | AddEmployee | firstName   | B1      |
      | EmployeeData.xlsx | AddEmployee | middleName  | B2      |
      | EmployeeData.xlsx | AddEmployee | lastName    | B3      |
      | EmployeeData.xlsx | AddEmployee | employeeId  | B9      |
      | EmployeeData.xlsx | AddEmployee | joiningDate | B5      |
      | EmployeeData.xlsx | AddEmployee | location    | B6      |
      | EmployeeData.xlsx | AddEmployee | nationality | B7      |
    Then the duplicate Excel ID should be rejected
