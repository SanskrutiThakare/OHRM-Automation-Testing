@TS_Employee_05
Feature: Employee List, wizard navigation and access (REQ_Employee_05)
  As an HR Manager
  I want clear navigation through the Add Employee wizard and safe handling of direct access
  So that I always know where I am and no partial or unauthorised employee is created

  # No Background: each scenario starts from a different place (home page, list, popup, wizard, other user, other browser).

  @TC_039 @static
  Scenario: TC_039 The Employee Management menu opens the Employee List
    Given the HR Manager is logged in and on the home page
    When the HR Manager clicks Employee Management in the left menu
    Then the Employee List page opens
    And Employee Management is highlighted in the menu

  @TC_040 @static
  Scenario: TC_040 The wizard URL changes for each step
    Given the HR Manager is logged in and on the Employee List
    And the HR Manager opens the Add Employee popup
    Then the URL contains "pim/employees"
    When the HR Manager fills all mandatory fields with valid data
    And clicks Next
    Then the URL contains "pim/wizard/personal_details"
    When the HR Manager selects only Nationality "Indian" and leaves all optional fields empty
    And the HR Manager clicks Next on the Personal Details page
    Then the URL contains "pim/wizard/job"
    When the HR Manager clicks Next on the Job page
    Then the URL contains "pim/wizard/onboarding"

  @TC_041 @static
  Scenario: TC_041 The stepper shows the correct progress at each step
    Given the HR Manager is logged in and on the Employee List
    And the HR Manager opens the Add Employee popup
    When the HR Manager fills all mandatory fields with valid data
    And clicks Next
    Then step 1 of the stepper is highlighted
    And the number of completed steps shown in green is 0
    When the HR Manager selects only Nationality "Indian" and leaves all optional fields empty
    And the HR Manager clicks Next on the Personal Details page
    Then step 2 of the stepper is highlighted
    And the number of completed steps shown in green is 1
    When the HR Manager clicks Next on the Job page
    Then step 3 of the stepper is highlighted
    And the number of completed steps shown in green is 2

  # Chrome uses the installed Chrome (or the bundled Chromium if Chrome is missing), Edge needs the msedge channel:
  #   npx playwright install firefox msedge
  @TC_042 @parameterised
  Scenario Outline: TC_042 The Add Employee wizard works in different browsers
    Given the HR Manager opens the application in "<browser>"
    And the HR Manager is logged in and on the Employee List
    And the HR Manager opens the Add Employee popup
    When the HR Manager creates an employee through all the wizard steps
    Then the Successfully Saved message is shown

    Examples:
      | browser |
      | Chrome  |
      | Firefox |
      | Edge    |

  @TC_043 @datadriven
  Scenario Outline: TC_043 Employees can be searched by name in the Employee List using multiple values
    Given the HR Manager is logged in and on the Employee List
    When the HR Manager searches the Employee List for "<name>"
    Then matching employees named "<name>" are listed

    Examples: the employees are created by TC_034 and TC_037
      | name         |
      | Preeti Singh |
      | Rahul Sharma |
      | Anita Verma  |

  @TC_044 @negative
  Scenario: TC_044 Direct access to the Job step without completing step 1 is blocked
    Given the HR Manager is logged in and on the Employee List
    When the HR Manager opens the Job step URL directly in a new tab
    Then the Job page is not shown with empty data
    And the HR Manager is sent to the Employee List or Personal Details

  @TC_045 @negative
  Scenario: TC_045 Browser Back and a page refresh in the middle of the wizard do not create a duplicate or partial employee
    Given the HR Manager is logged in and on the Employee List
    And the HR Manager notes how many employees named "Preeti Singh" are found by search
    And the HR Manager opens the Add Employee popup
    And the HR Manager reaches the Personal Details page with valid employee data
    When the HR Manager clicks the browser Back button
    Then the HR Manager is back on the previous page or the wizard has restarted
    And the number of employees named "Preeti Singh" has increased by 0
    When the HR Manager goes through the wizard again up to the Job page and refreshes the browser
    Then the HR Manager is back on the previous page or the wizard has restarted
    And the number of employees named "Preeti Singh" has increased by 0

  # Needs ESS_USER and ESS_PASS in .env (a user without PIM add permission). The scenario is skipped when they are empty.
  @TC_046 @negative
  Scenario: TC_046 A user without add-employee permission cannot see the Add Employee button
    Given an ESS user is logged in
    When the ESS user opens Employee Management
    Then the Add Employee plus button is not displayed
    And direct access to the Add Employee wizard URL is denied
