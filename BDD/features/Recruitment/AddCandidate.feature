@TS_Recruitment_04 @AddCandidate
Feature: Adding New Candidates on Candidates Page
  As a recruiter, I want to add new candidates so I can track applicants in OrangeHRM.

  Background:
    Given I sign in to OrangeHRM to add candidates
    And I open Recruitment for adding candidates
    And I am on the Candidates tab to add

  @TC_functionalTesting_AddCandidate_01 @Static @Positive @Smoke
  Scenario: Verify that a candidate can be added with fixed valid details
    When I click the Add Candidate button
    And I enter candidate details for "Rahul" "Sharma" with email "rahul.sharma@test.com", contact "9876543210", and vacancy "Sales Manager"
    And I click Save on the Add Candidate form
    Then I see the newly added candidate "Rahul Sharma" in the Candidates list

  @TC_functionalTesting_AddCandidate_02_Excel @Excel @DataDriven @Parameterized @Positive
  Scenario: Verify that multiple candidates can be added from Excel data
    When I add and verify each candidate from the Excel sheet "tests/TestData/addCandidateData.xlsx"
    Then every candidate from the Excel sheet is added to the Candidates list

  @TC_functionalTesting_AddCandidate_02_Json @Json @DataDriven @Parameterized @Positive
  Scenario: Verify that multiple candidates can be added from JSON data
    When I add and verify each candidate from the JSON file "tests/TestData/addCandidateData.json"
    Then every candidate from the JSON file is added to the Candidates list

  @TC_functionalTesting_AddCandidate_02_DataTable @DataTable @DataDriven @Parameterized @Positive
  Scenario: Verify that multiple candidates can be added from a feature data table
    When I add and verify each candidate from the data table:
      | firstName | lastName | email                   | contact    | vacancy            |
      | Amit      | Kulkarni | amit.kulkarni@test.com  | 9922012345 | Sales Manager      |
      | Sneha     | Deshmukh | sneha.deshmukh@test.com | 9890123456 | IT Executive       |
      | Rohit     | Jadhav   | rohit.jadhav@test.com   | 9767012345 | Software Architect |
    Then every candidate from the data table is added to the Candidates list

  @TC_functionalTesting_AddCandidate_03 @Positive
  Scenario: Verify that a candidate can be added with only mandatory fields
    When I click the Add Candidate button
    And I enter mandatory candidate details for "Neha" "Joshi" with email "neha.joshi@test.com"
    And I click Save on the Add Candidate form
    Then I see the newly added candidate "Neha Joshi" in the Candidates list

  @TC_negativeTesting_AddCandidate_04 @Negative
  Scenario: Verify that a candidate is not saved when First Name is empty or Email is invalid
    When I click the Add Candidate button
    And I enter candidate details with blank First Name, Last Name "Sharma", and Email "rahul@@test"
    And I submit the Add Candidate form
    Then I see a "Required" error for First Name and an email format error for Email
    But the candidate is not saved and the Add Candidate popup stays open
