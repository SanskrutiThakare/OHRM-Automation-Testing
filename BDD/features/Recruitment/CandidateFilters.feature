@TS_Recruitment_03 @CandidateFilters
Feature: Filtering Candidates by Stage and Vacancy
  As a recruiter, I want to filter candidates by stage and vacancy so I can review applicants quickly.

  Background:
    Given I log in to OrangeHRM to filter candidates
    And I navigate to the Recruitment page
    And I select the Candidates tab

  @TC_functionalTesting_CandidateFilters_01 @Parameterized @Positive @Smoke
  Scenario Outline: Verify that selecting "<stage>" stage shows only candidates in that stage
    When I select the "<stage>" stage in the left panel
    Then I see only "<stage>" candidates and the matching stage count

    Examples:
      | stage                |
      | Application Received |
      | Shortlisted          |
      | Hired                |
      | Preboarding          |

  @TC_functionalTesting_CandidateFilters_02 @Positive
  Scenario: Verify that clicking All Candidates shows the complete candidate list
    When I select the "Shortlisted" stage in the left panel
    And I click "All Candidates" in the left panel
    Then I see the full candidate list with the All Candidates count

  @TC_functionalTesting_CandidateFilters_03 @Static @Positive
  Scenario: Verify that selecting a vacancy from All Vacancies shows only candidates for that vacancy
    When I open the All Vacancies dropdown
    And I choose "Sales Manager" from the vacancy dropdown
    Then I see only candidates who applied for "Sales Manager"

  @TC_functionalTesting_CandidateFilters_04_Excel @Excel @DataDriven @Positive
  Scenario: Verify that filtering by candidate names from Excel data shows each matching candidate
    When I filter candidates using each name from the Excel sheet "tests/TestData/candidateFilterData.xlsx"
    Then every candidate from the Excel sheet is shown one by one

  @TC_functionalTesting_CandidateFilters_04_Json @Json @DataDriven @Positive
  Scenario: Verify that filtering by candidate names from JSON data shows each matching candidate
    When I filter candidates using each name from the JSON file "tests/TestData/candidateFilterData.json"
    Then every candidate from the JSON file is shown one by one

  @TC_functionalTesting_CandidateFilters_05 @Positive
  Scenario: Verify that candidates can be filtered by a valid Date Applied range
    When I open the Filter Candidates popup
    And I enter Date Applied From "Mon, 27 Jul 2026" and To "Tue, 11 Aug 2026"
    And I submit the Filter Candidates form
    Then every displayed candidate applied between "Mon, 27 Jul 2026" and "Tue, 11 Aug 2026"

  @TC_functionalTesting_CandidateFilters_06 @Positive
  Scenario: Verify that the Reset icon clears all values in Filter Candidates
    When I open the Filter Candidates popup
    And I enter Search Text "Sales" and Job Title "Sales Manager"
    And I click the Reset icon in Filter Candidates
    Then all Filter Candidates fields are cleared back to defaults

  @TC_negativeTesting_CandidateFilters_07 @Negative
  Scenario: Verify that Filter Candidates rejects a Date Applied From date later than the To date
    When I open the Filter Candidates popup
    And I enter Date Applied From "Tue, 08 Dec 2026" and To "Wed, 19 Nov 2025"
    And I click Search in Filter Candidates
    Then I see date range error messages on both date fields
    But the candidate filter is not applied and the popup stays open

  @TC_negativeTesting_CandidateFilters_08 @Negative
  Scenario: Verify that entering a non-existing candidate name in Filter Candidates returns no candidate
    When I open the Filter Candidates popup
    And I type "Zzzz Unknown" in the Candidate filter field
    Then I see no matching hint for "Zzzz Unknown"
    When I click Search in Filter Candidates
    But the filter shows an invalid selection and returns no candidate
