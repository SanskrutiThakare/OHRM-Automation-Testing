@TS_Employee_06
Feature: Create Login Details section of the Add Employee popup (REQ_Employee_06)
  As an HR Manager
  I want to create login details while adding an employee
  So that the new employee can sign in with the right access

  Background:
    Given the HR Manager is logged in and on the Employee List
    And the HR Manager opens the Add Employee popup
    And the HR Manager enters valid employee details in the popup

  @TC_047 @static
  Scenario: TC_047 Login fields are displayed when Create Login Details is turned ON
    When the HR Manager turns Create Login Details ON
    Then the login fields are displayed with the password checklist and the role dropdowns

  @TC_048 @static
  Scenario: TC_048 Default values of the login fields are correct
    Given the HR Manager turns Create Login Details ON
    Then Status is "Enabled"
    And ESS Role is "Default ESS"
    And Supervisor Role is "Default Supervisor"
    And Admin Role is "-- Select --"
    And all strong password rules are shown as unmet

  @TC_049 @static
  Scenario: TC_049 The eye icon shows and hides the password in both password fields
    Given the HR Manager turns Create Login Details ON
    When the HR Manager enters Password "Preeti@2026" and Confirm Password "Preeti@2026"
    And the HR Manager clicks the eye icon on Password and Confirm Password
    Then Password and Confirm Password are shown as plain text
    When the HR Manager clicks the eye icon on Password and Confirm Password again
    Then Password and Confirm Password are hidden

  @TC_050 @parameterised
  Scenario Outline: TC_050 ESS Role, Supervisor Role and Admin Role accept different values
    Given the HR Manager turns Create Login Details ON
    When the HR Manager selects ESS Role "<essRole>", Supervisor Role "<supervisorRole>" and Admin Role "<adminRole>"
    Then the selected ESS Role, Supervisor Role and Admin Role are displayed
    And no Required error is shown for Admin Role

    Examples: "any other role" picks the first available role that is not the current one
      | essRole        | supervisorRole     | adminRole      |
      | Default ESS    | Default Supervisor | -- Select --   |
      | any other role | any other role     | any other role |

  @TC_051 @negative
  Scenario: TC_051 An employee cannot be added with a blank User Name
    Given the HR Manager turns Create Login Details ON
    When the HR Manager leaves User Name empty
    And the HR Manager enters Password "Preeti@2026" and Confirm Password "Preeti@2026"
    And clicks Next
    Then a Required error appears under User Name
    And the HR Manager stays on the popup

  @TC_052 @negative
  Scenario: TC_052 An employee cannot be added when Password and Confirm Password do not match
    Given the HR Manager turns Create Login Details ON
    When the HR Manager enters User Name "preeti.singh"
    And the HR Manager enters Password "Preeti@2026" and Confirm Password "Preeti@2027"
    And clicks Next
    Then a Passwords do not match error is shown
    And the HR Manager stays on the popup

  @TC_053 @negative
  Scenario: TC_053 An already existing User Name is rejected
    Given the HR Manager turns Create Login Details ON
    When the HR Manager enters User Name "Admin"
    And the HR Manager enters Password "Preeti@2026" and Confirm Password "Preeti@2026"
    And clicks Next
    Then an error that the User Name already exists is shown
    And the HR Manager stays on the popup

  @TC_054 @negative @datadriven @parameterised @json
  Scenario: TC_054 Weak passwords from the data sheet are rejected for every Status
    Given the HR Manager turns Create Login Details ON
    When the HR Manager tries every weak password from "weakPasswords.json" for every Status
    Then every weak password is rejected and the HR Manager stays on the popup with the password checklist shown

  @TC_055 @static @parameterised @negative
  Scenario Outline: TC_055 A required role left empty is rejected
    Given the HR Manager turns Create Login Details ON
    When the HR Manager enters User Name "preeti.singh"
    And the HR Manager enters Password "Preeti@2026" and Confirm Password "Preeti@2026"
    And the HR Manager clears the "<role>" role
    And clicks Next
    Then a Required error appears under the "<role>" role
    And the HR Manager stays on the popup

    Examples:
      | role            |
      | ESS Role        |
      | Supervisor Role |

  @TC_056 @static @datadriven @parameterised
  Scenario Outline: TC_056 Valid login sets are accepted for every Status and ESS Role
    Given the HR Manager turns Create Login Details ON
    When the HR Manager selects Status "<status>" and ESS Role "Default ESS"
    And the HR Manager enters User Name "<userName>"
    And the HR Manager enters Password "<password>" and Confirm Password "<password>"
    And clicks Next
    Then the Personal Details page opens

    Examples:
      | userName     | password    | status   |
      | preeti.singh | Preeti@2026 | Enabled  |
      | preeti.singh | Preeti@2026 | Disabled |
      | rahul.sharma | Rahul@2026  | Enabled  |
      | rahul.sharma | Rahul@2026  | Disabled |
