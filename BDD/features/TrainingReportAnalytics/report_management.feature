Feature: Reports and scheduled reports
  As an HR administrator
  I want to manage reports and report schedules
  So that report data and schedules are correct

  @TC_Report_02_01 @Static @mutating
  Scenario: Create a custom report with fixed values
    Given I am logged in
    When I create custom report "Cucumber Active Subunit Headcount 2026-12-11 1506" with criteria "Sub Unit" set to "Human Resources" and display field "Employee Id"
    Then the custom report is saved successfully

  @TC_Report_02_02 @Negative
  Scenario: Reject a blank custom report name
    Given I am logged in
    When I try to save a custom report with name "   "
    Then the custom report required field error is shown

  @TC_Report_02_03 @Parameterised @mutating
  Scenario: Save custom reports for each include option
    Given I am logged in
    When I create custom reports for include options using this test data
      | reportName                                 | criteria | criteriaValue   | displayField | includeOption             |
      | Cucumber Current Employees 2026-12-11 1506 | Sub Unit | Human Resources | Employee Id | Current Employees Only     |
      | Cucumber Current and Past 2026-12-11 1506  | Sub Unit | Human Resources | Employee Id | Current and Past Employees |
      | Cucumber Past Employees 2026-12-11 1506    | Sub Unit | Human Resources | Employee Id | Past Employees Only        |
    Then every custom report include-option row is saved

  @TC_Report_02_04 @DataDriven @mutating
  Scenario: Create custom reports from multiple data rows
    Given I am logged in
    When I create custom reports using this test data
      | reportName                             | criteria          | criteriaValue       | displayField | expected |
      | Cucumber Subunit Count 2026-12-11 1506 | Sub Unit          | Human Resources     | Employee Id  | valid    |
      | Cucumber Active Staff 2026-12-11 1506  | Employment Status | Full-Time Permanent | Employee Id  | valid    |
    Then every custom report data row is processed

  @TC_Report_02_05 @DataDriven @mutating
  Scenario: Edit custom reports from multiple data rows
    Given I am logged in
    When I edit custom reports using this test data
      | reportName                                        | displayField  | expected |
      | Cucumber Active Subunit Headcount 2026-12-11 1506 | Employee Name | saved |
      | Cucumber Active Subunit Headcount 2026-12-11 1506 | Employee Id   | saved |
    Then every custom report edit row is processed

  @TC_Report_02_06 @Boundary
  Scenario: Check custom report name length boundaries
    Given I am logged in
    When I test custom report names with minimum value "R" and maximum length "75"
    Then the custom report name boundaries are handled

  @TC_Report_03_01 @Static
  Scenario: Run Leave Entitlements and Usage Report
    Given I am logged in
    When I run report "Leave Entitlements and Usage Report" for leave type "Annual Leave"
    Then the leave report table shows column "Balance"

  @TC_Report_03_02 @Negative
  Scenario: Reject an inverted report date range
    Given I am logged in
    When I run report "Attendance Hours Report" with start date "2026-12-31" and end date "2026-01-01"
    Then the report date validation is shown

  @TC_Report_03_03 @Parameterised
  Scenario: Export reports in the requested formats
    Given I am logged in
    When I export reports using this test data
      | reportName                          | format |
      | Employee Progress Report            | CSV    |
      | Employee Progress Report            | PDF    |
    Then every requested report export is downloaded

  @TC_Report_03_04 @DataDriven
  Scenario: Run reports using multiple filter rows
    Given I am logged in
    When I run reports using this test data
      | reportName                     | filterKey  | filterValue      | expectedColumns |
      | Leave Entitlements and Usage Report | Leave Type | Annual Leave | Balance |
      | Leave Entitlements and Usage Report | Leave Type | Sick Leave   | Balance |
    Then every report filter row shows its expected columns

  @TC_Report_03_05 @DataDriven
  Scenario: Verify report exports using multiple data rows
    Given I am logged in
    When I verify report exports using this test data
      | reportName                                        | format | sampleRow       | expectedValue |
      | Cucumber Active Subunit Headcount 2026-12-11 1506 | CSV    | Employee Id     | 1007          |
      | Employee Progress Report                          | PDF    | Employee Number | Aaron Hamilton |
    Then every exported report row is checked

  @TC_Report_03_06 @Boundary
  Scenario: Display empty report data cleanly
    Given I am logged in
    When I run report "Cucumber Active Subunit Headcount 2026-12-11 1506" with search value "ZZZ_NoRecords_999" that returns no records
    Then a clean no-data report state is displayed

  @TC_Report_04_01 @Static
  Scenario: Check initial scheduled report counts
    Given I am logged in
    When I open scheduled reports
    Then the scheduled report counts are "2" total, "2" activated, and "0" deactivated, with "Leave Usage Report" and "Employee Birthdays"

  @TC_Report_04_02 @Negative
  Scenario: Reject an unknown scheduled report search
    Given I am logged in
    When I search scheduled reports for "ZZZ_Unknown_Schedule_000"
    Then a clear scheduled report no-data state is displayed

  @TC_Report_04_03 @Parameterised
  Scenario: Filter scheduled reports by each status
    Given I am logged in
    When I filter scheduled reports using this test data
      | scheduleStatus |
      | All            |
      | Activated      |
      | Deactivated    |
    Then every scheduled-report status row is applied

  @TC_Report_04_04 @DataDriven
  Scenario: Search schedules using multiple data rows
    Given I am logged in
    When I search schedules using this test data
      | keyword            | expectedCount | expectedSchedule    |
      | Leave Usage Report | 1             | Leave Usage Report  |
      | Employee Birthdays | 1             | Employee Birthdays  |
    Then every schedule search row is checked

  @TC_Report_04_05 @DataDriven
  Scenario: Verify scheduled-report details using multiple data rows
    Given I am logged in
    When I inspect scheduled reports using this test data
      | scheduleName       | startDate        | createdBy      | status    |
      | Leave Usage Report | Tue, 31 Oct 2023 | Aaron Hamilton | Activated |
      | Employee Birthdays | Wed, 18 Oct 2023 | Aaron Hamilton | Activated |
    Then every scheduled-report detail row is checked

  @TC_Report_04_06 @Boundary
  Scenario: Switch rapidly between report sub-tabs
    Given I am logged in
    When I switch "3" times between Reports and Scheduled Reports
    Then no stale report tab state is displayed

  @TC_Report_05_01 @Static @mutating
  Scenario: Create a monthly scheduled report
    Given I am logged in
    When I create a scheduled report using this test data
      | scheduleName                            | reportName                                 | frequency | recipient                    | time  | format |
      | Cucumber Leave Usage Monthly 2026-12-11 | Leave Entitlements and Usage Report Copy 1 | Monthly   | aaron.hamilton@orangehrm.com | AUTO | CSV |
    Then the scheduled report is saved successfully

  @TC_Report_05_02 @Negative
  Scenario: Reject invalid scheduled report fields
    Given I am logged in
    When I create schedule "Cucumber Invalid Schedule" with report "" and recipient "invalid-email-format"
    Then schedule field validation is shown

  @TC_Report_05_03 @Parameterised @mutating
  Scenario: Configure schedules for each frequency
    Given I am logged in
    When I create scheduled reports for each frequency using this test data
      | scheduleName                          | reportName                                 | frequency | recipient                    | time  | format |
      | Cucumber Frequency Daily 2026-12-11   | Leave Entitlements and Usage Report Copy 1 | Daily     | aaron.hamilton@orangehrm.com | AUTO | CSV |
      | Cucumber Frequency Weekly 2026-12-11  | Leave Entitlements and Usage Report Copy 1 | Weekly    | aaron.hamilton@orangehrm.com | AUTO | CSV |
      | Cucumber Frequency Monthly 2026-12-11 | Leave Entitlements and Usage Report Copy 1 | Monthly   | aaron.hamilton@orangehrm.com | AUTO | CSV |
    Then every schedule frequency row is saved

  @TC_Report_05_04 @DataDriven @mutating
  Scenario: Create schedules from multiple data rows
    Given I am logged in
    When I create scheduled reports using this test data
      | scheduleName                        | reportDropdown                             | frequency | recipientEmail               | time  | format | expectedResult |
      | Cucumber Leave Usage Row 2026-12-11 | Leave Entitlements and Usage Report Copy 1 | Monthly   | aaron.hamilton@orangehrm.com | AUTO | CSV    | valid |
      | Cucumber Birthdays Row 2026-12-11   | Employee Birthdays                         | Weekly    | aaron.hamilton@orangehrm.com | AUTO | CSV    | valid |
    Then every schedule data row is processed

  @TC_Report_05_05 @DataDriven @mutating
  Scenario: Update schedules using multiple data rows
    Given I am logged in
    When I update scheduled reports using this test data
      | scheduleName                            | actionType | updatedValue | expectedState |
      | Cucumber Leave Usage Monthly 2026-12-11 | Frequency  | Daily        | Daily       |
      | Cucumber Frequency Daily 2026-12-11     | Deactivate | false        | Deactivated |
    Then every schedule update row is applied

  @TC_Report_05_06 @Boundary
  Scenario: Check scheduled report start date boundaries
    Given I am logged in
    When I check schedule start dates "2020-01-01" and "2030-12-31"
    Then the schedule start dates are validated clearly
