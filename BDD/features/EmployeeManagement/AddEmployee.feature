@TS_Employee_01
Feature: Add Employee popup (REQ_Employee_01)
  As an HR Manager
  I want to use the Add Employee popup in the PIM module
  So that I can start creating a new employee

  Background:
    Given the HR Manager is logged in and on the Employee List
    And the HR Manager opens the Add Employee popup

  @TC_001
  Scenario: TC_001 Popup opens from the Employee List and shows all fields
    Then the popup shows First Name, Middle Name, Last Name, Joined Date and Location
    And the popup shows the Auto Generate Employee ID, Initiate Preboarding and Create Login Details toggles
    And the popup shows the Cancel and Next buttons

  @TC_002
  Scenario: TC_002 Default state of the popup is correct
    Then Auto Generate Employee ID is ON
    And Initiate Preboarding and Create Login Details are OFF
    And Joined Date is pre-filled with today's date
    And Location shows "-- Select --"

  @TC_003
  Scenario: TC_003 Valid mandatory data moves to Personal Details
    When the HR Manager enters First Name "Preeti" and Last Name "Singh"
    And selects Joined Date "01 Dec 2026" and Location "Mumbai Engineering Center"
    And clicks Next
    Then the Personal Details page opens
    And the First Name "Preeti" and Last Name "Singh" are retained

  @TC_005
  Scenario: TC_005 Switching Auto Generate Employee ID OFF shows the Employee Id field
    When the HR Manager turns Auto Generate Employee ID OFF
    Then the Employee Id field is shown and editable

  @TC_007
  Scenario: TC_007 Required errors appear when all mandatory fields are blank
    When the HR Manager leaves First Name and Last Name empty
    And clicks Next
    Then Required errors appear under First Name, Last Name and Location
    And the HR Manager stays on the popup

  @TC_008 @negative @known-defect
  Scenario: TC_008 Zero is rejected as First Name and Last Name
    When the HR Manager enters literal First Name "0" and Last Name "0"
    And selects Location "Mumbai Engineering Center"
    And clicks Next
    Then invalid name errors appear under First Name and Last Name
    And the HR Manager stays on the popup

  @TC_009 @negative @datadriven @known-defect
  Scenario Outline: TC_009 Invalid names are rejected for every Location
    When the HR Manager enters literal First Name "<first>" and Last Name "<last>"
    And selects Location "<location>"
    And clicks Next
    Then invalid name errors appear under First Name and Last Name
    And the HR Manager stays on the popup

    Examples:
      | first | last | location                  |
      | 0     | 0    | Mumbai Engineering Center |
      | 0     | 0    | London Hub                |
      | 0     | 0    | Sydney HQ                 |
      | @#$   | %^&  | Mumbai Engineering Center |
      | @#$   | %^&  | London Hub                |
      | @#$   | %^&  | Sydney HQ                 |
      | 123   | 456  | Mumbai Engineering Center |
      | 123   | 456  | London Hub                |
      | 123   | 456  | Sydney HQ                 |

  @TC_004 @datadriven
  Scenario Outline: TC_004 The popup accepts multiple sets of First Name, Last Name, Joined Date and Location
    When the HR Manager enters First Name "<first>" and Last Name "<last>"
    And selects Joined Date "<joined>" and Location "<location>"
    And clicks Next
    Then the Personal Details page opens
    And the First Name "<first>" and Last Name "<last>" are retained

    Examples:
      | first  | last   | joined      | location                  |
      | Preeti | Singh  | 01 Dec 2026 | Mumbai Engineering Center |
      | Rahul  | Sharma | 02 Dec 2026 | London Hub                |
      | Anita  | Verma  | 03 Dec 2026 | Sydney HQ                 |

  @TC_006 @static
  Scenario: TC_006 Cancel and the close X icon close the popup without creating an employee
    Given the HR Manager notes how many employees named "Preeti Singh" are listed
    When the HR Manager enters First Name "Preeti" and Last Name "Singh"
    And clicks Cancel
    Then the popup closes and the Employee List is shown
    When the HR Manager reopens the Add Employee popup
    And the HR Manager enters First Name "Preeti" and Last Name "Singh"
    And clicks the close X icon
    Then the popup closes and the Employee List is shown
    And no new employee named "Preeti Singh" is created

  @TC_010 @static @parameterised @negative
  Scenario Outline: TC_010 The popup rejects the form when each mandatory field is left blank in turn
    When the HR Manager fills all mandatory fields with valid data
    And clears the "<field>" field
    And clicks Next
    Then a Required error appears under "<field>"
    And the HR Manager stays on the popup

    Examples:
      | field      |
      | First Name |
      | Last Name  |
      | Location   |
