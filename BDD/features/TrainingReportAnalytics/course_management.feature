Feature: Training course management
  As an HR administrator
  I want to manage learning courses
  So that course details remain accurate

  Background:
    Given I am using the configured browser

  @TC_Course_01 @Functional @mutating
  Scenario: Edit cost and duration on a unique course
    Given I am logged in
    When I create and update a unique course with cost "1800" and duration "24:00"
    Then I see the saved course message
    And I see the cost "1800" and duration "24:00" when I open it again

  @TC_Course_02 @Functional @mutating
  Scenario: Save valid course data rows on a unique course
    Given I am logged in
    When I try each valid course data row on a unique course
      | id     | currency                   | cost | expected |
      | DD1-01 | INR - Indian Rupee         | 1800 | valid    |
      | DD1-02 | USD - United States Dollar | 25   | valid    |
      | DD1-03 | EUR - Euro                 | 20   | valid    |
    Then I see that each valid row saves

  @TC_Course_03 @Negative
  Scenario: Search for a course that does not exist
    Given I am logged in
    When I search Courses for "Cucumber_NoSuchCourse_999"
    Then I see a no-results message for courses
    But I don't see any course records

  @TC_Course_04 @Sanity @mutating
  Scenario: Required course fields are checked
    Given I am logged in
    When I save a course with a required field blank
    Then I see the required-field error
    But the course is not saved

  @TC_Course_05 @Boundary @mutating
  Scenario: Check course duration values
    Given I am logged in
    When I try the duration values 00:00, 99:59, and not-time
    Then 00:00 and 99:59 save
    But invalid text is rejected

  @TC_Course_06 @Functional @mutating
  Scenario: Create and delete a course
    Given I am logged in
    When I create a unique course
    Then I see the course in the catalog
    And I delete the course
