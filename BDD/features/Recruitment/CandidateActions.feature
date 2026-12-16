@TS_Recruitment_05 @CandidateActions
Feature: Candidate Stage Update and Bulk Actions on Candidates Page
  As a recruiter, I want to update a candidate's stage and view bulk actions so I can manage candidates quickly.

  Background:
    Given I sign in to OrangeHRM for candidate actions
    And I go to Recruitment for candidate actions
    And I open Candidates tab for candidate actions

  @TC_functionalTesting_CandidateActions_01 @Static @Positive @Smoke
  Scenario: Verify that updating a candidate stage updates the Stage column and left panel count
    When I open the Stage dropdown for "Marcus Bennett"
    And I change the stage of "Marcus Bennett" to "Shortlisted"
    Then "Marcus Bennett" shows stage "Shortlisted" and the "Shortlisted" count increases by 1

  @TC_functionalTesting_CandidateActions_02 @Positive
  Scenario: Verify that selecting a candidate shows the selected count and Actions options
    When I select the checkbox for "Priya Raman"
    And I click the Actions dropdown
    Then I see "(1) Candidate Selected" and Actions lists "Shortlist, Reject, Archive, Delete"

  @TC_functionalTesting_CandidateActions_03 @Positive
  Scenario: Verify that a candidate resume can be downloaded from the three-dot menu
    When I open the three-dot menu for "Kiran More"
    And I click Download Resume
    Then the resume file for "Kiran More" is downloaded and opens correctly

  @TC_functionalTesting_CandidateActions_04 @Parameterized @Positive
  Scenario Outline: Verify that the candidate list can be exported in "<format>" format
    When I click the "<format>" export button on Candidates
    Then a "<format>" file is downloaded matching the candidates shown on screen

    Examples:
      | format |
      | CSV    |
      | XLSX   |

  @TC_negativeTesting_CandidateActions_05 @Negative
  Scenario: Verify that bulk actions cannot be performed when no candidate is selected
    When no candidate checkbox is selected
    Then the Actions button is not displayed
    But no bulk action can be performed

  @TC_negativeTesting_CandidateActions_06 @Negative
  Scenario: Verify that a resume cannot be downloaded for a candidate without a resume
    When I open the three-dot menu for candidate without resume "Rahul Sharma"
    Then Download Resume is unavailable
    But no resume file is downloaded
