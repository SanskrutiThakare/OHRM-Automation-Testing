Feature: Bulk Assign Leave form behavior

  Background:
    Given the user is logged in and is on the Bulk Assign Leave page for TS_BulkAssign_03

  @TS_BulkAssign_03 @TC_BulkAssign_13
  Scenario: Reject a bulk assignment that overlaps existing leave
    When the user selects Annual Leave - AU
    And the user enters the existing leave range from "2027-01-07" to "2027-01-13"
    And the user selects the Administration subunit
    And the employee count shows five matches
    And the user submits the bulk assignment
    Then OrangeHRM reports at least one overlapping leave rejection

  @TS_BulkAssign_03 @TC_BulkAssign_14
  Scenario: Filter the employee list to the Administration subunit
    When the user selects Annual Leave - AU
    And the selected leave type is displayed
    And the user selects the Administration subunit
    Then the employee count shows five matches

  @TS_BulkAssign_03 @TC_BulkAssign_15
  Scenario: Default To Date to the entered From Date
    When the user selects Annual Leave - AU
    And the user enters a valid From Date only
    And the From Date is accepted by the form
    Then the To Date matches the From Date

  @TS_BulkAssign_03 @TC_BulkAssign_16
  Scenario: Reject a To Date earlier than the From Date
    When the user selects Annual Leave - AU
    And the user enters a From Date later than the To Date
    And the user submits the invalid date range
    Then the date range validation is displayed

  @TS_BulkAssign_03 @TC_BulkAssign_17
  Scenario: Accept a comment at the 250-character boundary
    When the user selects Annual Leave - AU
    And the user enters a 250-character comment
    And the Bulk Assign form remains ready for editing
    Then the comment field contains 250 characters
