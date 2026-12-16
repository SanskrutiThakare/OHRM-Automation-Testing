Feature: Training session scheduling
  As an HR administrator
  I want to schedule training sessions
  So that dates, delivery options, and status are correct

  Background:
    Given I am using the configured browser

  @TC_Session_01 @Negative @mutating
  Scenario: Reject an end date before the start date
    Given I am logged in
    When I set the session start to "31 Aug 2027" and end to "31 Dec 2026"
    Then I see "End date should be after start date"
    But the session is not saved

  @TC_Session_02 @Functional @mutating
  Scenario: Save Scheduled and Completed statuses
    Given I am logged in
    When I save the session with Scheduled status
    And I save it again with Completed status
    Then I see the status after reopening the session

  @TC_Session_03 @Boundary @mutating
  Scenario: Check session dates and required fields
    Given I am logged in
    When I try each session data row
      | name                          | startDate   | endDate     | location                         | method    | expected |
      | Active Listening and Empathy  | 31 Aug 2026 | 31 Dec 2026 | Training Room 1                  | Classroom | valid    |
      | Active Listening and Empathy  | 31 Dec 2026 | 31 Aug 2026 | Training Room 1                  | Classroom | invalid  |
      |                               | 31 Aug 2026 | 31 Dec 2026 | https://training.example.invalid | WebEx     | invalid  |
    Then valid rows save
    But invalid dates or missing names show errors

  @TC_Session_04 @Boundary @mutating
  Scenario: Save a same-day session
    Given I am logged in
    When I use the same start and end date
    Then I see that the session saves

  @TC_Session_05 @Functional @IntentionalFailure
  Scenario: Check delivery methods without saving
    Given I am logged in
    When I check the delivery methods
    Then I see Classroom, Self-study, and WebEx
    And I see Delivery Location for Classroom and WebEx
    And I deliberately fail this case for report validation

  @TC_Session_06 @Functional @IntentionalFailure
  Scenario: Filter sessions by status
    Given I am logged in
    When I filter by Scheduled and Completed
    Then I see sessions with only the selected status
    And I deliberately fail this case for report validation
