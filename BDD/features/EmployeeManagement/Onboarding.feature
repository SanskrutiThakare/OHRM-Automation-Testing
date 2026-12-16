@TS_Employee_04
Feature: Onboarding step and saving the new employee (REQ_Employee_04)
  As an HR Manager
  I want to finish the Add Employee wizard and save the employee
  So that the new employee record is stored once, with the right data

  # These scenarios really create employees in the OrangeHRM trial site.
  # The number of employees named like the new one is read from a search in a second browser tab.

  Background:
    Given the HR Manager is logged in and on the Employee List
    And the HR Manager opens the Add Employee popup

  @TC_029 @static
  Scenario: TC_029 Onboarding page opens with step 3 highlighted and shows Event Template, Prev and Save
    Given the HR Manager reaches the Job step with valid employee data
    When the HR Manager clicks Next on the Job page
    Then the Onboarding page is shown with step 3 highlighted
    And the Onboarding page shows the Event Template dropdown, the Prev button and the Save button

  @TC_030 @static
  Scenario: TC_030 An employee is saved without selecting an Event Template
    Given the HR Manager notes how many employees named "Preeti Singh" are found by search
    And the HR Manager reaches the Onboarding page with valid employee data
    When the HR Manager leaves Event Template as "-- Select --" and clicks Save
    Then the Successfully Saved message is shown
    And the number of employees named "Preeti Singh" has increased by 1

  @TC_031 @static
  Scenario: TC_031 The Save button is disabled after it is clicked
    Given the HR Manager reaches the Onboarding page with valid employee data
    When the HR Manager clicks Save
    Then the Save button is disabled

  @TC_032 @static
  Scenario: TC_032 Prev on Onboarding returns to the Job step with the data retained
    Given the HR Manager reaches the Job step with valid employee data
    And the HR Manager enters Probation End Date "31 Dec 2026"
    And the HR Manager clicks Next on the Job page
    And the Onboarding page opens
    When the HR Manager clicks Prev on the Onboarding page
    Then the Job page opens with Probation End Date "31 Dec 2026" retained

  @TC_033 @static
  Scenario: TC_033 Data edited after going back is saved with the employee
    Given the HR Manager reaches the Onboarding page with a unique last name and Gender "Female"
    When the HR Manager goes back with Prev to the Personal Details page
    And the HR Manager changes Gender to "Male"
    And the HR Manager clicks Next on the Personal Details page
    And the HR Manager clicks Next on the Job page
    And the HR Manager clicks Save
    Then the Successfully Saved message is shown
    And the saved employee has Gender "Male"

  @TC_034 @static
  Scenario: TC_034 An employee is created end to end with mandatory fields only
    Given the HR Manager notes how many employees named "Preeti Singh" are found by search
    When the HR Manager enters First Name "Preeti" and Last Name "Singh"
    And selects Joined Date "01 Dec 2026" and Location "Mumbai Engineering Center"
    And clicks Next
    And the HR Manager selects only Nationality "Indian" and leaves all optional fields empty
    And the HR Manager clicks Next on the Personal Details page
    And the HR Manager clicks Next on the Job page
    And the HR Manager clicks Save
    Then the Successfully Saved message is shown
    And the number of employees named "Preeti Singh" has increased by 1

  @TC_035 @static
  Scenario: TC_035 An Employee Id is auto-generated for the saved employee
    Given the HR Manager notes the Employee Ids of employees named "Preeti Singh"
    And Auto Generate Employee ID is ON
    And the HR Manager reaches the Onboarding page with valid employee data
    When the HR Manager clicks Save
    Then the Successfully Saved message is shown
    And a new unique Employee Id is assigned to the employee named "Preeti Singh"

  @TC_036 @negative
  Scenario: TC_036 Double-clicking Save creates only one employee
    Given the HR Manager notes how many employees named "Preeti Singh" are found by search
    And the HR Manager reaches the Onboarding page with valid employee data
    When the HR Manager double-clicks Save
    Then the Successfully Saved message is shown
    And the number of employees named "Preeti Singh" has increased by 1

  @TC_037 @static @datadriven @parameterised
  Scenario Outline: TC_037 Employees from the data sheet are created end to end for different Locations
    Given the HR Manager notes how many employees named "<first> <last>" are found by search
    When the HR Manager enters First Name "<first>" and Last Name "<last>"
    And the HR Manager selects Location "<location>"
    And clicks Next
    And the HR Manager selects only Nationality "Indian" and leaves all optional fields empty
    And the HR Manager clicks Next on the Personal Details page
    And the HR Manager keeps Work Schedule as "India Default Schedule" on the Job page
    And the HR Manager clicks Next on the Job page
    And the HR Manager leaves Event Template as "-- Select --" and clicks Save
    Then the Successfully Saved message is shown
    And the number of employees named "<first> <last>" has increased by 1

    Examples:
      | first  | last   | location                  |
      | Preeti | Singh  | Mumbai Engineering Center |
      | Rahul  | Sharma | London Hub                |
      | Anita  | Verma  | Sydney HQ                 |

  @TC_038 @static @negative @datadriven @parameterised
  Scenario Outline: TC_038 Duplicate Employee Ids from the data sheet are rejected for every Location
    When the HR Manager turns Auto Generate Employee ID OFF
    And the HR Manager enters Employee Id "<employeeId>"
    And the HR Manager enters First Name "Preeti" and Last Name "Singh"
    And the HR Manager selects Location "<location>"
    And the HR Manager completes the remaining wizard steps with Nationality "Indian" and Work Schedule "India Default Schedule" and clicks Save
    Then an error that the Employee Id already exists is shown
    And no employee is saved

    Examples: 0123, 1061 and EMP101 are existing Employee Ids
      | employeeId | location                  |
      | 0123       | Mumbai Engineering Center |
      | 0123       | London Hub                |
      | 1061       | Mumbai Engineering Center |
      | 1061       | London Hub                |
      | EMP101     | Mumbai Engineering Center |
      | EMP101     | London Hub                |
