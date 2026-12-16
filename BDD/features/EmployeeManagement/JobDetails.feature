@TS_Employee_03
Feature: Job (Employment Details) step of the Add Employee wizard (REQ_Employee_03)
  As an HR Manager
  I want to enter the job details for a new employee
  So that the working terms, dates and contract details are correct

  # The employee in the Background has Joined Date 01 Dec 2026 (TC_021, TC_026 depend on it).

  Background:
    Given the HR Manager is logged in and on the Employee List
    And the HR Manager opens the Add Employee popup
    And the HR Manager reaches the Personal Details page with valid employee data

  @TC_019 @static
  Scenario: TC_019 Job page loads with step 2 highlighted and all fields displayed
    When the HR Manager selects only Nationality "Indian" and leaves all optional fields empty
    And the HR Manager clicks Next on the Personal Details page and watches for the loader
    Then a loader is shown while the Job page loads
    And the Job page opens with step 2 highlighted
    And all the job fields are displayed

  @TC_020 @static
  Scenario: TC_020 Work Schedule and Attendance Calculation Basis are pre-filled by default
    Given the HR Manager moves to the Job step
    Then Work Schedule is "India Default Schedule"
    And Attendance Calculation Basis is "Work Schedule"

  @TC_021 @static
  Scenario: TC_021 Dates before the joining date show a message
    Given the HR Manager moves to the Job step
    When the HR Manager enters Probation End Date "31 Dec 2022"
    And the HR Manager enters Date of Permanency "31 Dec 2022"
    Then a message is shown that the date should be on or after the joining date

  @TC_022 @parameterised
  Scenario Outline: TC_022 Job Title, Employment Status, Job Category and Sub Unit accept different values
    Given the HR Manager moves to the Job step
    When the HR Manager selects any available Job Title, Employment Status and Job Category, and Sub Unit "<subUnit>"
    Then the selected Job Title, Employment Status, Job Category and Sub Unit are displayed

    Examples: "any available" picks the first option that is not the current one
      | subUnit         |
      | Marketing       |
      | Finance         |
      | Human Resources |
      | Sales           |

  @TC_023 @static
  Scenario: TC_023 Turning Include Employment Contract Details ON shows the contract dates
    Given the HR Manager moves to the Job step
    When the HR Manager turns Include Employment Contract Details ON
    Then the Contract Start Date and Contract End Date fields are displayed

  @TC_024 @datadriven
  Scenario Outline: TC_024 Multiple sets of Job details are accepted
    Given the HR Manager moves to the Job step
    When the HR Manager enters Probation End Date "<probation>", Date of Permanency "<permanency>", Sub Unit "<subUnit>" and any available Cost Center
    And the HR Manager clicks Next on the Job page
    Then the Onboarding page opens

    Examples:
      | probation   | permanency  | subUnit   |
      | 31 Dec 2026 | 31 Dec 2026 | Marketing |
      | 15 Jan 2027 | 15 Feb 2027 | Finance   |
      | 28 Feb 2027 | 31 Mar 2027 | Sales     |

  @TC_025 @negative
  Scenario: TC_025 Required error appears when Attendance Calculation Basis is cleared
    Given the HR Manager moves to the Job step
    When the HR Manager clears "Attendance Calculation Basis" on the Job page
    And the HR Manager clicks Next on the Job page
    Then a Required error appears under "Attendance Calculation Basis" on the Job page
    And the HR Manager stays on the Job page

  @TC_026 @negative
  Scenario: TC_026 Probation End Date earlier than the Joined Date is rejected
    Given the HR Manager moves to the Job step
    When the HR Manager enters Probation End Date "15 Nov 2026"
    And the HR Manager clicks Next on the Job page
    Then a validation error is shown on the Job page
    And the HR Manager stays on the Job page

  @TC_027 @negative @datadriven @parameterised @json
  Scenario: TC_027 Invalid contract date pairs from the data sheet are rejected for every Employment Status
    Given the HR Manager moves to the Job step
    When the HR Manager tries every invalid contract date pair from "contractDates.json" for every Employment Status
    Then every invalid contract date pair is rejected and the HR Manager stays on the Job page

  @TC_028 @static @parameterised @negative
  Scenario Outline: TC_028 Required error appears when Work Schedule is cleared for each Sub Unit
    Given the HR Manager moves to the Job step
    When the HR Manager selects Sub Unit "<subUnit>"
    And the HR Manager clears "Work Schedule" on the Job page
    And the HR Manager clicks Next on the Job page
    Then a Required error appears under "Work Schedule" on the Job page
    And the HR Manager stays on the Job page

    Examples:
      | subUnit         |
      | Marketing       |
      | Finance         |
      | Human Resources |
      | Sales           |
