@TS_Employee_02
Feature: Personal Details step of the Add Employee wizard (REQ_Employee_02)
  As an HR Manager
  I want to enter personal details for a new employee
  So that the identity and personal information is accurate

  Background:
    Given the HR Manager is logged in and on the Employee List
    And the HR Manager opens the Add Employee popup
    And the HR Manager reaches the Personal Details page with valid employee data

  @TC_011 @static
  Scenario: TC_011 Personal Details page opens with step 1 highlighted and all fields displayed
    Then the Personal Details page is shown with the stepper at step 1 of 3
    And all the personal detail fields are displayed

  @TC_012 @parameterised
  Scenario Outline: TC_012 Marital Status, Gender and Nationality accept different values
    When the HR Manager selects Marital Status "<marital>", Gender "<gender>" and Nationality "<nationality>"
    Then Marital Status "<marital>", Gender "<gender>" and Nationality "<nationality>" are displayed in their fields

    Examples: every listed value is used at least once
      | marital    | gender     | nationality  |
      | Single     | Female     | Indian       |
      | Married    | Male       | American     |
      | Common Law | Non-Binary | Australian   |
      | Single     | Female     | Argentinean  |

  @TC_013 @datadriven
  Scenario Outline: TC_013 Other Id and SSN accept multiple sets of values
    When the HR Manager enters Other Id "<otherId>" and SSN "<ssn>"
    Then Other Id "<otherId>" and SSN "<ssn>" are displayed

    Examples:
      | otherId | ssn          |
      | OID001  | 123456789012 |
      | OID002  | 987654321098 |
      |         |              |

  @TC_014 @parameterised
  Scenario Outline: TC_014 Driver's License Number and License Expiry Date accept different values
    When the HR Manager enters Driver's License Number "<licenseNo>" and License Expiry Date "<expiry>"
    Then Driver's License Number "<licenseNo>" and License Expiry Date "<expiry>" are displayed

    Examples:
      | licenseNo      | expiry      |
      | MH0120260001   | 31 Dec 2030 |
      | KA0520250099   | 15 Jun 2032 |

  @TC_015 @datadriven
  Scenario Outline: TC_015 Multiple sets of personal details are accepted
    When the HR Manager enters Date of Birth "<dob>", Marital Status "<marital>", Gender "<gender>" and Nationality "<nationality>"
    And the HR Manager clicks Next on the Personal Details page
    Then the Job step opens

    Examples:
      | dob         | marital    | gender     | nationality |
      | 06 Nov 2003 | Single     | Female     | Indian      |
      | 14 Feb 1990 | Married    | Male       | American    |
      | 01 Jan 1985 | Common Law | Non-Binary | Australian  |

  @TC_016 @static
  Scenario: TC_016 Only mandatory fields are enough to move to the Job step
    When the HR Manager selects only Nationality "Indian" and leaves all optional fields empty
    And the HR Manager clicks Next on the Personal Details page
    Then the Job step opens without errors

  @TC_017 @negative @datadriven @json
  Scenario: TC_017 Invalid Date of Birth values from the data sheet are rejected for every Gender
    When the HR Manager tries every invalid Date of Birth from "invalidDob.json" for every Gender
    Then every invalid Date of Birth is rejected and the HR Manager stays on the Personal Details page

  @TC_018 @negative @parameterised
  Scenario Outline: TC_018 Blank Nationality does not block the next step for each Marital Status
    When the HR Manager selects Marital Status "<marital>" and leaves Nationality as "-- Select --"
    And the HR Manager clicks Next on the Personal Details page
    Then the Job step opens without errors

    Examples:
      | marital    |
      | Single     |
      | Married    |
      | Common Law |
