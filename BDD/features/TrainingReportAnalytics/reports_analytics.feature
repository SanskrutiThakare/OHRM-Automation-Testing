Feature: Reports and analytics catalogue
  As an HR administrator
  I want to search, filter, and open reports
  So that I can find the required analytics

  Background:
    Given I am using the configured browser

  @TC_Report_01 @Smoke
  Scenario: Reports page opens with search box
    Given I am logged in
    When I open Reports
    Then I see the report categories
    And I see and can use the search box

  @TC_Report_02 @Negative
  Scenario: Unknown report search
    Given I am logged in
    When I search for "XYZ_NoSuchReport_999"
    Then I see a no-results message
    But I don't see any matching report cards
    And I see no application JavaScript errors

  @TC_Report_03 @Functional
  Scenario: Report tabs work
    Given I am logged in
    When I open Reports
    And I select All Reports, Standard Reports, My Reports, and Recent Reports
    Then I see the matching reports for each tab

  @TC_Report_04 @Functional @DataDriven
  Scenario: Search reports from JSON test data
    Given I am logged in
    When I search each report from the JSON file "reports_search.json"
    Then I see results for every report data row

  @TC_Report_05 @Functional @DataDriven
  Scenario: Open reports from CSV test data
    Given I am logged in
    When I open each report from the CSV file "reports_open.csv"
    Then I see the expected category and view for every report row

  @TC_Report_07 @DataDriven @Functional
  Scenario: Search reports from Excel test data
    Given I am logged in
    When I search each report from Excel workbook "reports_ddt.xlsx" worksheet "SearchCases" and verify these data rows
      | ID        | searchTerm                                      | expectedMatch                                   | expectedResult |
      | SEARCH-01 | Employee Progress Report                        | Employee Progress Report                        | match          |
      | SEARCH-02 | Employee Tasks Report                           | Employee Tasks Report                           | match          |
      | SEARCH-03 | Event Progress Report                           | Event Progress Report                           | match          |
      | SEARCH-04 | Employee Acknowledgments of News and Documents  | Employee Acknowledgments of News and Documents  | match          |
      | SEARCH-05 | Employee Contact Details                        | Employee Contact Details                        | match          |
      | SEARCH-06 | Employee Job Details                            | Employee Job Details                            | match          |
      | SEARCH-07 | Employees with Over 5 Years of Service          | Employees with Over 5 Years of Service          | match          |
      | SEARCH-08 | Training Session Information                    | Training Session Information                    | match          |
      | SEARCH-09 | Participating Session Information               | Participating Session Information               | match          |
      | SEARCH-10 | Attendance Hours Report                         | Attendance Hours Report                         | match          |
    Then I see results for every report data row

  @TC_Report_09 @DataDriven @excel_cell_data
  Scenario: Search selected reports using Excel IDs from a feature data table
    Given I am logged in
    When I search the Excel cases listed in this data table
      | fileName          | sheetName  | testCaseId |
      | reports_ddt.xlsx  | SearchCases | SEARCH-01   |
      | reports_ddt.xlsx  | SearchCases | SEARCH-02   |
      | reports_ddt.xlsx  | SearchCases | SEARCH-06   |
    Then I see results for every report data row

  @TC_Report_08 @DataDriven @Functional
  Scenario: Open reports from the second Excel worksheet
    Given I am logged in
    When I open each report from Excel workbook "reports_ddt.xlsx" worksheet "OpenCases" and verify these data rows
      | ID      | reportName                   | category       | expectedView                 |
      | OPEN-01 | Employee Progress Report     | On/Offboarding | Employee Progress Report     |
      | OPEN-02 | Training Session Information | Training       | Training Session Information |
    Then I see the expected category and view for every report row

  @TC_Report_10 @DataDriven @ExcelSingleRow
  Scenario: Open one report by selected Excel ID
    Given I am logged in
    When I open report from Excel workbook "reports_ddt.xlsx" worksheet "OpenCases" using ID "OPEN-01"
    Then I see results for the selected report data row

  @TC_Report_06 @Sanity
  Scenario: Clearing search restores reports
    Given I am logged in
    When I search for "Employee Progress Report"
    And I clear the search box
    Then I see the full report list again
