@TS_Recruitment_06 @AddVacancy
Feature: Adding Vacancies on Vacancies Page
  As a recruiter, I want to add a new vacancy with mandatory details so applicants can apply for it.

  Background:
    Given I log in to OrangeHRM for adding vacancies
    And I open Recruitment for adding vacancies
    And I open the Vacancies tab

  @TC_functionalTesting_AddVacancy_01 @Static @Positive @Smoke
  Scenario: Verify that a new vacancy is added with valid mandatory details
    When I click Add Vacancy
    And I enter the vacancy details
      | vacancy       | QA Automation Engineer   |
      | jobTitle      | Senior Software Engineer |
      | location      | Austin HQ                |
      | hiringManager | Aaron Hamilton           |
      | positions     | 2                        |
    And I click Save and Continue
    Then the vacancy is saved, Workflow opens, and "QA Automation Engineer" appears in Vacancies
