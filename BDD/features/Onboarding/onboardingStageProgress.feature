@OnboardingStageProgress
Feature: Onboarding Stage Progress

  Background:
    Given I open the Preboarding new hires list

  @TC_functionalTesting_Onboarding_10 @Positive @Json @DataDriven @Smoke
  Scenario: Open stage progress page for each new hire
    When I check the stage progress page for each new hire in the JSON file
    Then every selected new hire shows the Preboarding Stage Progress page

  @TC_functionalTesting_Onboarding_11 @Positive @Json @DataDriven
  Scenario: Switch preboarding new hire on the stage progress page
    Given I am on the stage progress page of a new hire
    When I switch to each new hire in the JSON file
    Then every switched new hire shows their name and progress count

  @TC_functionalTesting_Onboarding_12 @Positive @Json @DataDriven
  Scenario: Check details of each preboarding stage
    Given I am on the stage progress page of the configured new hire
    When I open each stage in the JSON file
    Then each stage shows its title, status, and content on the right panel

  @TC_functionalTesting_Onboarding_13 @Positive @Json @Parameterized
  Scenario: Match progress percentage in the list with stage progress count
    When I compare the list progress percentage and stage progress bar for each new hire in the JSON file
    Then every new hire's progress count and filled segments match the list percentage

  @TC_functionalTesting_Onboarding_14 @Positive @Static
  Scenario: Check the layout of the Preboarding Stage Progress page
    Given I am on the stage progress page of a new hire
    When I look at the page header, left panel, and stage list
    Then I see the Preboarding Stage Progress layout and every stage has a title, subtitle, and status circle

  @TC_functionalTesting_Onboarding_16 @Negative
  Scenario: Block sending welcome email when new hire has no email address
    When I open the new hire without an email address and check the Welcome stage
    Then the Send button is disabled and clicking it does nothing
    But no welcome email is sent and the stage stays Pending

  @TC_functionalTesting_Onboarding_17 @Negative
  Scenario: Search a non-existent name in Switch Preboarding New Hire
    Given I am on the stage progress page of a new hire
    When I type a name that does not exist into the Switch Preboarding New Hire box
    Then I see a no results message
    But the current new hire stays the same and no error page appears
