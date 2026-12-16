
Feature: Assign Leave - Mandatory Field Validation

  Background:
    Given the user is logged in as an HR Manager and is on the Assign Leave page

  @TS_AssignLeave@TC_functionalTesting_AssignLeave_01
  Scenario: Verify validation messages when all mandatory fields are empty
    When the user leaves all mandatory fields empty
    And clicks on the Assign button
    Then the system should display required field validation messages

  @TS_AssignLeave@TC_functionalTesting_AssignLeave_02
  Scenario: Verify validation for an employee who does not exist
    When the user enters an invalid employee name "NonExistentUser999"
    And enters From Date "2026-12-10" and To Date "2026-12-11"
    But clicks on the Assign button
    Then the system should display an invalid employee name message

  @TS_AssignLeave@TC_functionalTesting_AssignLeave_03
  Scenario: Verify validation when dates are not entered
    When the user selects a valid employee
    But clicks on the Assign button without entering dates
    Then the system should display required field validation messages

  @TS_AssignLeave@TC_functionalTesting_AssignLeave_04
  Scenario: Verify validation when To Date is left empty
    When the user selects a valid employee
    And enters From Date "2026-12-10" while leaving To Date empty
    And clicks on the Assign button
    Then the system should display a required validation message

  @TS_AssignLeave@TC_functionalTesting_AssignLeave_05
  Scenario: Verify that the entered dates are displayed correctly
    When the user selects a valid employee
    And enters From Date "2026-12-17" and To Date "2026-12-14"
    Then the From Date field should display "2026-12-17"
    And the To Date field should display "2026-12-14"

  @TS_AssignLeave@TC_functionalTesting_AssignLeave_06
  Scenario: Verify that the same date can be entered for both date fields
    When the user selects a valid employee
    And enters From Date "2026-12-18" and To Date "2026-12-18"
    Then both date fields should display "2026-12-18"