@SurveyReports
Feature: Survey Campaign Reports and Filters

  Background:
    Given I open the Survey Campaigns page for reports using Excel file "surveyReportsData.xlsx"

  @TC_functionalTesting_Surveys_17 @Positive @Excel @DataDriven @Smoke
  Scenario: Open Detailed and Summary reports with matching campaign titles
    When I open each campaign report from Excel file "surveyReportsData.xlsx"
    Then every report shows the campaign title and report tab name

  @TC_functionalTesting_Surveys_18 @Positive @Excel @DataDriven
  Scenario: Filter Detailed Survey Report by Location, Job Title, and Employment Status
    Given I open the Detailed Survey Report for filtering from Excel file "surveyReportsData.xlsx"
    When I apply each filter value from Excel file "surveyReportsData.xlsx" and click Generate
    Then every filter shows its suggestion and updates the report records

  @TC_functionalTesting_Surveys_19 @Positive @Excel @Parameterized
  Scenario: Filter Detailed Survey Report by Submission Status
    Given I open the Detailed Survey Report for submission status filtering from Excel file "surveyReportsData.xlsx"
    When I select each Submission Status from Excel file "surveyReportsData.xlsx" and click Generate
    Then every Submission Status shows the expected records and updated count

  @TC_functionalTesting_Surveys_20 @Positive @Excel @Parameterized
  Scenario: Export Detailed Survey Report in PDF, CSV, and XLSX formats
    Given I open the Detailed Survey Report from Excel file "surveyReportsData.xlsx" and click Generate
    When I export the report in each format from Excel file "surveyReportsData.xlsx"
    Then every exported file downloads in its format and matches the screen data

  @TC_functionalTesting_Surveys_23 @Negative @Excel
  Scenario: Filter Summary Survey Report with a location that does not exist
    Given I open the Summary Survey Report of a campaign from Excel file "surveyReportsData.xlsx"
    When I type an invalid Location from Excel file "surveyReportsData.xlsx" and click Generate
    Then no matching location suggestion appears
    But the invalid value is not added as a filter and no error page appears

  @TC_functionalTesting_Surveys_24 @Negative
  Scenario: Check Submitted status when no participant has submitted the survey
    Given I open the Detailed Survey Report for submitted status check from Excel file "surveyReportsData.xlsx"
    When I choose Submitted in Submission Status from Excel file "surveyReportsData.xlsx" and click Generate
    Then I see an empty Submitted result with no participants
    But no error page appears
