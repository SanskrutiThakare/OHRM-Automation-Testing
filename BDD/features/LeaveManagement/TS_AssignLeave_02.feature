@TS_AssignLeave_02 @REQ_AssignLeave_02
Feature: Assign Leave - Employee Auto-Complete, Dynamic Leave Type, and Leave Balance

  Background:
    Given the user is authenticated and opens Assign Leave for TS_AssignLeave_02

  @TC_AssignLeave_07 @Parameterised
  Scenario: Validate Employee Name auto-complete search across multiple partial name inputs
    When the user searches each Employee Name prefix and sees matching suggestions:
      | Search Prefix |
      | Cha           |
      | Dan           |
      | Sar           |

  @TC_AssignLeave_08 @Positive
  Scenario: Validate selecting an employee dynamically renders entitled Leave Type options
    When the user selects "Charlotte Bennett" from Employee Name hints
    Then the available Leave Type options should include:
      | Leave Type   |
      | Annual Leave |
      | Sick Leave   |
      | Casual Leave |

  @TC_AssignLeave_09 @Parameterised
  Scenario: Validate selecting different Leave Type parameters updates the displayed Leave Balance accurately
    Given the user selects "Charlotte Bennett" from Employee Name hints
    Then selecting each Leave Type parameter should dynamically update the Leave Balance:
      | Leave Type   |
      | Annual Leave |
      | Sick Leave   |
      | Casual Leave |

  @TC_AssignLeave_10 @DataDriven
  Scenario: Validate Leave Balance display across multiple employees with varying entitlement datasets
    Then the Leave Balance should match each employee's entitlement from workbook "TC_AssignLeave_10.xlsx" and sheets "EmployeeEntitlements"
    And the "View Leave Balance" link should be visible

  @TC_AssignLeave_11 @Static
  Scenario: Validate clearing Employee Name resets form UI to initial static state
    Given the user selects "Charlotte Bennett" from Employee Name hints
    And the user selects "Annual Leave" Leave Type
    And the Leave Balance field is visible
    When the user clears the Employee Name text box
    Then the Leave Type and Leave Balance fields should reset and hide cleanly

  @TC_AssignLeave_12 @Parameterised
  Scenario: Validate selecting each Partial Days option renders the corresponding Duration dropdown
    Given the user selects "Charlotte Bennett" from Employee Name hints
    And the user selects "Annual Leave" Leave Type
    And the user enters a multi-day date range from "2026-12-14" to "2026-12-16"
    Then each Partial Days option should render its Duration sub-dropdown:
      | Partial Days      |
      | All Days          |
      | Start Day Only    |
      | End Day Only      |
      | Start and End Day |
