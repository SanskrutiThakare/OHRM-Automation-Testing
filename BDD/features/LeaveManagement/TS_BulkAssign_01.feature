Feature: Bulk Assign Leave validations

  Background:
    Given the user is logged in and is on the Bulk Assign Leave page

  @TS_BulkAssign_01 @TC_BulkAssign_02
  Scenario: Allow Leave Type selection before entering dates
    When the user selects a valid Bulk Assign Leave Type without submitting
    Then From Date and To Date should remain empty

  @TS_BulkAssign_01 @TC_BulkAssign_03
  Scenario: Default To Date to From Date when it is omitted
    When the user selects a valid Bulk Assign Leave Type and enters From Date
    Then To Date should default to From Date

  @TS_BulkAssign_01 @TC_BulkAssign_04
  Scenario: Reject a To Date earlier than From Date
    When the user enters a Bulk Assign date range with To Date before From Date
    Then the Bulk Assign date range validation should be displayed

  @TS_BulkAssign_01 @TC_BulkAssign_06 @DataDrivenTable
  Scenario: Enforce the comment length limit with feature-table data
    When the user loads comment cases from this feature data table:
      | case          | comment        | expectedLength | expectedError                     |
      | special chars | Holiday @2026! | 14             |                                   |
      | max limit     | repeat:A:250   | 250            |                                   |
      | over limit    | repeat:B:300   | 300            | Should not exceed 250 characters |
    Then the comment field should enforce the 250-character limit

  @TS_BulkAssign_01 @TC_BulkAssign_06 @DataDrivenExcel
  Scenario: Enforce the comment length limit with Excel data
    When the user loads comment cases from Excel workbook "TC_BulkAssign_06.xlsx" and sheets "CommentCases"
    Then the comment field should enforce the 250-character limit
