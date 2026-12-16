@SurveyCampaigns
Feature: Survey Campaigns List and Sorting

  Background:
    Given I open the Survey Campaigns page using Excel file "surveyCampaignsData.xlsx"

  @TC_functionalTesting_Surveys_09 @Positive @Excel @DataDriven @Smoke
  Scenario: Check campaign due date, anonymity, status, and locations from Excel
    When I check each campaign's schedule and status details from Excel file "surveyCampaignsData.xlsx"
    Then every campaign's due date, anonymity, status, and locations match the Excel data

  @TC_functionalTesting_Surveys_10 @Positive @Excel @DataDriven
  Scenario: Check campaign description and template from Excel
    When I check each campaign's description and template from Excel file "surveyCampaignsData.xlsx"
    Then every campaign's description and template match the Excel data
 
  @TC_functionalTesting_Surveys_11 @Positive @Excel @Parameterized
  Scenario Outline: Sort survey campaigns by column and order
    When I sort the survey campaigns using every parameter set in sheet "<sheetName>" of Excel file "<excelFile>"
    Then every sort order arranges the records correctly without losing or duplicating any campaign

    Examples:
      | excelFile                | sheetName     |
      | surveyCampaignsData.xlsx | TC_Surveys_11 |

  @TC_functionalTesting_Surveys_15 @Negative
  Scenario: Cancel deleting a survey campaign keeps it in the list
    When I select the campaign from Excel file "surveyCampaignsData.xlsx", click Delete Selected, and click Cancel on the confirmation popup
    Then I see a confirmation message before cancelling
    But the campaign is not deleted and stays in the list

  @TC_functionalTesting_Surveys_16 @Negative
  Scenario: Block opening Survey Campaigns page after logging out
    When I log out and try to reopen the Survey Campaigns URL from Excel file "surveyCampaignsData.xlsx" directly and with the Back button
    Then I am sent back to the login page
    But no survey campaign data is visible
