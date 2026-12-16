@TS_Recruitment_02 @VacanciesSearch
Feature: Vacancy Search, Filtering, and Sorting on Vacancies Page
  As a recruiter, I want to search, filter, and sort vacancies easily so I can manage open roles.

  Background:
    Given I sign in to OrangeHRM as admin
    And I open the Recruitment section
    And I switch to the Vacancies tab

  @TC_functionalTesting_Vacancies_01_Excel @Excel @DataDriven @Parameterized @Positive @Smoke
  Scenario Outline: Verify that searching vacancy titles from Excel data shows each matching vacancy
    When I search for each vacancy title in sheet "<sheetName>" of Excel file "<excelFile>"
    Then every searched vacancy from the Excel sheet is shown in the list

    Examples:
      | excelFile              | sheetName |
      | vacancySearchData.xlsx | Vacancies |

  @TC_functionalTesting_Vacancies_01_Csv @Csv @DataDriven @Parameterized @Positive
  Scenario: Verify that searching vacancy titles from CSV data shows each matching vacancy
    When I search for each vacancy title from the CSV file "tests/TestData/vacancySearchData.csv"
    Then every searched vacancy from the CSV file is shown in the list

  @TC_functionalTesting_Vacancies_03 @Positive
  Scenario: Verify that vacancy titles can be sorted in ascending order
    When I click the sort icon on the Vacancy column
    And I choose "Ascending" sort order
    Then the vacancy titles are listed from A to Z

  @TC_functionalTesting_Vacancies_04 @Positive
  Scenario: Verify that vacancy titles can be sorted in descending order
    When I click the sort icon on the Vacancy column
    And I choose "Descending" sort order
    Then the vacancy titles are listed from Z to A

  @TC_functionalTesting_Vacancies_05 @Static @Positive
  Scenario: Verify that vacancies can be filtered by Location
    When I open the Filter Vacancies popup
    And I select location "Austin HQ"
    And I click Search in the Filter Vacancies popup
    Then every vacancy shown is located at "Austin HQ"

  @TC_functionalTesting_Vacancies_06 @Static @Positive
  Scenario: Verify that vacancies can be filtered by Hiring Manager
    When I open the Filter Vacancies popup
    And I type and pick hiring manager "Aaron Hamilton"
    And I click Search in the Filter Vacancies popup
    Then every vacancy shown has hiring manager "Aaron Hamilton"

  @TC_functionalTesting_Vacancies_07 @Positive
  Scenario: Verify that the View Candidates icon shows stage-wise candidate counts
    When I hover on the "Software Architect" vacancy row
    And I click the View Candidates icon for "Software Architect"
    Then I see the stage-wise candidate count popup with "Rejected" for "Software Architect"

  @TC_negativeTesting_Vacancies_08 @Negative
  Scenario: Verify that searching a non-existent vacancy title shows no records
    When I type "Astronaut Pilot 999" into the vacancy search box
    And I click the vacancy search icon
    Then I see a no-records message for vacancies
    But I don't see any vacancy cards

  @TC_negativeTesting_Vacancies_09 @Negative
  Scenario: Verify that Filter Vacancies rejects a From date later than the To date
    When I open the Filter Vacancies popup
    And I enter From date "Tue, 08 Dec 2026" and To date "Wed, 19 Nov 2025"
    And I submit the Filter Vacancies form
    Then I see a date range validation message
    But the filter is not applied and the popup stays open
