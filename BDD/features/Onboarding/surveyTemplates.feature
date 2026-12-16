@SurveyTemplates
Feature: Survey Templates Creation and Search

  Background:
    Given I open the Survey Templates page

  @TC_functionalTesting_Surveys_25 @Positive @Csv @DataDriven @Smoke
  Scenario: Create survey templates with valid names from CSV
    When I create every survey template listed in the CSV file
    Then every created template appears on the Survey Templates page

  @TC_functionalTesting_Surveys_26 @Positive @DataTable @DataDriven
  Scenario: Search survey templates by exact name
    When I search for each template name in the table
      | searchText            | expectedTemplate             |
      | Exit Survey           | Exit Survey                  |
      | Event Interest Survey | Event Interest Survey        |
      | Manager Effectiveness | Manager Effectiveness Survey |
    Then only the matching template is displayed for each search

  @TC_functionalTesting_Surveys_27 @Positive @Parameterized @DataTable
  Scenario: Search survey templates with lowercase, uppercase, and partial text
    When I search templates using each text in the table
      | searchText | expectedMatch         |
      | exit       | Exit Survey           |
      | EVENT      | Event Interest Survey |
      | employee   | Employee              |
    Then matching templates are displayed regardless of letter case or partial text

  @TC_functionalTesting_Surveys_31 @Negative
  Scenario: Block creating a survey template with a blank name
    When I open Add Survey Template and click Save with a blank name
    Then I see a required-field message under Name
    But the pop-up stays open and no new template is created

  @TC_functionalTesting_Surveys_32 @Negative @DataTable
  Scenario: Search survey templates with a name that does not exist
    When I search for a non-existent template name and clear the Search box
      | searchText |
      | Zzzz@123   |
    Then no template card is displayed and no error page appears
    But all templates are shown again after clearing the Search box
